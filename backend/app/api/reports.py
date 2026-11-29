import os
from typing import Any, Dict, Optional
from pydantic import BaseModel
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import FileResponse

from app.services.dataset_service import dataset_service
from app.services.quality_service import quality_service
from app.services.cleaning_service import cleaning_service
from app.services.eda_service import eda_service
from app.services.gemini_service import gemini_service
from app.services.report_service import report_service
from app.database import get_db_connection

router = APIRouter(prefix="/reports", tags=["Reporting"])

class ReportGenerateRequest(BaseModel):
    format: str = "html"  # 'html' or 'pdf'
    title: Optional[str] = None

@router.post("/generate/{dataset_id}")
async def generate_report(dataset_id: str, payload: ReportGenerateRequest):
    try:
        df = dataset_service.get_dataset(dataset_id)
        summary = dataset_service.get_summary(dataset_id)
        quality = quality_service.analyze_quality(df)
        cleaning_history = cleaning_service.get_history(dataset_id)
        num_stats = eda_service.get_numerical_statistics(df)
        corr_matrix = eda_service.get_correlation_matrix(df, method="pearson", threshold=0.3)
        
        # Fetch tests from DB
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM hypothesis_history WHERE dataset_id = ?", (dataset_id,))
        tests = [dict(r) for r in cursor.fetchall()]
        
        cursor.execute("SELECT * FROM trained_models WHERE dataset_id = ?", (dataset_id,))
        ml_rows = [dict(r) for r in cursor.fetchall()]
        conn.close()

        ai_insights = gemini_service.interpret_module("dataset_overview", summary)

        report_payload = {
            "summary": summary,
            "quality": quality,
            "cleaning_history": cleaning_history,
            "numerical_stats": num_stats,
            "correlations": corr_matrix,
            "test_results": tests,
            "ml_results": ml_rows,
            "ai_insights": ai_insights
        }

        if payload.format.lower() == "pdf":
            report_id, file_path = report_service.generate_pdf_report(dataset_id, report_payload)
        else:
            report_id, file_path = report_service.generate_html_report(dataset_id, report_payload)

        return {
            "success": True,
            "report_id": report_id,
            "format": payload.format.upper(),
            "download_url": f"/api/reports/{report_id}/download"
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/{report_id}/download")
async def download_report(report_id: str):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM generated_reports WHERE id = ?", (report_id,))
    row = cursor.fetchone()
    conn.close()

    if not row:
        raise HTTPException(status_code=404, detail="Report not found.")

    file_path = row["file_path"]
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Report file missing on server.")

    fmt = row["format"].lower()
    media_type = "application/pdf" if fmt == "pdf" else "text/html"
    return FileResponse(file_path, media_type=media_type, filename=os.path.basename(file_path))
