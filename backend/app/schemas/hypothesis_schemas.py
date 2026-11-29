from typing import Any, Dict, List, Optional
from pydantic import BaseModel

class HypothesisItem(BaseModel):
    id: str
    title: str
    research_question: str
    null_hypothesis: str
    alt_hypothesis: str
    independent_variable: str
    dependent_variable: str
    suggested_test: str
    test_rationale: str
    required_assumptions: List[str]
    potential_limitations: str
    expected_interpretation: str

class HypothesisGenerationRequest(BaseModel):
    user_investigation_goal: Optional[str] = None

class HypothesisGenerationResponse(BaseModel):
    hypotheses: List[HypothesisItem]
    context_used: str

class HypothesisTestExecutionRequest(BaseModel):
    test_type: str  # 'independent_t_test', 'welch_t_test', 'paired_t_test', 'mann_whitney', 'wilcoxon', 'one_way_anova', 'kruskal_wallis', 'chi_square', 'pearson_corr', 'spearman_corr', 'shapiro_wilk', 'levene', 'linear_regression'
    var_1: str
    var_2: Optional[str] = None
    group_col: Optional[str] = None
    group_val_1: Optional[str] = None
    group_val_2: Optional[str] = None
    alpha: float = 0.05
    alternative: str = "two-sided"  # 'two-sided', 'greater', 'less'

class HypothesisTestResult(BaseModel):
    test_name: str
    variables: Dict[str, Any]
    test_statistic: float
    p_value: float
    alpha: float
    degrees_of_freedom: Optional[float] = None
    confidence_interval: Optional[List[float]] = None
    effect_size: Optional[Dict[str, Any]] = None
    sample_sizes: Dict[str, int]
    assumption_checks: List[Dict[str, Any]]
    decision: str  # 'Reject H0' or 'Fail to Reject H0'
    conclusion: str
    details: Dict[str, Any]
