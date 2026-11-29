from fastapi import APIRouter, HTTPException
from app.services.cleaning_service import cleaning_service
from app.services.dataset_service import dataset_service
from app.schemas.cleaning_schemas import TransformationRequest

router = APIRouter(prefix="/cleaning", tags=["Cleaning & Preprocessing"])

@router.post("/{dataset_id}/preview")
async def preview_cleaning(dataset_id: str, payload: TransformationRequest):
    try:
        preview = cleaning_service.preview_transformation(
            dataset_id=dataset_id,
            operation_type=payload.operation_type,
            config=payload.config
        )
        return preview
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/{dataset_id}/apply")
async def apply_cleaning(dataset_id: str, payload: TransformationRequest):
    try:
        history_item = cleaning_service.apply_transformation(
            dataset_id=dataset_id,
            operation_type=payload.operation_type,
            config=payload.config
        )
        updated_summary = dataset_service.get_summary(dataset_id)
        return {
            "success": True,
            "applied_step": history_item,
            "updated_summary": updated_summary
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/{dataset_id}/history")
async def get_cleaning_history(dataset_id: str):
    return {"history": cleaning_service.get_history(dataset_id)}

@router.post("/{dataset_id}/undo")
async def undo_last_cleaning(dataset_id: str):
    success = cleaning_service.undo(dataset_id)
    if not success:
        raise HTTPException(status_code=400, detail="No further actions to undo.")
    updated_summary = dataset_service.get_summary(dataset_id)
    return {
        "success": True,
        "message": "Reverted previous transformation.",
        "updated_summary": updated_summary
    }

@router.post("/{dataset_id}/reset")
async def reset_cleaning(dataset_id: str):
    cleaning_service.reset(dataset_id)
    updated_summary = dataset_service.get_summary(dataset_id)
    return {
        "success": True,
        "message": "Reset dataset to original uploaded state.",
        "updated_summary": updated_summary
    }
