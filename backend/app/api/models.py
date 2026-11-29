import json
from typing import List, Optional
from pydantic import BaseModel
from fastapi import APIRouter, HTTPException, Query
from app.services.dataset_service import dataset_service
from app.services.model_service import model_service
from app.database import get_db_connection
from app.schemas.ml_schemas import ModelTrainingRequest, PredictionRequest

router = APIRouter(prefix="/models", tags=["Machine Learning"])

class TaskDetectRequest(BaseModel):
    target_column: Optional[str] = None

@router.post("/detect-task/{dataset_id}")
async def detect_task(dataset_id: str, payload: TaskDetectRequest):
    try:
        df = dataset_service.get_dataset(dataset_id)
        return model_service.detect_problem_type(df, payload.target_column)
    except KeyError:
        raise HTTPException(status_code=404, detail="Dataset not found.")

@router.post("/recommend/{dataset_id}")
async def recommend_models(dataset_id: str, payload: TaskDetectRequest):
    try:
        df = dataset_service.get_dataset(dataset_id)
        task_info = model_service.detect_problem_type(df, payload.target_column)
        task_type = task_info["detected_task"]
        recommendations = model_service.recommend_models(df, task_type=task_type, n_features=len(df.columns) - 1)
        return {
            "task_info": task_info,
            "recommendations": recommendations
        }
    except KeyError:
        raise HTTPException(status_code=404, detail="Dataset not found.")

@router.post("/train/{dataset_id}")
async def train_models(dataset_id: str, payload: ModelTrainingRequest):
    try:
        df = dataset_service.get_dataset(dataset_id)
        results = model_service.train_models(
            dataset_id=dataset_id,
            df=df,
            task_type=payload.task_type,
            target_col=payload.target_column,
            feature_cols=payload.feature_columns,
            model_keys=payload.model_names,
            test_size=payload.test_size,
            random_state=payload.random_state,
            cv_folds=payload.cv_folds,
            tune_hyperparameters=payload.tune_hyperparameters,
            scaling_method=payload.scaling_method or "standard",
            imputation_strategy=payload.imputation_strategy or "median"
        )
        return {"task_type": payload.task_type, "results": results}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/compare/{dataset_id}")
async def compare_models(dataset_id: str):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT * FROM trained_models WHERE dataset_id = ? ORDER BY created_at DESC
    """, (dataset_id,))
    rows = cursor.fetchall()
    conn.close()

    models_data = []
    for r in rows:
        d = dict(r)
        d["metrics"] = json.loads(d["metrics_json"]) if d["metrics_json"] else {}
        d["feature_columns"] = json.loads(d["feature_columns"]) if d["feature_columns"] else []
        models_data.append(d)

    return {"dataset_id": dataset_id, "models": models_data}

@router.post("/predict/{dataset_id}")
async def make_prediction(dataset_id: str, payload: PredictionRequest):
    try:
        preds = model_service.predict(payload.model_id, payload.input_records)
        return preds
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/{model_id}/details")
async def get_model_details(model_id: str):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM trained_models WHERE id = ?", (model_id,))
    row = cursor.fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Model artifact not found.")
    d = dict(row)
    d["metrics"] = json.loads(d["metrics_json"]) if d["metrics_json"] else {}
    d["feature_columns"] = json.loads(d["feature_columns"]) if d["feature_columns"] else []
    return d
