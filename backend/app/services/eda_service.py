from typing import Any, Dict, List, Optional, Tuple
import pandas as pd
import numpy as np
from scipy import stats

from app.services.dataset_service import dataset_service

# Max rows to use for heavy computations — still statistically reliable above 5000
_SAMPLE_LIMIT = 5000

def _fast_sample(s: pd.Series) -> np.ndarray:
    """Return a numpy array, sampling down to _SAMPLE_LIMIT rows if large."""
    arr = s.dropna().to_numpy()
    if len(arr) > _SAMPLE_LIMIT:
        rng = np.random.default_rng(42)
        arr = rng.choice(arr, size=_SAMPLE_LIMIT, replace=False)
    return arr

class EDAService:
    def get_numerical_statistics(self, df: pd.DataFrame) -> List[Dict[str, Any]]:
        num_cols = df.select_dtypes(include=[np.number]).columns
        results = []
        for col in num_cols:
            s = df[col].dropna()
            if len(s) == 0:
                continue
            # Use full data for simple aggregates (pandas is fast), sample for scipy
            arr = _fast_sample(df[col])
            q1 = float(np.percentile(arr, 25))
            q3 = float(np.percentile(arr, 75))
            iqr = q3 - q1
            mean_val = float(arr.mean())
            std_val = float(arr.std(ddof=1)) if len(arr) > 1 else 0.0

            # Skewness and Kurtosis on sample
            skew_val = float(stats.skew(arr)) if len(arr) > 2 else 0.0
            kurt_val = float(stats.kurtosis(arr)) if len(arr) > 3 else 0.0

            results.append({
                "column": str(col),
                "count": int(s.count()),
                "mean": round(mean_val, 4),
                "median": round(float(np.median(arr)), 4),
                "std": round(std_val, 4),
                "var": round(float(arr.var(ddof=1)) if len(arr) > 1 else 0.0, 4),
                "min": round(float(s.min()), 4),
                "max": round(float(s.max()), 4),
                "range": round(float(s.max() - s.min()), 4),
                "q1": round(q1, 4),
                "q3": round(q3, 4),
                "iqr": round(iqr, 4),
                "skewness": round(skew_val, 4),
                "kurtosis": round(kurt_val, 4),
                "p5": round(float(np.percentile(arr, 5)), 4),
                "p95": round(float(np.percentile(arr, 95)), 4),
            })
        return results

    def get_categorical_statistics(self, df: pd.DataFrame) -> List[Dict[str, Any]]:
        cat_cols = df.select_dtypes(include=['object', 'category', 'bool']).columns
        results = []
        for col in cat_cols:
            s = df[col].dropna().astype(str)
            if len(s) == 0:
                continue
            counts = s.value_counts()
            top_val = str(counts.index[0]) if not counts.empty else None
            top_freq = int(counts.iloc[0]) if not counts.empty else 0
            
            freq_dict = {str(k): int(v) for k, v in counts.head(15).items()}
            total_valid = len(s)
            pct_dict = {str(k): round(int(v) / total_valid * 100, 2) for k, v in counts.head(15).items()}
            
            results.append({
                "column": str(col),
                "unique_count": int(s.nunique()),
                "top_value": top_val,
                "top_frequency": top_freq,
                "frequency_distribution": freq_dict,
                "percentage_distribution": pct_dict
            })
        return results

    def get_univariate(self, df: pd.DataFrame, column: str) -> Dict[str, Any]:
        if column not in df.columns:
            raise ValueError(f"Column '{column}' not found.")
        s = df[column]
        is_num = np.issubdtype(s.dtype, np.number)
        
        if is_num:
            valid = _fast_sample(df[column])
            if len(valid) == 0:
                return {"column": column, "data_type": "numerical", "empty": True}
            
            # Histogram bins and counts
            counts, bin_edges = np.histogram(valid, bins=min(20, max(5, int(np.sqrt(len(valid))))))
            
            # KDE evaluation — sample for speed
            kde_x = []
            kde_y = []
            kde_arr = arr if len(arr) <= _SAMPLE_LIMIT else _fast_sample(df[column])
            if len(kde_arr) > 2 and np.var(kde_arr) > 1e-9:
                try:
                    kde = stats.gaussian_kde(kde_arr)
                    x_eval = np.linspace(kde_arr.min(), kde_arr.max(), 50)
                    kde_x = [round(float(x), 4) for x in x_eval]
                    kde_y = [round(float(y), 5) for y in kde(x_eval)]
                except Exception:
                    pass

            q1 = float(np.percentile(valid, 25))
            median = float(np.percentile(valid, 50))
            q3 = float(np.percentile(valid, 75))
            iqr = q3 - q1
            lower_whisker = float(max(valid.min(), q1 - 1.5 * iqr))
            upper_whisker = float(min(valid.max(), q3 + 1.5 * iqr))
            
            box_stats = {
                "min": round(float(valid.min()), 4),
                "q1": round(q1, 4),
                "median": round(median, 4),
                "q3": round(q3, 4),
                "max": round(float(valid.max()), 4),
                "lower_whisker": round(lower_whisker, 4),
                "upper_whisker": round(upper_whisker, 4),
                "mean": round(float(valid.mean()), 4),
                "std": round(float(valid.std()), 4)
            }
            
            bin_data = []
            for i in range(len(counts)):
                bin_data.append({
                    "bin_start": round(float(bin_edges[i]), 3),
                    "bin_end": round(float(bin_edges[i+1]), 3),
                    "label": f"{bin_edges[i]:.2f} - {bin_edges[i+1]:.2f}",
                    "count": int(counts[i])
                })
                
            return {
                "column": column,
                "data_type": "numerical",
                "histogram": bin_data,
                "kde": {"x": kde_x, "y": kde_y},
                "box_stats": box_stats
            }
        else:
            # Categorical distribution
            counts = s.dropna().astype(str).value_counts().head(20)
            total = counts.sum()
            cat_data = [
                {"category": str(k), "count": int(v), "percentage": round(int(v) / total * 100, 2)}
                for k, v in counts.items()
            ]
            return {
                "column": column,
                "data_type": "categorical",
                "category_counts": cat_data
            }

    def get_bivariate(self, df: pd.DataFrame, x_col: str, y_col: str) -> Dict[str, Any]:
        if x_col not in df.columns or y_col not in df.columns:
            raise ValueError(f"Columns '{x_col}' or '{y_col}' not found.")
            
        sub = df[[x_col, y_col]].dropna()
        x_is_num = np.issubdtype(sub[x_col].dtype, np.number)
        y_is_num = np.issubdtype(sub[y_col].dtype, np.number)

        # 1. Numerical vs Numerical
        if x_is_num and y_is_num:
            # Sample for correlation/regression computation — fast and accurate
            sample = sub.sample(min(_SAMPLE_LIMIT, len(sub)), random_state=42) if len(sub) > _SAMPLE_LIMIT else sub
            x_arr = sample[x_col].to_numpy()
            y_arr = sample[y_col].to_numpy()
            
            pearson = float(stats.pearsonr(x_arr, y_arr)[0]) if len(x_arr) > 1 else 0.0
            spearman = float(stats.spearmanr(x_arr, y_arr)[0]) if len(x_arr) > 1 else 0.0
            
            # Linear regression line
            slope, intercept, r_value, p_value, std_err = stats.linregress(x_arr, y_arr)
            x_min, x_max = float(sub[x_col].min()), float(sub[x_col].max())
            reg_line = {
                "slope": round(float(slope), 4),
                "intercept": round(float(intercept), 4),
                "r_squared": round(float(r_value ** 2), 4),
                "p_value": float(p_value),
                "start_point": {"x": x_min, "y": round(float(slope * x_min + intercept), 4)},
                "end_point": {"x": x_max, "y": round(float(slope * x_max + intercept), 4)}
            }
            
            # Only 300 points max for plotting — use numpy for speed
            plot_sample = sub.sample(min(300, len(sub)), random_state=42) if len(sub) > 300 else sub
            points = [{"x": round(float(r[x_col]), 4), "y": round(float(r[y_col]), 4)} for _, r in plot_sample.iterrows()]
            
            return {
                "x_column": x_col,
                "y_column": y_col,
                "relationship_type": "num_num",
                "points": points,
                "regression_line": reg_line,
                "pearson_corr": round(pearson, 4),
                "spearman_corr": round(spearman, 4)
            }

        # 2. Numerical vs Categorical (or vice versa)
        elif x_is_num != y_is_num:
            num_c = x_col if x_is_num else y_col
            cat_c = y_col if x_is_num else x_col
            
            grouped = []
            for cat_name, grp in sub.groupby(cat_c):
                num_vals = grp[num_c].to_numpy()
                if len(num_vals) == 0:
                    continue
                q1 = float(np.percentile(num_vals, 25))
                med = float(np.percentile(num_vals, 50))
                q3 = float(np.percentile(num_vals, 75))
                grouped.append({
                    "category": str(cat_name),
                    "count": len(num_vals),
                    "mean": round(float(num_vals.mean()), 4),
                    "median": round(med, 4),
                    "std": round(float(num_vals.std()), 4) if len(num_vals) > 1 else 0.0,
                    "min": round(float(num_vals.min()), 4),
                    "max": round(float(num_vals.max()), 4),
                    "q1": round(q1, 4),
                    "q3": round(q3, 4)
                })
            grouped.sort(key=lambda item: item["count"], reverse=True)
            return {
                "x_column": x_col,
                "y_column": y_col,
                "relationship_type": "num_cat",
                "numeric_column": num_c,
                "categorical_column": cat_c,
                "grouped_stats": grouped[:15]
            }

        # 3. Categorical vs Categorical
        else:
            ct = pd.crosstab(sub[x_col].astype(str), sub[y_col].astype(str))
            # Chi-square test of independence
            chi2, p, dof, _ = stats.chi2_contingency(ct)
            
            # Format contingency data for chart
            categories_x = list(ct.index[:10])
            categories_y = list(ct.columns[:10])
            ct_subset = ct.loc[categories_x, categories_y]
            
            chart_data = []
            for idx_val in ct_subset.index:
                row_dict = {"category": str(idx_val)}
                for col_val in ct_subset.columns:
                    row_dict[str(col_val)] = int(ct_subset.loc[idx_val, col_val])
                chart_data.append(row_dict)
                
            return {
                "x_column": x_col,
                "y_column": y_col,
                "relationship_type": "cat_cat",
                "chart_data": chart_data,
                "categories_y": [str(c) for c in categories_y],
                "chi2_statistic": round(float(chi2), 4),
                "p_value": float(p),
                "dof": int(dof)
            }

    def get_correlation_matrix(self, df: pd.DataFrame, method: str = "pearson", threshold: float = 0.0) -> Dict[str, Any]:
        num_cols = df.select_dtypes(include=[np.number]).columns.tolist()
        if len(num_cols) < 2:
            return {"method": method, "columns": num_cols, "matrix": [], "significant_pairs": []}
            
        sub = df[num_cols].dropna()
        if len(sub) < 3:
            sub = df[num_cols].fillna(df[num_cols].median())

        corr_df = sub.corr(method=method)
        matrix = []
        significant_pairs = []
        
        for i, col_i in enumerate(num_cols):
            row_vals = []
            for j, col_j in enumerate(num_cols):
                val = corr_df.loc[col_i, col_j]
                val_clean = None if pd.isna(val) else round(float(val), 4)
                row_vals.append(val_clean)
                
                # Check for significant correlation
                if i < j and val_clean is not None and abs(val_clean) >= threshold:
                    significant_pairs.append({
                        "col1": str(col_i),
                        "col2": str(col_j),
                        "correlation": val_clean,
                        "abs_correlation": round(abs(val_clean), 4),
                        "strength": "Very Strong" if abs(val_clean) >= 0.8 else ("Strong" if abs(val_clean) >= 0.6 else ("Moderate" if abs(val_clean) >= 0.4 else "Weak"))
                    })
            matrix.append(row_vals)
            
        significant_pairs.sort(key=lambda x: x["abs_correlation"], reverse=True)
        return {
            "method": method,
            "columns": [str(c) for c in num_cols],
            "matrix": matrix,
            "significant_pairs": significant_pairs
        }

    def get_outliers_summary(self, df: pd.DataFrame) -> List[Dict[str, Any]]:
        num_cols = df.select_dtypes(include=[np.number]).columns
        outlier_data = []
        for col in num_cols:
            s = df[col].dropna()
            if len(s) < 4:
                continue
            # IQR method
            q1 = s.quantile(0.25)
            q3 = s.quantile(0.75)
            iqr = q3 - q1
            iqr_low = q1 - 1.5 * iqr
            iqr_high = q3 + 1.5 * iqr
            iqr_outliers = int(((s < iqr_low) | (s > iqr_high)).sum())
            
            # Z-Score method
            z = np.abs(stats.zscore(s))
            z_outliers = int((z > 3.0).sum())
            
            outlier_data.append({
                "column": str(col),
                "total_count": len(s),
                "iqr_outliers": iqr_outliers,
                "iqr_percentage": round(iqr_outliers / len(s) * 100, 2),
                "iqr_lower_bound": round(float(iqr_low), 4),
                "iqr_upper_bound": round(float(iqr_high), 4),
                "zscore_outliers": z_outliers,
                "zscore_percentage": round(z_outliers / len(s) * 100, 2),
            })
        return outlier_data

eda_service = EDAService()
