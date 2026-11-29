import re
from datetime import datetime
from typing import Any, Dict, List, Optional, Tuple
import pandas as pd
import numpy as np
from sklearn.preprocessing import StandardScaler, MinMaxScaler, RobustScaler

from app.database import get_db_connection
from app.services.dataset_service import dataset_service

class CleaningService:
    def __init__(self):
        # In-memory undo stacks per dataset: dataset_id -> list of df snapshots
        self._undo_stacks: Dict[str, List[pd.DataFrame]] = {}
        self._redo_stacks: Dict[str, List[pd.DataFrame]] = {}

    def _save_undo_state(self, dataset_id: str, df: pd.DataFrame):
        if dataset_id not in self._undo_stacks:
            self._undo_stacks[dataset_id] = []
        # Keep maximum 20 undo snapshots
        if len(self._undo_stacks[dataset_id]) >= 20:
            self._undo_stacks[dataset_id].pop(0)
        self._undo_stacks[dataset_id].append(df.copy())
        # Clear redo stack upon new action
        self._redo_stacks[dataset_id] = []

    def undo(self, dataset_id: str) -> bool:
        if dataset_id not in self._undo_stacks or not self._undo_stacks[dataset_id]:
            return False
        current_df = dataset_service.get_dataset(dataset_id)
        if dataset_id not in self._redo_stacks:
            self._redo_stacks[dataset_id] = []
        self._redo_stacks[dataset_id].append(current_df.copy())
        
        previous_df = self._undo_stacks[dataset_id].pop()
        dataset_service.set_current_dataset(dataset_id, previous_df)
        
        # Log undo in DB
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM cleaning_history WHERE dataset_id = ? ORDER BY step_number DESC LIMIT 1", (dataset_id,))
        last_row = cursor.fetchone()
        if last_row:
            cursor.execute("DELETE FROM cleaning_history WHERE id = ?", (last_row["id"],))
            conn.commit()
        conn.close()
        return True

    def reset(self, dataset_id: str) -> pd.DataFrame:
        original = dataset_service.get_dataset(dataset_id, original=True)
        self._save_undo_state(dataset_id, dataset_service.get_dataset(dataset_id))
        dataset_service.set_current_dataset(dataset_id, original.copy())
        
        # Clear history from DB
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("DELETE FROM cleaning_history WHERE dataset_id = ?", (dataset_id,))
        conn.commit()
        conn.close()
        return original

    def _execute_operation(self, df: pd.DataFrame, operation_type: str, config: Dict[str, Any]) -> Tuple[pd.DataFrame, str, List[str], int]:
        df = df.copy()
        affected_cols = []
        affected_rows = 0
        desc = ""

        if operation_type == "imputation":
            cols = config.get("columns", [])
            method = config.get("method", "median")
            const_val = config.get("constant_value")
            affected_cols = cols

            for col in cols:
                if col not in df.columns:
                    continue
                missing_mask = df[col].isna()
                n_missing = int(missing_mask.sum())
                if n_missing == 0:
                    continue
                affected_rows += n_missing

                if method == "mean":
                    val = df[col].mean()
                    df[col] = df[col].fillna(val)
                elif method == "median":
                    val = df[col].median()
                    df[col] = df[col].fillna(val)
                elif method == "mode":
                    mode_series = df[col].mode()
                    val = mode_series.iloc[0] if not mode_series.empty else "Unknown"
                    df[col] = df[col].fillna(val)
                elif method == "constant":
                    df[col] = df[col].fillna(const_val)
                elif method == "ffill":
                    df[col] = df[col].ffill()
                elif method == "bfill":
                    df[col] = df[col].bfill()
            desc = f"Imputed missing values in [{', '.join(cols)}] using {method} strategy."

        elif operation_type == "missing_removal":
            target = config.get("target", "rows")
            if target == "rows":
                cols = config.get("columns")
                before = len(df)
                if cols:
                    df = df.dropna(subset=cols)
                    affected_cols = cols
                else:
                    df = df.dropna()
                    affected_cols = list(df.columns)
                affected_rows = before - len(df)
                desc = f"Dropped {affected_rows} rows containing missing values."
            elif target == "columns":
                thresh_pct = float(config.get("threshold_percentage", 50.0))
                thresh_count = int(len(df) * (thresh_pct / 100.0))
                to_drop = [c for c in df.columns if df[c].isna().sum() >= thresh_count]
                df = df.drop(columns=to_drop)
                affected_cols = to_drop
                affected_rows = len(df)
                desc = f"Dropped {len(to_drop)} columns exceeding {thresh_pct}% missing values: {to_drop}."

        elif operation_type == "duplicates":
            subset = config.get("subset_columns")
            keep = config.get("keep", "first")
            before = len(df)
            df = df.drop_duplicates(subset=subset, keep=keep)
            affected_rows = before - len(df)
            affected_cols = subset if subset else list(df.columns)
            desc = f"Removed {affected_rows} duplicate rows (keep='{keep}')."

        elif operation_type == "type_conversion":
            col = config.get("column")
            target_type = config.get("target_type")
            affected_cols = [col]
            if col in df.columns:
                affected_rows = len(df)
                if target_type == "int":
                    df[col] = pd.to_numeric(df[col], errors="coerce").fillna(0).astype(int)
                elif target_type == "float":
                    df[col] = pd.to_numeric(df[col], errors="coerce").astype(float)
                elif target_type == "string":
                    df[col] = df[col].astype(str)
                elif target_type == "datetime":
                    fmt = config.get("datetime_format")
                    df[col] = pd.to_datetime(df[col], format=fmt, errors="coerce")
                elif target_type == "boolean":
                    df[col] = df[col].astype(bool)
                elif target_type == "category":
                    df[col] = df[col].astype("category")
                desc = f"Converted column '{col}' to type '{target_type}'."

        elif operation_type == "outliers":
            cols = config.get("columns", [])
            method = config.get("method", "iqr")
            action = config.get("action", "cap")
            threshold = float(config.get("threshold", 1.5))
            affected_cols = cols

            for col in cols:
                if col not in df.columns or not np.issubdtype(df[col].dtype, np.number):
                    continue
                series = df[col].dropna()
                if method == "iqr":
                    q1 = series.quantile(0.25)
                    q3 = series.quantile(0.75)
                    iqr = q3 - q1
                    lower_bound = q1 - (threshold * iqr)
                    upper_bound = q3 + (threshold * iqr)
                else:  # zscore
                    mean = series.mean()
                    std = series.std()
                    lower_bound = mean - (threshold * std)
                    upper_bound = mean + (threshold * std)

                outlier_mask = (df[col] < lower_bound) | (df[col] > upper_bound)
                n_outliers = int(outlier_mask.sum())
                affected_rows += n_outliers

                if action == "cap":
                    df[col] = df[col].clip(lower=lower_bound, upper=upper_bound)
                elif action == "remove":
                    df = df[~outlier_mask]

            desc = f"Applied {method.upper()} outlier {action} on [{', '.join(cols)}] with threshold={threshold}."

        elif operation_type == "text_cleaning":
            cols = config.get("columns", [])
            ops = config.get("operations", ["trim"])
            affected_cols = cols
            affected_rows = len(df)

            for col in cols:
                if col not in df.columns:
                    continue
                s = df[col].astype(str)
                for op in ops:
                    if op == "trim":
                        s = s.str.strip()
                    elif op == "lowercase":
                        s = s.str.lower()
                    elif op == "uppercase":
                        s = s.str.upper()
                    elif op == "titlecase":
                        s = s.str.title()
                    elif op == "remove_special_chars":
                        s = s.apply(lambda x: re.sub(r'[^a-zA-Z0-9\s]', '', str(x)))
                
                replace_from = config.get("replace_from")
                replace_to = config.get("replace_to", "")
                if replace_from:
                    s = s.str.replace(replace_from, replace_to, regex=False)
                df[col] = s
            desc = f"Cleaned text in [{', '.join(cols)}] with operations: {ops}."

        elif operation_type == "scaling":
            cols = config.get("columns", [])
            method = config.get("method", "standard")
            affected_cols = cols
            affected_rows = len(df)
            
            valid_cols = [c for c in cols if c in df.columns and np.issubdtype(df[c].dtype, np.number)]
            if valid_cols:
                if method == "standard":
                    scaler = StandardScaler()
                elif method == "minmax":
                    scaler = MinMaxScaler()
                elif method == "robust":
                    scaler = RobustScaler()
                else:
                    scaler = StandardScaler()
                
                df[valid_cols] = scaler.fit_transform(df[valid_cols].fillna(df[valid_cols].median()))
            desc = f"Applied {method} scaling on numeric columns [{', '.join(valid_cols)}]."

        elif operation_type == "binning":
            col = config.get("column")
            bins = int(config.get("bins", 4))
            labels = config.get("labels")  # optional list of strings
            affected_cols = [col, f"{col}_binned"]
            affected_rows = len(df)
            if col in df.columns and np.issubdtype(df[col].dtype, np.number):
                new_col = f"{col}_binned"
                df[new_col] = pd.qcut(df[col], q=bins, labels=labels if labels else False, duplicates="drop")
                df[new_col] = df[new_col].astype(str)
            desc = f"Binned '{col}' into {bins} quantile bins."

        return df, desc, affected_cols, affected_rows

    def preview_transformation(self, dataset_id: str, operation_type: str, config: Dict[str, Any]) -> Dict[str, Any]:
        current_df = dataset_service.get_dataset(dataset_id)
        transformed_df, desc, affected_cols, affected_rows = self._execute_operation(current_df, operation_type, config)
        
        # Display sample before and after
        limit = 10
        before_preview = current_df[affected_cols].head(limit).replace({np.nan: None}).to_dict(orient="records") if affected_cols else []
        # for after, take same columns if present in transformed
        avail_after_cols = [c for c in affected_cols if c in transformed_df.columns]
        after_preview = transformed_df[avail_after_cols].head(limit).replace({np.nan: None}).to_dict(orient="records") if avail_after_cols else []

        return {
            "affected_rows": affected_rows,
            "affected_columns": affected_cols,
            "before_preview": before_preview,
            "after_preview": after_preview,
            "explanation": desc
        }

    def apply_transformation(self, dataset_id: str, operation_type: str, config: Dict[str, Any]) -> Dict[str, Any]:
        current_df = dataset_service.get_dataset(dataset_id)
        self._save_undo_state(dataset_id, current_df)
        
        transformed_df, desc, affected_cols, affected_rows = self._execute_operation(current_df, operation_type, config)
        
        # Determine step number
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) as count FROM cleaning_history WHERE dataset_id = ?", (dataset_id,))
        count = cursor.fetchone()["count"]
        step_number = count + 1
        now = datetime.utcnow().isoformat()
        
        cursor.execute("""
            INSERT INTO cleaning_history (dataset_id, step_number, action_type, description, details_json, timestamp)
            VALUES (?, ?, ?, ?, ?, ?)
        """, (dataset_id, step_number, operation_type, desc, str(config), now))
        conn.commit()
        conn.close()
        
        history_item = {
            "step_number": step_number,
            "action_type": operation_type,
            "description": desc,
            "details": config,
            "timestamp": now
        }
        dataset_service.set_current_dataset(dataset_id, transformed_df, history_item=history_item)
        return history_item

    def get_history(self, dataset_id: str) -> List[Dict[str, Any]]:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("""
            SELECT step_number, action_type, description, details_json, timestamp 
            FROM cleaning_history WHERE dataset_id = ? ORDER BY step_number ASC
        """, (dataset_id,))
        rows = cursor.fetchall()
        conn.close()
        return [dict(r) for r in rows]

cleaning_service = CleaningService()
