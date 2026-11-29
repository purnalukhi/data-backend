from typing import Any, Dict, List, Optional
from pydantic import BaseModel

class NumericalSummaryItem(BaseModel):
    column: str
    count: int
    mean: Optional[float]
    median: Optional[float]
    std: Optional[float]
    var: Optional[float]
    min: Optional[float]
    max: Optional[float]
    range: Optional[float]
    q1: Optional[float]
    q3: Optional[float]
    iqr: Optional[float]
    skewness: Optional[float]
    kurtosis: Optional[float]
    p5: Optional[float]
    p95: Optional[float]

class CategoricalSummaryItem(BaseModel):
    column: str
    unique_count: int
    top_value: Optional[str]
    top_frequency: Optional[int]
    frequency_distribution: Dict[str, int]
    percentage_distribution: Dict[str, float]

class UnivariateDistribution(BaseModel):
    column: str
    data_type: str
    histogram_bins: Optional[List[float]] = None
    histogram_counts: Optional[List[int]] = None
    kde_x: Optional[List[float]] = None
    kde_y: Optional[List[float]] = None
    box_stats: Optional[Dict[str, float]] = None
    category_counts: Optional[List[Dict[str, Any]]] = None

class BivariateResponse(BaseModel):
    x_column: str
    y_column: str
    relationship_type: str  # 'num_num', 'num_cat', 'cat_cat'
    points: Optional[List[Dict[str, Any]]] = None
    regression_line: Optional[Dict[str, Any]] = None
    grouped_stats: Optional[List[Dict[str, Any]]] = None
    contingency_table: Optional[Dict[str, Any]] = None
    pearson_corr: Optional[float] = None
    spearman_corr: Optional[float] = None

class CorrelationMatrixResponse(BaseModel):
    method: str
    columns: List[str]
    matrix: List[List[Optional[float]]]
    significant_pairs: List[Dict[str, Any]]
