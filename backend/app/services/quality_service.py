from typing import Any, Dict, List, Optional
import pandas as pd
import numpy as np

class QualityService:
    def analyze_quality(self, df: pd.DataFrame) -> Dict[str, Any]:
        total_rows = len(df)
        total_cols = len(df.columns)
        total_cells = total_rows * total_cols if total_rows > 0 else 0
        
        missing_cells = int(df.isna().sum().sum())
        missing_pct = round((missing_cells / total_cells * 100), 2) if total_cells > 0 else 0.0
        
        dup_count = int(df.duplicated().sum())
        dup_pct = round((dup_count / total_rows * 100), 2) if total_rows > 0 else 0.0
        
        warnings = []
        column_indicators = []
        constant_cols = []
        near_constant_cols = []
        high_cardinality_cols = []
        outlier_cols = []
        
        deductions = []
        total_score = 100.0

        # Check missing values deduction
        if missing_pct > 0:
            deduct_missing = min(30.0, round(missing_pct * 0.6, 1))
            total_score -= deduct_missing
            deductions.append({
                "rule": "Missing Values Penalty",
                "penalty": deduct_missing,
                "reason": f"{missing_cells} missing cells ({missing_pct}% of total cells)"
            })
            warnings.append(f"Dataset contains {missing_pct}% missing values across {missing_cells} cells.")

        # Check duplicates deduction
        if dup_pct > 0:
            deduct_dup = min(20.0, round(dup_pct * 0.8, 1))
            total_score -= deduct_dup
            deductions.append({
                "rule": "Duplicate Rows Penalty",
                "penalty": deduct_dup,
                "reason": f"{dup_count} duplicate rows ({dup_pct}% of dataset)"
            })
            warnings.append(f"Found {dup_count} exact duplicate rows ({dup_pct}%).")

        for col in df.columns:
            s = df[col]
            n_unique = int(s.nunique(dropna=True))
            col_missing = int(s.isna().sum())
            col_missing_pct = round(col_missing / total_rows * 100, 2) if total_rows > 0 else 0.0
            
            # Constant or near constant
            status = "Good"
            flags = []
            
            if n_unique <= 1:
                constant_cols.append(str(col))
                flags.append("Constant Column (Zero Variance)")
                status = "Critical"
            elif total_rows > 20 and (s.value_counts(normalize=True).iloc[0] > 0.95):
                near_constant_cols.append(str(col))
                flags.append("Near-Constant (>95% dominant category)")
                if status != "Critical":
                    status = "Warning"

            # High cardinality categorical
            if s.dtype == 'object' or s.dtype.name == 'category':
                if total_rows > 30 and (n_unique / total_rows > 0.80):
                    high_cardinality_cols.append(str(col))
                    flags.append("High Cardinality (>80% unique)")
                    if status != "Critical":
                        status = "Warning"

            # Outliers in numeric
            if np.issubdtype(s.dtype, np.number) and s.count() > 10:
                q1 = s.quantile(0.25)
                q3 = s.quantile(0.75)
                iqr = q3 - q1
                n_outliers = int(((s < (q1 - 1.5 * iqr)) | (s > (q3 + 1.5 * iqr))).sum())
                if n_outliers / total_rows > 0.05:
                    outlier_cols.append(str(col))
                    flags.append(f"{n_outliers} Outliers ({round(n_outliers/total_rows*100, 1)}%)")
                    if status == "Good":
                        status = "Warning"

            if col_missing_pct > 30:
                flags.append(f"High Missingness ({col_missing_pct}%)")
                status = "Critical"
            elif col_missing_pct > 5:
                flags.append(f"Moderate Missingness ({col_missing_pct}%)")
                if status == "Good":
                    status = "Warning"

            column_indicators.append({
                "column": str(col),
                "dtype": str(s.dtype),
                "unique_count": n_unique,
                "missing_count": col_missing,
                "missing_percentage": col_missing_pct,
                "status": status,
                "flags": flags
            })

        # Apply constant column penalty
        if constant_cols:
            penalty = min(20.0, len(constant_cols) * 10.0)
            total_score -= penalty
            deductions.append({
                "rule": "Constant Columns Penalty",
                "penalty": penalty,
                "reason": f"{len(constant_cols)} constant columns: {constant_cols}"
            })
            warnings.append(f"Columns {constant_cols} have no variance and carry no predictive signal.")

        # Apply high cardinality penalty
        if high_cardinality_cols:
            penalty = min(15.0, len(high_cardinality_cols) * 4.0)
            total_score -= penalty
            deductions.append({
                "rule": "High-Cardinality Categoricals",
                "penalty": penalty,
                "reason": f"{len(high_cardinality_cols)} high-cardinality text columns: {high_cardinality_cols}"
            })

        final_score = max(5.0, min(100.0, round(total_score, 1)))
        
        # Recommendations
        recommendations = []
        if missing_cells > 0:
            recommendations.append("Apply imputation (median for skewed numbers, mode/constant for categories) or drop columns with >50% missing values in the Data Cleaning module.")
        if dup_count > 0:
            recommendations.append("Execute duplicate removal in Data Cleaning to prevent model bias and artificial oversampling.")
        if constant_cols:
            recommendations.append(f"Drop zero-variance columns {constant_cols} in Feature Engineering to avoid multicollinearity and redundant parameters.")
        if outlier_cols:
            recommendations.append(f"Review outlier distributions in {outlier_cols} and apply IQR winsorization or robust scaling before fitting linear models.")
        if not recommendations:
            recommendations.append("Dataset is in excellent condition with no high-severity anomalies detected. Ready for EDA and Machine Learning.")

        return {
            "quality_score": final_score,
            "score_category": "Excellent" if final_score >= 85 else ("Good" if final_score >= 70 else ("Fair" if final_score >= 50 else "Poor")),
            "total_rows": total_rows,
            "total_columns": total_cols,
            "missing_cells": missing_cells,
            "missing_percentage": missing_pct,
            "duplicate_rows": dup_count,
            "duplicate_percentage": dup_pct,
            "constant_columns": constant_cols,
            "near_constant_columns": near_constant_cols,
            "high_cardinality_columns": high_cardinality_cols,
            "outlier_columns": outlier_cols,
            "warnings": warnings,
            "deductions": deductions,
            "recommendations": recommendations,
            "column_indicators": column_indicators
        }

quality_service = QualityService()
