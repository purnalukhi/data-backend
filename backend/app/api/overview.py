from fastapi import APIRouter, HTTPException, Query
import numpy as np
from app.services.dataset_service import dataset_service

router = APIRouter(prefix="/overview", tags=["Overview"])

@router.get("/{dataset_id}")
async def get_overview(dataset_id: str, original: bool = Query(False)):
    try:
        summary = dataset_service.get_summary(dataset_id, original=original)
        return summary
    except KeyError:
        raise HTTPException(status_code=404, detail="Dataset not found.")

@router.get("/{dataset_id}/table")
async def get_interactive_table(
    dataset_id: str,
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=5, le=100),
    sort_by: str = Query(None),
    sort_dir: str = Query("asc"),
    search: str = Query(None),
    original: bool = Query(False)
):
    try:
        df = dataset_service.get_dataset(dataset_id, original=original)
        
        # Filtering / Search across string representations
        if search and search.strip():
            s_term = search.strip().lower()
            mask = df.astype(str).apply(lambda row: row.str.lower().str.contains(s_term, regex=False).any(), axis=1)
            filtered_df = df[mask]
        else:
            filtered_df = df

        # Sorting
        if sort_by and sort_by in filtered_df.columns:
            ascending = (sort_dir.lower() == "asc")
            filtered_df = filtered_df.sort_values(by=sort_by, ascending=ascending)

        total_records = len(filtered_df)
        total_pages = max(1, (total_records + page_size - 1) // page_size)
        start_idx = (page - 1) * page_size
        end_idx = start_idx + page_size

        page_records = filtered_df.iloc[start_idx:end_idx].replace({np.nan: None}).to_dict(orient="records")

        return {
            "page": page,
            "page_size": page_size,
            "total_records": total_records,
            "total_pages": total_pages,
            "columns": list(df.columns),
            "records": page_records
        }
    except KeyError:
        raise HTTPException(status_code=404, detail="Dataset not found.")
