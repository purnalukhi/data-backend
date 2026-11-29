import pytest
import numpy as np
import pandas as pd
from app.utils.sample_datasets import load_sample_dataset
from app.services.dataset_service import dataset_service
from app.services.cleaning_service import cleaning_service
from app.services.eda_service import eda_service
from app.services.quality_service import quality_service
from app.services.testing_service import testing_service
from app.services.feature_service import feature_service
from app.services.model_service import model_service
from app.utils.safe_eval import evaluate_safe_expression

def test_sample_datasets():
    iris = load_sample_dataset("iris")
    assert len(iris) == 150
    assert "species" in iris.columns

    titanic = load_sample_dataset("titanic")
    assert len(titanic) == 300
    assert "survived" in titanic.columns

def test_safe_expression_evaluator():
    df = pd.DataFrame({"a": [10, 20, 30], "b": [2, 4, 5]})
    res = evaluate_safe_expression(df, "a + b * 2")
    assert list(res) == [14, 28, 40]

    res_log = evaluate_safe_expression(df, "log(a)")
    assert len(res_log) == 3
    assert np.isclose(res_log.iloc[0], np.log(10))

def test_data_quality():
    df = pd.DataFrame({
        "num": [1, 2, np.nan, 4, 5],
        "cat": ["A", "B", "A", "B", "A"],
        "const": [1, 1, 1, 1, 1]
    })
    q = quality_service.analyze_quality(df)
    assert q["quality_score"] < 100
    assert "const" in q["constant_columns"]

def test_cleaning_imputation_and_undo():
    df = pd.DataFrame({"num": [10.0, np.nan, 30.0, 40.0]})
    ds_id = dataset_service.register_dataset("Test Impute", df, source_type="test")
    
    # Impute with median (which is 30.0 for [10, 30, 40])
    cleaning_service.apply_transformation(ds_id, "imputation", {"columns": ["num"], "method": "median"})
    updated = dataset_service.get_dataset(ds_id)
    assert not updated["num"].isna().any()
    assert updated["num"].iloc[1] == 30.0

    # Undo
    undone = cleaning_service.undo(ds_id)
    assert undone is True
    reverted = dataset_service.get_dataset(ds_id)
    assert pd.isna(reverted["num"].iloc[1])

def test_statistical_testing():
    np.random.seed(42)
    df = pd.DataFrame({
        "group": ["A"] * 50 + ["B"] * 50,
        "score": list(np.random.normal(50, 5, 50)) + list(np.random.normal(65, 5, 50))
    })
    res = testing_service.run_test(
        df=df,
        test_type="welch_t_test",
        var_1="score",
        group_col="group",
        group_val_1="A",
        group_val_2="B"
    )
    assert res["p_value"] < 0.001
    assert "Reject H0" in res["decision"]

def test_machine_learning_classification():
    iris = load_sample_dataset("iris")
    ds_id = dataset_service.register_dataset("Iris ML Test", iris, source_type="test")
    
    results = model_service.train_models(
        dataset_id=ds_id,
        df=iris,
        task_type="classification",
        target_col="species",
        feature_cols=["sepal_length", "sepal_width", "petal_length", "petal_width"],
        model_keys=["logistic_regression", "random_forest"],
        test_size=0.25,
        random_state=42
    )
    assert len(results) == 2
    assert results[0]["status"] == "Completed"
    assert results[0]["metrics"]["accuracy"] > 0.80

    # Test prediction
    model_id = results[0]["model_id"]
    pred = model_service.predict(model_id, [{"sepal_length": 5.1, "sepal_width": 3.5, "petal_length": 1.4, "petal_width": 0.2}])
    assert len(pred["predictions"]) == 1
    assert pred["predictions"][0] == "setosa"

def test_report_generation():
    iris = load_sample_dataset("iris")
    ds_id = dataset_service.register_dataset("Report Iris Test", iris, source_type="test")
    report_data = {
        "summary": dataset_service.get_summary(ds_id),
        "quality": quality_service.analyze_quality(iris),
        "cleaning_history": [],
        "numerical_stats": eda_service.get_numerical_statistics(iris),
        "correlations": eda_service.get_correlation_matrix(iris),
        "test_results": [],
        "ml_results": [],
        "ai_insights": {"summary": "Iris dataset report test", "insights": ["Well-separated species"]}
    }
    from app.services.report_service import report_service
    html_id, html_path = report_service.generate_html_report(ds_id, report_data)
    pdf_id, pdf_path = report_service.generate_pdf_report(ds_id, report_data)
    assert html_id is not None
    assert pdf_id is not None
