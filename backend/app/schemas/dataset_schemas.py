from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field

class ColumnMeta(BaseModel):
    name: str
    dtype: str
    non_null_count: int
    missing_count: int
    missing_percentage: float
    unique_count: int
    sample_values: List[Any]

class DatasetSummary(BaseModel):
    id: str
    name: str
    source_type: str
    original_filename: Optional[str] = None
    row_count: int
    column_count: int
    total_cells: int
    memory_usage_bytes: int
    memory_usage_formatted: str
    created_at: str
    updated_at: str
    numerical_columns: List[str]
    categorical_columns: List[str]
    datetime_columns: List[str]
    boolean_columns: List[str]
    missing_cells_total: int
    missing_cells_percentage: float
    duplicate_rows_count: int
    duplicate_rows_percentage: float
    columns_info: List[ColumnMeta]

class DatasetPreviewResponse(BaseModel):
    summary: DatasetSummary
    head: List[Dict[str, Any]]
    tail: List[Dict[str, Any]]

class PasteDataRequest(BaseModel):
    name: str = "Pasted Dataset"
    data: str
    delimiter: Optional[str] = ","
    has_header: bool = True

class SampleDatasetRequest(BaseModel):
    sample_id: str
