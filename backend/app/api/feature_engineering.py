from typing import List, Optional
from pydantic import BaseModel
from fastapi import APIRouter, HTTPException
from app.services.dataset_service import dataset_service
from app.services.feature_service import feature_service

router = APIRouter(prefix="/features", tags=["Feature Engineering & Selection"])

class DerivedFeatureRequest(BaseModel):
    new_column_name: str
    expression: str

class DateExtractionRequest(BaseModel):
    column: str
    features: List[str]  # 'year', 'month', 'day', 'dayofweek', 'is_weekend'

class CategoricalEncodingRequest(BaseModel):
    column: str
    method: str = "one_hot"  # 'one_hot', 'label'

class ColumnOperationRequest(BaseModel):
    columns: Optional[List[str]] = None
    rename_mapping: Optional[dict[str, str]] = None
    operation: str  # 'drop', 'rename'

class FeatureSelectionRequest(BaseModel):
    target_column: str
    feature_columns: List[str]
    method: str = "random_forest"  # 'random_forest', 'variance', 'anova_f', 'mutual_info', 'lasso', 'rfe'
    k: Optional[int] = None

@router.post("/create/{dataset_id}")
async def create_derived_feature(dataset_id: str, payload: DerivedFeatureRequest):
    try:
        df = dataset_service.get_dataset(dataset_id)
        updated_df = feature_service.create_derived_feature(df, payload.new_column_name, payload.expression)
        dataset_service.set_current_dataset(dataset_id, updated_df)
        return {
            "success": True,
            "message": f"Successfully created derived column '{payload.new_column_name}'.",
            "updated_summary": dataset_service.get_summary(dataset_id)
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/extract-date/{dataset_id}")
async def extract_date_features(dataset_id: str, payload: DateExtractionRequest):
    try:
        df = dataset_service.get_dataset(dataset_id)
        updated_df = feature_service.extract_datetime_features(df, payload.column, payload.features)
        dataset_service.set_current_dataset(dataset_id, updated_df)
        return {
            "success": True,
            "message": f"Extracted datetime features from '{payload.column}'.",
            "updated_summary": dataset_service.get_summary(dataset_id)
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/encode/{dataset_id}")
async def encode_categorical_feature(dataset_id: str, payload: CategoricalEncodingRequest):
    try:
        df = dataset_service.get_dataset(dataset_id)
        updated_df = feature_service.encode_categorical(df, payload.column, payload.method)
        dataset_service.set_current_dataset(dataset_id, updated_df)
        return {
            "success": True,
            "message": f"Applied {payload.method} encoding to '{payload.column}'.",
            "updated_summary": dataset_service.get_summary(dataset_id)
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/columns/{dataset_id}")
async def manage_columns(dataset_id: str, payload: ColumnOperationRequest):
    try:
        df = dataset_service.get_dataset(dataset_id).copy()
        if payload.operation == "drop" and payload.columns:
            df = df.drop(columns=payload.columns)
            msg = f"Dropped columns: {payload.columns}"
        elif payload.operation == "rename" and payload.rename_mapping:
            df = df.rename(columns=payload.rename_mapping)
            msg = f"Renamed columns: {payload.rename_mapping}"
        else:
            raise ValueError("Invalid column operation.")
            
        dataset_service.set_current_dataset(dataset_id, df)
        return {
            "success": True,
            "message": msg,
            "updated_summary": dataset_service.get_summary(dataset_id)
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/select/{dataset_id}")
async def select_features(dataset_id: str, payload: FeatureSelectionRequest):
    try:
        df = dataset_service.get_dataset(dataset_id)
        result = feature_service.select_features(
            df=df,
            target_col=payload.target_column,
            feature_cols=payload.feature_columns,
            method=payload.method,
            k=payload.k
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
