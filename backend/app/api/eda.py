from fastapi import APIRouter, HTTPException, Query
from app.services.dataset_service import dataset_service
from app.services.eda_service import eda_service

router = APIRouter(prefix="/eda", tags=["Exploratory Data Analysis"])

@router.get("/{dataset_id}/overview")
async def get_eda_overview(dataset_id: str, original: bool = Query(False)):
    try:
        df = dataset_service.get_dataset(dataset_id, original=original)
        num_stats = eda_service.get_numerical_statistics(df)
        cat_stats = eda_service.get_categorical_statistics(df)
        corr_matrix = eda_service.get_correlation_matrix(df, method="pearson", threshold=0.3)
        return {
            "numerical_summary": num_stats,
            "categorical_summary": cat_stats,
            "top_correlations": corr_matrix.get("significant_pairs", [])
        }
    except KeyError:
        raise HTTPException(status_code=404, detail="Dataset not found.")

@router.get("/{dataset_id}/statistics")
async def get_statistics(dataset_id: str, original: bool = Query(False)):
    try:
        df = dataset_service.get_dataset(dataset_id, original=original)
        num_stats = eda_service.get_numerical_statistics(df)
        cat_stats = eda_service.get_categorical_statistics(df)
        return {
            "numerical": num_stats,
            "categorical": cat_stats
        }
    except KeyError:
        raise HTTPException(status_code=404, detail="Dataset not found.")

@router.get("/{dataset_id}/univariate")
async def get_univariate_analysis(dataset_id: str, column: str = Query(...), original: bool = Query(False)):
    try:
        df = dataset_service.get_dataset(dataset_id, original=original)
        return eda_service.get_univariate(df, column)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/{dataset_id}/bivariate")
async def get_bivariate_analysis(
    dataset_id: str,
    x: str = Query(...),
    y: str = Query(...),
    original: bool = Query(False)
):
    try:
        df = dataset_service.get_dataset(dataset_id, original=original)
        return eda_service.get_bivariate(df, x_col=x, y_col=y)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/{dataset_id}/multivariate")
async def get_multivariate_analysis(dataset_id: str, original: bool = Query(False)):
    try:
        df = dataset_service.get_dataset(dataset_id, original=original)
        corr_pearson = eda_service.get_correlation_matrix(df, method="pearson")
        corr_spearman = eda_service.get_correlation_matrix(df, method="spearman")
        outliers = eda_service.get_outliers_summary(df)
        return {
            "pearson": corr_pearson,
            "spearman": corr_spearman,
            "outliers": outliers
        }
    except KeyError:
        raise HTTPException(status_code=404, detail="Dataset not found.")

@router.get("/{dataset_id}/correlation")
async def get_correlation(
    dataset_id: str,
    method: str = Query("pearson"),
    threshold: float = Query(0.0),
    original: bool = Query(False)
):
    try:
        df = dataset_service.get_dataset(dataset_id, original=original)
        return eda_service.get_correlation_matrix(df, method=method, threshold=threshold)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/{dataset_id}/outliers")
async def get_outliers(dataset_id: str, original: bool = Query(False)):
    try:
        df = dataset_service.get_dataset(dataset_id, original=original)
        return {"outliers": eda_service.get_outliers_summary(df)}
    except KeyError:
        raise HTTPException(status_code=404, detail="Dataset not found.")
