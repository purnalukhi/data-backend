import io
from typing import Optional
from fastapi import APIRouter, File, UploadFile, Form, HTTPException, Query
from fastapi.responses import StreamingResponse
import pandas as pd

from app.services.dataset_service import dataset_service
from app.schemas.dataset_schemas import PasteDataRequest, SampleDatasetRequest, DatasetSummary

router = APIRouter(prefix="/datasets", tags=["Datasets"])

@router.post("/upload")
async def upload_dataset(
    file: UploadFile = File(...),
    sheet_name: Optional[str] = Form(None)
):
    try:
        file_bytes = await file.read()
        dataset_id, df = dataset_service.load_from_file(file_bytes, file.filename, sheet_name=sheet_name)
        preview_data = dataset_service.get_preview(dataset_id)
        return {
            "success": True,
            "dataset_id": dataset_id,
            "filename": file.filename,
            "preview": preview_data
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to process uploaded file: {str(e)}")

@router.post("/paste")
async def paste_dataset(payload: PasteDataRequest):
    try:
        dataset_id = dataset_service.create_from_paste(
            name=payload.name,
            text_data=payload.data,
            delimiter=payload.delimiter or ",",
            has_header=payload.has_header
        )
        preview_data = dataset_service.get_preview(dataset_id)
        return {
            "success": True,
            "dataset_id": dataset_id,
            "preview": preview_data
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse pasted data: {str(e)}")

@router.post("/sample")
async def select_sample_dataset(payload: SampleDatasetRequest):
    try:
        dataset_id = dataset_service.create_from_sample(payload.sample_id)
        preview_data = dataset_service.get_preview(dataset_id)
        return {
            "success": True,
            "dataset_id": dataset_id,
            "preview": preview_data
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to load sample dataset: {str(e)}")

@router.get("/")
async def list_datasets():
    return {"datasets": dataset_service.list_datasets()}

@router.get("/{dataset_id}")
async def get_dataset_details(dataset_id: str, original: bool = Query(False)):
    try:
        return dataset_service.get_summary(dataset_id, original=original)
    except KeyError:
        raise HTTPException(status_code=404, detail="Dataset not found.")

@router.get("/{dataset_id}/preview")
async def get_dataset_preview(dataset_id: str, limit: int = Query(15), original: bool = Query(False)):
    try:
        return dataset_service.get_preview(dataset_id, limit=limit, original=original)
    except KeyError:
        raise HTTPException(status_code=404, detail="Dataset not found.")

@router.get("/{dataset_id}/download")
async def download_dataset(dataset_id: str, format: str = Query("csv"), original: bool = Query(False)):
    try:
        df = dataset_service.get_dataset(dataset_id, original=original)
        summary = dataset_service.get_summary(dataset_id, original=original)
        base_name = summary.get("name", "dataset").replace(" ", "_").lower()
        
        if format == "xlsx":
            output = io.BytesIO()
            with pd.ExcelWriter(output, engine="openpyxl") as writer:
                df.to_excel(writer, index=False)
            output.seek(0)
            return StreamingResponse(
                output,
                media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                headers={"Content-Disposition": f"attachment; filename={base_name}.xlsx"}
            )
        elif format == "parquet":
            output = io.BytesIO()
            df.to_parquet(output, index=False)
            output.seek(0)
            return StreamingResponse(
                output,
                media_type="application/octet-stream",
                headers={"Content-Disposition": f"attachment; filename={base_name}.parquet"}
            )
        else:  # CSV default
            csv_str = df.to_csv(index=False)
            return StreamingResponse(
                io.StringIO(csv_str),
                media_type="text/csv",
                headers={"Content-Disposition": f"attachment; filename={base_name}.csv"}
            )
    except KeyError:
        raise HTTPException(status_code=404, detail="Dataset not found.")

@router.delete("/{dataset_id}")
async def delete_dataset(dataset_id: str):
    dataset_service.delete_dataset(dataset_id)
    return {"success": True, "message": f"Dataset {dataset_id} deleted."}
