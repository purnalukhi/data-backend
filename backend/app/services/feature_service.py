from typing import Any, Dict, List, Optional, Tuple
import pandas as pd
import numpy as np
from sklearn.feature_selection import (
    VarianceThreshold,
    f_classif,
    f_regression,
    mutual_info_classif,
    mutual_info_regression,
    RFE
)
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.linear_model import Lasso, LogisticRegression
from sklearn.preprocessing import OneHotEncoder, LabelEncoder

from app.utils.safe_eval import evaluate_safe_expression
from app.services.dataset_service import dataset_service

class FeatureService:
    def create_derived_feature(self, df: pd.DataFrame, new_col_name: str, expression: str) -> pd.DataFrame:
        df = df.copy()
        new_series = evaluate_safe_expression(df, expression)
        df[new_col_name.strip()] = new_series
        return df

    def extract_datetime_features(self, df: pd.DataFrame, column: str, features: List[str]) -> pd.DataFrame:
        df = df.copy()
        if column not in df.columns:
            raise ValueError(f"Column '{column}' not found.")
        s = pd.to_datetime(df[column], errors="coerce")
        for f in features:
            if f == "year":
                df[f"{column}_year"] = s.dt.year
            elif f == "month":
                df[f"{column}_month"] = s.dt.month
            elif f == "day":
                df[f"{column}_day"] = s.dt.day
            elif f == "dayofweek":
                df[f"{column}_dayofweek"] = s.dt.dayofweek
            elif f == "is_weekend":
                df[f"{column}_is_weekend"] = s.dt.dayofweek.isin([5, 6]).astype(int)
            elif f == "quarter":
                df[f"{column}_quarter"] = s.dt.quarter
        return df

    def encode_categorical(self, df: pd.DataFrame, column: str, method: str = "one_hot") -> pd.DataFrame:
        df = df.copy()
        if column not in df.columns:
            raise ValueError(f"Column '{column}' not found.")
        if method == "one_hot":
            dummies = pd.get_dummies(df[column], prefix=column, drop_first=True, dtype=int)
            df = pd.concat([df.drop(columns=[column]), dummies], axis=1)
        elif method == "label":
            le = LabelEncoder()
            df[f"{column}_encoded"] = le.fit_transform(df[column].astype(str))
        return df

    def select_features(
        self,
        df: pd.DataFrame,
        target_col: str,
        feature_cols: List[str],
        method: str = "random_forest",
        k: Optional[int] = None
    ) -> Dict[str, Any]:
        if target_col not in df.columns:
            raise ValueError(f"Target column '{target_col}' not found.")
        
        # Prepare valid data
        sub = df[[target_col] + feature_cols].dropna()
        if len(sub) < 10:
            raise ValueError("Insufficient non-null records for feature selection (need >= 10).")

        y_raw = sub[target_col]
        # Auto detect classification vs regression
        is_classification = (
            y_raw.dtype == 'object' or 
            y_raw.dtype.name == 'category' or 
            (np.issubdtype(y_raw.dtype, np.number) and y_raw.nunique() <= 10 and len(y_raw) > 30)
        )
        
        if is_classification:
            y = LabelEncoder().fit_transform(y_raw.astype(str))
        else:
            y = pd.to_numeric(y_raw, errors="coerce").fillna(y_raw.median()).to_numpy()

        # Handle features (numeric and dummy encoded)
        X_df = pd.get_dummies(sub[feature_cols], drop_first=True, dtype=float)
        X = X_df.to_numpy()
        feat_names = list(X_df.columns)
        n_features = len(feat_names)
        k_val = min(k if k else max(1, int(n_features * 0.7)), n_features)

        scores = {}
        
        if method == "variance":
            selector = VarianceThreshold(threshold=0.01)
            selector.fit(X)
            variances = selector.variances_
            for name, v in zip(feat_names, variances):
                scores[name] = float(v)
            metric_label = "Variance"

        elif method == "anova_f":
            if is_classification:
                f_vals, p_vals = f_classif(X, y)
            else:
                f_vals, p_vals = f_regression(X, y)
            for name, f in zip(feat_names, f_vals):
                scores[name] = 0.0 if np.isnan(f) else float(f)
            metric_label = "ANOVA F-Statistic"

        elif method == "mutual_info":
            if is_classification:
                mi = mutual_info_classif(X, y, random_state=42)
            else:
                mi = mutual_info_regression(X, y, random_state=42)
            for name, m in zip(feat_names, mi):
                scores[name] = float(m)
            metric_label = "Mutual Information"

        elif method == "lasso":
            lasso = Lasso(alpha=0.05, random_state=42)
            lasso.fit(X, y)
            for name, coef in zip(feat_names, np.abs(lasso.coef_)):
                scores[name] = float(coef)
            metric_label = "Lasso Absolute Coefficient"

        elif method == "rfe":
            estimator = RandomForestClassifier(n_estimators=50, random_state=42) if is_classification else RandomForestRegressor(n_estimators=50, random_state=42)
            rfe = RFE(estimator, n_features_to_select=k_val)
            rfe.fit(X, y)
            # RFE ranking_: 1 means selected, higher means worse
            for name, rank in zip(feat_names, rfe.ranking_):
                scores[name] = float(1.0 / rank)
            metric_label = "RFE Selection Score"

        else:  # random_forest default
            rf = RandomForestClassifier(n_estimators=100, random_state=42) if is_classification else RandomForestRegressor(n_estimators=100, random_state=42)
            rf.fit(X, y)
            for name, imp in zip(feat_names, rf.feature_importances_):
                scores[name] = round(float(imp), 4)
            metric_label = "Gini / MDI Feature Importance"

        # Sort features by score descending
        ranked = sorted(scores.items(), key=lambda item: item[1], reverse=True)
        selected = [item[0] for item in ranked[:k_val]]
        removed = [item[0] for item in ranked[k_val:]]
        
        feature_ranking_list = [
            {"feature": name, "score": round(score, 5), "selected": name in selected}
            for name, score in ranked
        ]

        return {
            "method": method,
            "metric_label": metric_label,
            "task_type": "classification" if is_classification else "regression",
            "target_column": target_col,
            "k_selected": k_val,
            "total_features": n_features,
            "selected_features": selected,
            "removed_features": removed,
            "rankings": feature_ranking_list
        }

feature_service = FeatureService()
