import json
import uuid
from typing import Any, Dict, List, Optional
import pandas as pd
import numpy as np

from app.config import settings

class HypothesisService:
    def _generate_empirical_hypotheses(self, df: pd.DataFrame, user_goal: Optional[str] = None) -> List[Dict[str, Any]]:
        """Generates real, testable hypotheses based strictly on the dataset's actual schema and column types."""
        num_cols = df.select_dtypes(include=[np.number]).columns.tolist()
        cat_cols = df.select_dtypes(include=['object', 'category', 'bool']).columns.tolist()
        
        hypotheses = []

        # 1. Look for Binary / Categorical vs Numeric relationship (t-test / ANOVA)
        for cat in cat_cols:
            n_cat = df[cat].nunique()
            if 2 <= n_cat <= 6:
                for num in num_cols:
                    if len(hypotheses) >= 3:
                        break
                    
                    if n_cat == 2:
                        cats = list(df[cat].dropna().unique())
                        hypotheses.append({
                            "id": str(uuid.uuid4()),
                            "title": f"Difference in {num.replace('_', ' ').title()} by {cat.replace('_', ' ').title()}",
                            "research_question": f"Is there a statistically significant difference in mean {num} between {cats[0]} and {cats[1]} in {cat}?",
                            "null_hypothesis": f"H0: The population mean of {num} is equal across both categories of {cat} (μ1 = μ2).",
                            "alt_hypothesis": f"H1: The population mean of {num} differs significantly between {cat} categories (μ1 ≠ μ2).",
                            "independent_variable": cat,
                            "dependent_variable": num,
                            "suggested_test": "welch_t_test",
                            "test_rationale": f"Welch's t-test compares the means of two independent groups ({cat}) on a continuous metric ({num}) without requiring equal variance.",
                            "required_assumptions": ["Continuous dependent variable", "Independent observations", "Approximate normality in each group"],
                            "potential_limitations": "Outliers or severe skewness may impact test reliability; Mann-Whitney U test can be used as a non-parametric alternative.",
                            "expected_interpretation": "A p-value < 0.05 indicates meaningful divergence between group means."
                        })
                    else:
                        hypotheses.append({
                            "id": str(uuid.uuid4()),
                            "title": f"Variation in {num.replace('_', ' ').title()} across {cat.replace('_', ' ').title()} Groups",
                            "research_question": f"Does the average {num} vary significantly across the {n_cat} distinct groups of {cat}?",
                            "null_hypothesis": f"H0: Mean {num} is identical across all levels of {cat} (μ1 = μ2 = ... = μk).",
                            "alt_hypothesis": f"H1: At least one group of {cat} has a significantly different mean {num}.",
                            "independent_variable": cat,
                            "dependent_variable": num,
                            "suggested_test": "one_way_anova",
                            "test_rationale": "One-Way ANOVA is the standard parametric test for comparing means across three or more independent groups.",
                            "required_assumptions": ["Normality within each category", "Homogeneity of variances (Levene's test)", "Independence of samples"],
                            "potential_limitations": "Significant ANOVA result requires post-hoc pairwise testing to identify which specific pairs differ.",
                            "expected_interpretation": "Rejecting H0 suggests that grouping by this factor explains significant variance in the numeric variable."
                        })

        # 2. Look for Numeric vs Numeric relationship (Pearson / Linear Regression)
        if len(num_cols) >= 2:
            # Pick strongest correlated pair or first two
            sub_corr = df[num_cols].corr().abs()
            np.fill_diagonal(sub_corr.values, 0)
            
            # Find top correlated pair
            best_pair = (num_cols[0], num_cols[1])
            max_c = -1
            for i, c1 in enumerate(num_cols):
                for j, c2 in enumerate(num_cols):
                    if i < j and sub_corr.loc[c1, c2] > max_c:
                        max_c = sub_corr.loc[c1, c2]
                        best_pair = (c1, c2)
            
            c1, c2 = best_pair
            hypotheses.append({
                "id": str(uuid.uuid4()),
                "title": f"Linear Association Between {c1.replace('_', ' ').title()} and {c2.replace('_', ' ').title()}",
                "research_question": f"Is there a statistically significant linear correlation between {c1} and {c2}?",
                "null_hypothesis": f"H0: The true population correlation between {c1} and {c2} is zero (ρ = 0).",
                "alt_hypothesis": f"H1: There is a non-zero linear association between {c1} and {c2} (ρ ≠ 0).",
                "independent_variable": c1,
                "dependent_variable": c2,
                "suggested_test": "pearson_corr",
                "test_rationale": "Pearson correlation assesses the strength and direction of linear relationship between two continuous variables.",
                "required_assumptions": ["Bivariate normality", "Linear relationship", "Absence of extreme bivariate outliers"],
                "potential_limitations": "Correlation measures association, not causation; non-linear dependencies may not be captured.",
                "expected_interpretation": "Rejecting H0 confirms significant co-movement between these indicators."
            })
            
            # Regression hypothesis
            hypotheses.append({
                "id": str(uuid.uuid4()),
                "title": f"Predictive Impact of {c1.replace('_', ' ').title()} on {c2.replace('_', ' ').title()}",
                "research_question": f"Does an increase in {c1} reliably predict changes in {c2}?",
                "null_hypothesis": f"H0: The regression slope coefficient β1 is zero (no predictive effect).",
                "alt_hypothesis": f"H1: The regression slope coefficient β1 is significantly different from zero.",
                "independent_variable": c1,
                "dependent_variable": c2,
                "suggested_test": "linear_regression",
                "test_rationale": "Ordinary Least Squares (OLS) linear regression tests whether changes in the predictor variable explain variance in the target.",
                "required_assumptions": ["Linearity", "Independence of residuals", "Homoscedasticity", "Normal distribution of errors"],
                "potential_limitations": "Omitted variable bias and potential confounding factors.",
                "expected_interpretation": "A significant t-statistic on the coefficient indicates that the independent variable is a meaningful linear predictor."
            })

        # 3. Categorical vs Categorical relationship (Chi-Square)
        if len(cat_cols) >= 2:
            c1, c2 = cat_cols[0], cat_cols[1]
            hypotheses.append({
                "id": str(uuid.uuid4()),
                "title": f"Independence Test between {c1.replace('_', ' ').title()} and {c2.replace('_', ' ').title()}",
                "research_question": f"Is distribution of {c1} independent of {c2}?",
                "null_hypothesis": f"H0: The variables {c1} and {c2} are independent (no association).",
                "alt_hypothesis": f"H1: There is a statistically significant dependency between {c1} and {c2}.",
                "independent_variable": c1,
                "dependent_variable": c2,
                "suggested_test": "chi_square",
                "test_rationale": "Chi-Square Test of Independence evaluates whether contingency frequencies depart from expected random frequencies.",
                "required_assumptions": ["Expected frequencies in each cell should generally be >= 5", "Mutually exclusive categories", "Independent observations"],
                "potential_limitations": "Does not determine direction of association; sensitive to large sample sizes inflating significance.",
                "expected_interpretation": "Rejecting H0 demonstrates that category membership in one variable is correlated with category in the other."
            })

        return hypotheses[:5]

    def generate_hypotheses(self, df: pd.DataFrame, user_goal: Optional[str] = None) -> List[Dict[str, Any]]:
        # If Gemini API key is present and configured, we can ask Gemini for rich domain hypotheses
        if settings.GEMINI_API_KEY and settings.GEMINI_API_KEY.strip() not in ("", "your_actual_gemini_api_key"):
            try:
                from google import genai
                client = genai.Client(api_key=settings.GEMINI_API_KEY)
                
                # Prepare dataset summary (aggregated only, never raw data)
                summary_info = {
                    "columns": list(df.columns),
                    "dtypes": {str(k): str(v) for k, v in df.dtypes.items()},
                    "num_cols": df.select_dtypes(include=[np.number]).columns.tolist(),
                    "cat_cols": df.select_dtypes(include=['object', 'category', 'bool']).columns.tolist(),
                    "row_count": len(df),
                    "user_goal": user_goal or "General exploratory data science investigation"
                }
                
                prompt = f"""
You are an expert Data Scientist and Biostatistician.
Given this tabular dataset schema:
Columns and Dtypes: {summary_info['dtypes']}
Numerical Columns: {summary_info['num_cols']}
Categorical Columns: {summary_info['cat_cols']}
User Investigation Objective: {summary_info['user_goal']}

Generate 4 to 5 statistically testable, scientifically rigorous hypotheses that CAN be tested with the provided columns.
Supported suggested_test types MUST be strictly one of:
['independent_t_test', 'welch_t_test', 'paired_t_test', 'mann_whitney', 'one_way_anova', 'kruskal_wallis', 'chi_square', 'pearson_corr', 'linear_regression']

Return a valid JSON array of objects with these exact keys:
[
  {{
    "id": "hypo_1",
    "title": "Clear hypothesis title",
    "research_question": "Precise research question",
    "null_hypothesis": "Formal H0 statement",
    "alt_hypothesis": "Formal H1 statement",
    "independent_variable": "exact column name",
    "dependent_variable": "exact column name",
    "suggested_test": "one of the supported test strings",
    "test_rationale": "Statistical reason for test selection",
    "required_assumptions": ["Assumption 1", "Assumption 2"],
    "potential_limitations": "Statistical caveat or limitation",
    "expected_interpretation": "What rejecting H0 indicates"
  }}
]
Do not return Markdown or conversational text; return ONLY the raw JSON array.
"""
                response = client.models.generate_content(
                    model=settings.GEMINI_MODEL,
                    contents=prompt
                )
                text = response.text.strip()
                if "```json" in text:
                    text = text.split("```json")[1].split("```")[0].strip()
                elif "```" in text:
                    text = text.split("```")[1].split("```")[0].strip()
                parsed = json.loads(text)
                if isinstance(parsed, list) and len(parsed) > 0:
                    for item in parsed:
                        if "id" not in item:
                            item["id"] = str(uuid.uuid4())
                    return parsed
            except Exception as e:
                # Graceful fallback to empirical generator if Gemini call encounters rate limits or offline
                pass

        # Fallback to empirical hypothesis generator
        return self._generate_empirical_hypotheses(df, user_goal)

hypothesis_service = HypothesisService()
