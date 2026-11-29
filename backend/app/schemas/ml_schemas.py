from typing import Any, Dict, List, Optional
from pydantic import BaseModel

class ModelRecommendationItem(BaseModel):
    model_name: str
    algorithm_key: str
    task_type: str
    suitability_score: float
    pros: List[str]
    cons: List[str]
    recommended: bool

class ModelTrainingRequest(BaseModel):
    task_type: str  # 'classification', 'regression', 'clustering'
    target_column: Optional[str] = None
    feature_columns: List[str]
    model_names: List[str]
    test_size: float = 0.20
    random_state: int = 42
    cv_folds: int = 5
    tune_hyperparameters: bool = False
    scaling_method: Optional[str] = "standard"  # 'none', 'standard', 'minmax', 'robust'
    imputation_strategy: Optional[str] = "median"  # 'mean', 'median', 'constant'

class ModelEvaluationMetrics(BaseModel):
    model_name: str
    algorithm_key: str
    task_type: str
    training_time_seconds: float
    metrics: Dict[str, Any]
    confusion_matrix: Optional[List[List[int]]] = None
    class_labels: Optional[List[str]] = None
    feature_importances: Optional[List[Dict[str, Any]]] = None
    roc_curve: Optional[Dict[str, Any]] = None
    pr_curve: Optional[Dict[str, Any]] = None
    residuals: Optional[Dict[str, Any]] = None
    status: str = "Completed"

class ModelLeaderboardResponse(BaseModel):
    task_type: str
    models: List[ModelEvaluationMetrics]
    best_model: str

class PredictionRequest(BaseModel):
    model_id: str
    input_records: List[Dict[str, Any]]

class PredictionResponse(BaseModel):
    model_name: str
    task_type: str
    predictions: List[Any]
    probabilities: Optional[List[Dict[str, float]]] = None
