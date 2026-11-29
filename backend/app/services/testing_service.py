import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional, Tuple
import pandas as pd
import numpy as np
from scipy import stats
import statsmodels.api as sm

from app.database import get_db_connection

class HypothesisTestingService:
    def check_normality(self, data: np.ndarray) -> Dict[str, Any]:
        """Shapiro-Wilk test for normality on sample <= 5000"""
        clean = data[~np.isnan(data)]
        if len(clean) < 3:
            return {"test": "Shapiro-Wilk", "passed": False, "reason": "Sample size too small (<3)"}
        sample = clean[:5000] if len(clean) > 5000 else clean
        stat, p = stats.shapiro(sample)
        return {
            "test": "Shapiro-Wilk Normality",
            "statistic": round(float(stat), 4),
            "p_value": round(float(p), 5),
            "passed": bool(p >= 0.05),
            "message": "Data appears normally distributed (p >= 0.05)" if p >= 0.05 else "Normality assumption violated (p < 0.05)"
        }

    def check_equal_variance(self, group1: np.ndarray, group2: np.ndarray) -> Dict[str, Any]:
        """Levene's test for equality of variances"""
        c1 = group1[~np.isnan(group1)]
        c2 = group2[~np.isnan(group2)]
        if len(c1) < 3 or len(c2) < 3:
            return {"test": "Levene", "passed": False, "reason": "Sample size too small"}
        stat, p = stats.levene(c1, c2)
        return {
            "test": "Levene Equal Variance",
            "statistic": round(float(stat), 4),
            "p_value": round(float(p), 5),
            "passed": bool(p >= 0.05),
            "message": "Variances are homogeneous (p >= 0.05)" if p >= 0.05 else "Equal variance assumption violated (p < 0.05)"
        }

    def run_test(
        self,
        df: pd.DataFrame,
        test_type: str,
        var_1: str,
        var_2: Optional[str] = None,
        group_col: Optional[str] = None,
        group_val_1: Optional[str] = None,
        group_val_2: Optional[str] = None,
        alpha: float = 0.05,
        alternative: str = "two-sided"
    ) -> Dict[str, Any]:
        
        assumptions = []
        sample_sizes = {}
        details = {}
        df_deg = None
        conf_int = None
        effect_size = None

        # 1. Independent T-Test & Welch's T-Test
        if test_type in ("independent_t_test", "welch_t_test", "mann_whitney"):
            if group_col and group_col in df.columns:
                g1 = df[df[group_col].astype(str) == str(group_val_1)][var_1].dropna().to_numpy()
                g2 = df[df[group_col].astype(str) == str(group_val_2)][var_1].dropna().to_numpy()
                lbl1, lbl2 = f"{group_col}={group_val_1}", f"{group_col}={group_val_2}"
            elif var_2 and var_2 in df.columns:
                g1 = df[var_1].dropna().to_numpy()
                g2 = df[var_2].dropna().to_numpy()
                lbl1, lbl2 = var_1, var_2
            else:
                raise ValueError("Must provide either a group column with 2 values, or two numeric columns.")

            sample_sizes = {lbl1: len(g1), lbl2: len(g2)}
            if len(g1) < 2 or len(g2) < 2:
                raise ValueError("Groups must contain at least 2 non-null observations.")

            # Check assumptions
            norm_1 = self.check_normality(g1)
            norm_2 = self.check_normality(g2)
            var_eq = self.check_equal_variance(g1, g2)
            assumptions.extend([norm_1, norm_2, var_eq])

            # Cohen's d effect size
            pooled_std = np.sqrt(((len(g1) - 1) * np.var(g1, ddof=1) + (len(g2) - 1) * np.var(g2, ddof=1)) / (len(g1) + len(g2) - 2))
            if pooled_std > 0:
                cohen_d = (np.mean(g1) - np.mean(g2)) / pooled_std
                effect_size = {"metric": "Cohen's d", "value": round(float(cohen_d), 4)}

            if test_type == "independent_t_test":
                test_name = "Two-Sample Independent Student's t-test"
                stat, p = stats.ttest_ind(g1, g2, equal_var=True, alternative=alternative)
                df_deg = float(len(g1) + len(g2) - 2)
            elif test_type == "welch_t_test":
                test_name = "Welch's t-test (Unequal Variances)"
                stat, p = stats.ttest_ind(g1, g2, equal_var=False, alternative=alternative)
                # Welch-Satterthwaite df
                s1, s2 = np.var(g1, ddof=1), np.var(g2, ddof=1)
                n1, n2 = len(g1), len(g2)
                df_deg = round(float(((s1/n1 + s2/n2)**2) / ((s1/n1)**2/(n1-1) + (s2/n2)**2/(n2-1))), 2)
            else:  # mann_whitney
                test_name = "Mann-Whitney U Test (Non-Parametric)"
                stat, p = stats.mannwhitneyu(g1, g2, alternative=alternative)

            details = {
                "group_1_mean": round(float(np.mean(g1)), 4),
                "group_2_mean": round(float(np.mean(g2)), 4),
                "group_1_std": round(float(np.std(g1, ddof=1)), 4),
                "group_2_std": round(float(np.std(g2, ddof=1)), 4),
            }

        # 2. Paired T-test & Wilcoxon Signed-Rank
        elif test_type in ("paired_t_test", "wilcoxon"):
            if not var_2 or var_2 not in df.columns:
                raise ValueError("Paired testing requires two numeric columns.")
            paired_df = df[[var_1, var_2]].dropna()
            g1 = paired_df[var_1].to_numpy()
            g2 = paired_df[var_2].to_numpy()
            diff = g1 - g2
            sample_sizes = {f"Paired pairs ({var_1}, {var_2})": len(diff)}
            
            assumptions.append(self.check_normality(diff))
            if test_type == "paired_t_test":
                test_name = "Paired Samples t-test"
                stat, p = stats.ttest_rel(g1, g2, alternative=alternative)
                df_deg = float(len(diff) - 1)
            else:
                test_name = "Wilcoxon Signed-Rank Test (Non-Parametric Paired)"
                stat, p = stats.wilcoxon(g1, g2, alternative=alternative)
            details = {"mean_difference": round(float(np.mean(diff)), 4), "std_difference": round(float(np.std(diff, ddof=1)), 4)}

        # 3. One-Way ANOVA & Kruskal-Wallis
        elif test_type in ("one_way_anova", "kruskal_wallis"):
            if not group_col or group_col not in df.columns:
                raise ValueError("ANOVA requires a grouping categorical column.")
            groups = []
            group_labels = []
            for name, grp in df.groupby(group_col):
                vals = grp[var_1].dropna().to_numpy()
                if len(vals) >= 2:
                    groups.append(vals)
                    group_labels.append(str(name))
                    sample_sizes[f"Group: {name}"] = len(vals)
            
            if len(groups) < 2:
                raise ValueError("ANOVA requires at least 2 groups with >= 2 observations each.")
                
            if test_type == "one_way_anova":
                test_name = "One-Way Analysis of Variance (ANOVA)"
                stat, p = stats.f_oneway(*groups)
                total_n = sum(len(g) for g in groups)
                df_deg = float(len(groups) - 1)
                # Eta-squared effect size
                # Between sum of squares / total sum of squares
                grand_mean = np.mean(np.concatenate(groups))
                ss_between = sum(len(g) * ((np.mean(g) - grand_mean) ** 2) for g in groups)
                ss_total = sum(np.sum((g - grand_mean) ** 2) for g in groups)
                eta_sq = ss_between / ss_total if ss_total > 0 else 0.0
                effect_size = {"metric": "Eta-squared (η²)", "value": round(float(eta_sq), 4)}
            else:
                test_name = "Kruskal-Wallis H-test (Non-Parametric Multi-Group)"
                stat, p = stats.kruskal(*groups)
                df_deg = float(len(groups) - 1)
                
            details = {"number_of_groups": len(groups), "group_names": group_labels}

        # 4. Chi-Square Test of Independence
        elif test_type == "chi_square":
            if not var_2 or var_2 not in df.columns:
                raise ValueError("Chi-Square test requires two categorical columns.")
            ct = pd.crosstab(df[var_1].astype(str), df[var_2].astype(str))
            stat, p, dof, expected = stats.chi2_contingency(ct)
            test_name = "Chi-Square Test of Independence"
            df_deg = float(dof)
            sample_sizes = {f"{var_1} x {var_2}": int(ct.to_numpy().sum())}
            
            # Cramér's V effect size
            n_obs = ct.to_numpy().sum()
            min_dim = min(ct.shape[0] - 1, ct.shape[1] - 1)
            cramers_v = np.sqrt(stat / (n_obs * min_dim)) if min_dim > 0 and n_obs > 0 else 0.0
            effect_size = {"metric": "Cramér's V", "value": round(float(cramers_v), 4)}
            
            # Assumption: expected cell counts >= 5
            min_expected = float(expected.min())
            assumptions.append({
                "test": "Expected Frequencies >= 5",
                "statistic": round(min_expected, 2),
                "p_value": None,
                "passed": bool(min_expected >= 5.0),
                "message": f"Minimum expected frequency is {round(min_expected, 2)} (rule of thumb >= 5)"
            })
            details = {"contingency_shape": f"{ct.shape[0]}x{ct.shape[1]}"}

        # 5. Correlation Significance Test
        elif test_type in ("pearson_corr", "spearman_corr"):
            if not var_2 or var_2 not in df.columns:
                raise ValueError("Correlation test requires two numeric columns.")
            sub = df[[var_1, var_2]].dropna()
            v1, v2 = sub[var_1].to_numpy(), sub[var_2].to_numpy()
            sample_sizes = {"Paired records": len(v1)}
            
            if test_type == "pearson_corr":
                test_name = "Pearson Product-Moment Correlation Test"
                stat, p = stats.pearsonr(v1, v2)
            else:
                test_name = "Spearman Rank Correlation Test"
                stat, p = stats.spearmanr(v1, v2)
            df_deg = float(len(v1) - 2)
            effect_size = {"metric": "Correlation Coefficient (r)", "value": round(float(stat), 4)}

        # 6. Linear Regression Significance
        elif test_type == "linear_regression":
            if not var_2 or var_2 not in df.columns:
                raise ValueError("Linear regression requires independent (var_1) and dependent (var_2) variables.")
            sub = df[[var_1, var_2]].dropna()
            x = sm.add_constant(sub[var_1].to_numpy())
            y = sub[var_2].to_numpy()
            model = sm.OLS(y, x).fit()
            
            test_name = "Linear Regression Coefficient Significance (OLS)"
            stat = float(model.tvalues[1])  # t-statistic of slope
            p = float(model.pvalues[1])
            df_deg = float(model.df_resid)
            sample_sizes = {"Observations": len(y)}
            conf = model.conf_int(alpha=alpha)[1]
            conf_int = [round(float(conf[0]), 4), round(float(conf[1]), 4)]
            effect_size = {"metric": "R-squared (R²)", "value": round(float(model.rsquared), 4)}
            details = {
                "slope": round(float(model.params[1]), 4),
                "intercept": round(float(model.params[0]), 4),
                "std_err": round(float(model.bse[1]), 4),
                "f_statistic": round(float(model.fvalue), 4),
                "f_pvalue": float(model.f_pvalue)
            }
        else:
            raise ValueError(f"Unsupported test type '{test_type}'.")

        # Rigorous Decision Logic
        is_significant = bool(p < alpha)
        decision = "Reject H0 (Statistically Significant)" if is_significant else "Fail to Reject H0 (Not Statistically Significant)"
        
        if is_significant:
            conclusion = (
                f"With a test statistic of {round(float(stat), 4)} and p-value = {p:.5e} (< alpha = {alpha}), "
                f"we reject the null hypothesis. There is statistically significant evidence of a difference or relationship."
            )
        else:
            conclusion = (
                f"With a test statistic of {round(float(stat), 4)} and p-value = {p:.5e} (>= alpha = {alpha}), "
                f"we fail to reject the null hypothesis. There is insufficient evidence to conclude an effect at the {alpha} significance level. "
                f"(Note: Failing to reject H0 does not prove that H0 is true)."
            )

        result_id = str(uuid.uuid4())
        return {
            "result_id": result_id,
            "test_name": test_name,
            "variables": {"var_1": var_1, "var_2": var_2, "group_col": group_col, "group_val_1": group_val_1, "group_val_2": group_val_2},
            "test_statistic": round(float(stat), 5),
            "p_value": float(p),
            "alpha": float(alpha),
            "degrees_of_freedom": df_deg,
            "confidence_interval": conf_int,
            "effect_size": effect_size,
            "sample_sizes": sample_sizes,
            "assumption_checks": assumptions,
            "decision": decision,
            "conclusion": conclusion,
            "details": details,
            "created_at": datetime.utcnow().isoformat()
        }

    def apply_multiple_testing_correction(self, p_values: List[float], method: str = "benjamini_hochberg") -> List[Dict[str, Any]]:
        """Applies Bonferroni or Benjamini-Hochberg FDR correction"""
        n = len(p_values)
        if n == 0:
            return []
            
        results = []
        if method == "bonferroni":
            for i, p in enumerate(p_values):
                adj_p = min(1.0, p * n)
                results.append({"original_p": p, "adjusted_p": round(adj_p, 6), "method": "Bonferroni"})
        else:  # Benjamini-Hochberg
            sorted_indices = np.argsort(p_values)
            sorted_p = np.array(p_values)[sorted_indices]
            adj_p = np.zeros(n)
            
            # Step-up calculation
            adj_p[-1] = sorted_p[-1]
            for i in range(n - 2, -1, -1):
                rank = i + 1
                current_adj = (sorted_p[i] * n) / rank
                adj_p[i] = min(adj_p[i + 1], current_adj)
            adj_p = np.minimum(adj_p, 1.0)
            
            # Restore original order
            restored = np.zeros(n)
            restored[sorted_indices] = adj_p
            for orig, adj in zip(p_values, restored):
                results.append({"original_p": orig, "adjusted_p": round(float(adj), 6), "method": "Benjamini-Hochberg"})
                
        return results

testing_service = HypothesisTestingService()
