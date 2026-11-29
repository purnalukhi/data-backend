from typing import Any, Dict, List, Optional, Union
from pydantic import BaseModel, Field

class ImputationConfig(BaseModel):
    columns: List[str]
    method: str  # 'mean', 'median', 'mode', 'constant', 'ffill', 'bfill'
    constant_value: Optional[Union[str, int, float, bool]] = None

class MissingRowColRemovalConfig(BaseModel):
    target: str  # 'rows', 'columns'
    threshold_percentage: Optional[float] = None
    columns: Optional[List[str]] = None

class DuplicateRemovalConfig(BaseModel):
    subset_columns: Optional[List[str]] = None
    keep: str = "first"  # 'first', 'last'

class TypeConversionConfig(BaseModel):
    column: str
    target_type: str  # 'int', 'float', 'string', 'datetime', 'boolean', 'category'
    datetime_format: Optional[str] = None

class OutlierConfig(BaseModel):
    columns: List[str]
    method: str  # 'iqr', 'zscore'
    action: str  # 'cap', 'remove'
    threshold: Optional[float] = 1.5

class TextCleaningConfig(BaseModel):
    columns: List[str]
    operations: List[str]  # 'trim', 'lowercase', 'uppercase', 'titlecase', 'remove_special_chars'
    replace_from: Optional[str] = None
    replace_to: Optional[str] = None

class TransformationRequest(BaseModel):
    operation_type: str  # 'imputation', 'missing_removal', 'duplicates', 'type_conversion', 'outliers', 'text_cleaning', 'scaling', 'binning'
    config: Dict[str, Any]

class TransformationPreviewResponse(BaseModel):
    affected_rows: int
    affected_columns: List[str]
    before_preview: List[Dict[str, Any]]
    after_preview: List[Dict[str, Any]]
    explanation: str

class CleaningHistoryItem(BaseModel):
    step_number: int
    action_type: str
    description: str
    details: Dict[str, Any]
    timestamp: str
