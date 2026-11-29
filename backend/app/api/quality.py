from fastapi import APIRouter, HTTPException, Query
from app.services.dataset_service import dataset_service
from app.services.quality_service import quality_service

router = APIRouter(prefix="/quality", tags=["Data Quality"])

@router.get("/{dataset_id}")
async def get_quality_assessment(dataset_id: str, original: bool = Query(False)):
    try:
        df = dataset_service.get_dataset(dataset_id, original=original)
        assessment = quality_service.analyze_quality(df)
        return assessment
    except KeyError:
        raise HTTPException(status_code=404, detail="Dataset not found.")
