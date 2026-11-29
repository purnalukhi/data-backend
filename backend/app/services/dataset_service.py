import io
import uuid
import json
import os
from datetime import datetime
from typing import Any, Dict, List, Optional, Tuple
import pandas as pd
import numpy as np

from app.config import UPLOADS_DIR, STORAGE_DIR, settings
from app.database import get_db_connection
from app.utils.sample_datasets import load_sample_dataset, SAMPLE_LOADERS

class DatasetService:
    def __init__(self):
        # In-memory session store mapping dataset_id -> { 'original': df, 'current': df, 'meta': dict }
        self._cache: Dict[str, Dict[str, Any]] = {}

    def _format_bytes(self, size_bytes: int) -> str:
        for unit in ['B', 'KB', 'MB', 'GB']:
            if size_bytes < 1024.0:
                return f"{size_bytes:.1f} {unit}"
            size_bytes /= 1024.0
        return f"{size_bytes:.1f} TB"

    def _extract_column_meta(self, df: pd.DataFrame) -> List[Dict[str, Any]]:
        columns_meta = []
        total_rows = len(df)
        for col in df.columns:
            s = df[col]
            missing_count = int(s.isna().sum())
            missing_pct = round((missing_count / total_rows * 100), 2) if total_rows > 0 else 0.0
            unique_count = int(s.nunique(dropna=True))
            
            # Sample values (up to 5 non-null)
            valid_samples = s.dropna().head(5).tolist()
            # Clean samples for JSON serialization
            clean_samples = [
                str(v) if isinstance(v, (pd.Timestamp, np.datetime64)) else (None if pd.isna(v) else v)
                for v in valid_samples
            ]
            
            columns_meta.append({
                "name": str(col),
                "dtype": str(s.dtype),
                "non_null_count": int(s.count()),
                "missing_count": missing_count,
                "missing_percentage": missing_pct,
                "unique_count": unique_count,
                "sample_values": clean_samples
            })
        return columns_meta

    def _build_summary(self, dataset_id: str, df: pd.DataFrame, meta: Dict[str, Any]) -> Dict[str, Any]:
        num_cols = df.select_dtypes(include=[np.number]).columns.tolist()
        cat_cols = df.select_dtypes(include=['object', 'category']).columns.tolist()
        date_cols = df.select_dtypes(include=['datetime', 'datetimetz']).columns.tolist()
        bool_cols = df.select_dtypes(include=['bool']).columns.tolist()
        
        total_cells = int(df.shape[0] * df.shape[1])
        missing_cells = int(df.isna().sum().sum())
        missing_pct = round((missing_cells / total_cells * 100), 2) if total_cells > 0 else 0.0
        
        dup_count = int(df.duplicated().sum())
        dup_pct = round((dup_count / len(df) * 100), 2) if len(df) > 0 else 0.0
        mem_bytes = int(df.memory_usage(deep=True).sum())
        
        cols_info = self._extract_column_meta(df)
        
        return {
            "id": dataset_id,
            "name": meta.get("name", "Untitled Dataset"),
            "source_type": meta.get("source_type", "upload"),
            "original_filename": meta.get("original_filename"),
            "row_count": int(df.shape[0]),
            "column_count": int(df.shape[1]),
            "total_cells": total_cells,
            "memory_usage_bytes": mem_bytes,
            "memory_usage_formatted": self._format_bytes(mem_bytes),
            "created_at": meta.get("created_at", datetime.utcnow().isoformat()),
            "updated_at": meta.get("updated_at", datetime.utcnow().isoformat()),
            "numerical_columns": [str(c) for c in num_cols],
            "categorical_columns": [str(c) for c in cat_cols],
            "datetime_columns": [str(c) for c in date_cols],
            "boolean_columns": [str(c) for c in bool_cols],
            "missing_cells_total": missing_cells,
            "missing_cells_percentage": missing_pct,
            "duplicate_rows_count": dup_count,
            "duplicate_rows_percentage": dup_pct,
            "columns_info": cols_info
        }

    def _persist_metadata(self, dataset_id: str, name: str, source_type: str, filename: Optional[str], df: pd.DataFrame):
        conn = get_db_connection()
        cursor = conn.cursor()
        now = datetime.utcnow().isoformat()
        cursor.execute("""
            INSERT OR REPLACE INTO datasets 
            (id, name, source_type, original_filename, row_count, column_count, file_size_bytes, created_at, updated_at, metadata_json)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            dataset_id, name, source_type, filename, int(df.shape[0]), int(df.shape[1]),
            int(df.memory_usage(deep=True).sum()), now, now, json.dumps({"columns": list(df.columns)})
        ))
        conn.commit()
        conn.close()

    def register_dataset(self, name: str, df: pd.DataFrame, source_type: str = "upload", filename: Optional[str] = None) -> str:
        dataset_id = str(uuid.uuid4())
        # Clean column names
        df = df.copy()
        df.columns = [str(c).strip() for c in df.columns]
        
        now = datetime.utcnow().isoformat()
        meta = {
            "id": dataset_id,
            "name": name,
            "source_type": source_type,
            "original_filename": filename,
            "created_at": now,
            "updated_at": now
        }
        
        # Save Parquet snapshot for persistence
        snapshot_path = UPLOADS_DIR / f"{dataset_id}.parquet"
        try:
            df.to_parquet(snapshot_path, engine="pyarrow", index=False)
        except Exception:
            # Fallback to pickle if non-standard types exist
            df.to_pickle(UPLOADS_DIR / f"{dataset_id}.pkl")
            
        self._cache[dataset_id] = {
            "original": df.copy(),
            "current": df.copy(),
            "history": [],
            "meta": meta
        }
        
        self._persist_metadata(dataset_id, name, source_type, filename, df)
        return dataset_id

    def load_from_file(self, file_bytes: bytes, filename: str, sheet_name: Optional[str] = None) -> Tuple[str, pd.DataFrame]:
        lower_name = filename.lower()
        if lower_name.endswith('.csv'):
            try:
                df = pd.read_csv(io.BytesIO(file_bytes), encoding='utf-8')
            except UnicodeDecodeError:
                df = pd.read_csv(io.BytesIO(file_bytes), encoding='latin1')
        elif lower_name.endswith('.tsv') or (lower_name.endswith('.txt') and '\t' in file_bytes[:1000].decode('utf-8', errors='ignore')):
            df = pd.read_csv(io.BytesIO(file_bytes), sep='\t')
        elif lower_name.endswith('.xlsx') or lower_name.endswith('.xls'):
            sheet = sheet_name if sheet_name else 0
            df = pd.read_excel(io.BytesIO(file_bytes), sheet_name=sheet)
        elif lower_name.endswith('.json'):
            try:
                df = pd.read_json(io.BytesIO(file_bytes))
            except Exception:
                # Try records or lines
                df = pd.read_json(io.BytesIO(file_bytes), lines=True)
        elif lower_name.endswith('.jsonl'):
            df = pd.read_json(io.BytesIO(file_bytes), lines=True)
        elif lower_name.endswith('.parquet'):
            df = pd.read_parquet(io.BytesIO(file_bytes))
        else:
            # Fallback delimiter sniffer for text
            try:
                df = pd.read_csv(io.BytesIO(file_bytes), sep=None, engine='python')
            except Exception as e:
                raise ValueError(f"Unable to parse file '{filename}': {str(e)}")
                
        dataset_name = os.path.splitext(filename)[0].replace('_', ' ').title()
        dataset_id = self.register_dataset(dataset_name, df, source_type="file", filename=filename)
        return dataset_id, df

    def create_from_paste(self, name: str, text_data: str, delimiter: str = ",", has_header: bool = True) -> str:
        sio = io.StringIO(text_data.strip())
        header = 0 if has_header else None
        df = pd.read_csv(sio, sep=delimiter, header=header)
        if not has_header:
            df.columns = [f"col_{i+1}" for i in range(len(df.columns))]
        return self.register_dataset(name, df, source_type="paste")

    def create_from_sample(self, sample_id: str) -> str:
        df = load_sample_dataset(sample_id)
        dataset_name = SAMPLE_LOADERS[sample_id][0]
        return self.register_dataset(dataset_name, df, source_type="sample")

    def get_dataset(self, dataset_id: str, original: bool = False) -> pd.DataFrame:
        if dataset_id not in self._cache:
            # Try restore from disk
            p_path = UPLOADS_DIR / f"{dataset_id}.parquet"
            pkl_path = UPLOADS_DIR / f"{dataset_id}.pkl"
            if p_path.exists():
                df = pd.read_parquet(p_path)
            elif pkl_path.exists():
                df = pd.read_pickle(pkl_path)
            else:
                raise KeyError(f"Dataset {dataset_id} not found.")
            self._cache[dataset_id] = {
                "original": df.copy(),
                "current": df.copy(),
                "history": [],
                "meta": {"id": dataset_id, "name": "Restored Dataset"}
            }
        
        target = "original" if original else "current"
        return self._cache[dataset_id][target]

    def set_current_dataset(self, dataset_id: str, df: pd.DataFrame, history_item: Optional[Dict[str, Any]] = None):
        if dataset_id not in self._cache:
            self.get_dataset(dataset_id)
        self._cache[dataset_id]["current"] = df.copy()
        self._cache[dataset_id]["meta"]["updated_at"] = datetime.utcnow().isoformat()
        if history_item:
            self._cache[dataset_id]["history"].append(history_item)

    def get_summary(self, dataset_id: str, original: bool = False) -> Dict[str, Any]:
        df = self.get_dataset(dataset_id, original=original)
        meta = self._cache[dataset_id]["meta"]
        return self._build_summary(dataset_id, df, meta)

    def get_preview(self, dataset_id: str, limit: int = 15, original: bool = False) -> Dict[str, Any]:
        df = self.get_dataset(dataset_id, original=original)
        summary = self.get_summary(dataset_id, original=original)
        
        # Format preview rows with clean NaN handling
        head_records = df.head(limit).replace({np.nan: None}).to_dict(orient="records")
        tail_records = df.tail(limit).replace({np.nan: None}).to_dict(orient="records")
        
        return {
            "summary": summary,
            "head": head_records,
            "tail": tail_records
        }

    def list_datasets(self) -> List[Dict[str, Any]]:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT id, name, source_type, original_filename, row_count, column_count, file_size_bytes, created_at, updated_at FROM datasets ORDER BY created_at DESC")
        rows = cursor.fetchall()
        conn.close()
        return [dict(row) for row in rows]

    def delete_dataset(self, dataset_id: str):
        if dataset_id in self._cache:
            del self._cache[dataset_id]
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("DELETE FROM datasets WHERE id = ?", (dataset_id,))
        cursor.execute("DELETE FROM cleaning_history WHERE dataset_id = ?", (dataset_id,))
        cursor.execute("DELETE FROM hypothesis_history WHERE dataset_id = ?", (dataset_id,))
        cursor.execute("DELETE FROM trained_models WHERE dataset_id = ?", (dataset_id,))
        cursor.execute("DELETE FROM generated_reports WHERE dataset_id = ?", (dataset_id,))
        conn.commit()
        conn.close()

dataset_service = DatasetService()
