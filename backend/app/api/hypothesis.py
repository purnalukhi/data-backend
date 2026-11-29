from fastapi import APIRouter, HTTPException, Query
from app.services.dataset_service import dataset_service
from app.services.hypothesis_service import hypothesis_service
from app.services.testing_service import testing_service
from app.database import get_db_connection
from app.schemas.hypothesis_schemas import HypothesisGenerationRequest, HypothesisTestExecutionRequest

router = APIRouter(prefix="/hypothesis", tags=["Hypothesis Generation & Testing"])

@router.post("/generate/{dataset_id}")
async def generate_hypotheses(dataset_id: str, payload: HypothesisGenerationRequest):
    try:
        df = dataset_service.get_dataset(dataset_id)
        hypotheses = hypothesis_service.generate_hypotheses(df, user_goal=payload.user_investigation_goal)
        return {
            "success": True,
            "hypotheses": hypotheses,
            "context_used": payload.user_investigation_goal or "Automated Empirical Schema Analysis"
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/test/{dataset_id}")
async def run_hypothesis_test(dataset_id: str, payload: HypothesisTestExecutionRequest):
    try:
        df = dataset_service.get_dataset(dataset_id)
        result = testing_service.run_test(
            df=df,
            test_type=payload.test_type,
            var_1=payload.var_1,
            var_2=payload.var_2,
            group_col=payload.group_col,
            group_val_1=payload.group_val_1,
            group_val_2=payload.group_val_2,
            alpha=payload.alpha,
            alternative=payload.alternative
        )

        # Persist test in database
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO hypothesis_history 
            (id, dataset_id, hypothesis_title, test_name, variables, test_statistic, p_value, alpha, decision, conclusion, details_json, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            result["result_id"], dataset_id, result["test_name"], result["test_name"],
            str(result["variables"]), result["test_statistic"], result["p_value"],
            result["alpha"], result["decision"], result["conclusion"],
            str(result["details"]), result["created_at"]
        ))
        conn.commit()
        conn.close()

        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/history/{dataset_id}")
async def get_test_history(dataset_id: str):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT * FROM hypothesis_history WHERE dataset_id = ? ORDER BY created_at DESC
    """, (dataset_id,))
    rows = cursor.fetchall()
    conn.close()
    return {"history": [dict(r) for r in rows]}

@router.post("/correction")
async def apply_correction(p_values: list[float], method: str = Query("benjamini_hochberg")):
    adjusted = testing_service.apply_multiple_testing_correction(p_values, method=method)
    return {"adjusted_results": adjusted}
