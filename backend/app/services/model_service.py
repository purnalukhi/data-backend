import time
import uuid
import json
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
import pandas as pd
import numpy as np
import joblib

from sklearn.model_selection import train_test_split, cross_val_score, GridSearchCV
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import LabelEncoder

from app.config import ARTIFACTS_DIR
from app.database import get_db_connection
from app.ml.preprocessing import build_preprocessor
from app.ml.classification import get_classification_models
from app.ml.regression import get_regression_models
from app.ml.clustering import get_clustering_models
from app.ml.evaluation import evaluate_classification, evaluate_regression, evaluate_clustering

class ModelService:
    def __init__(self):
        # In-memory storage for active trained pipelines: model_id -> pipeline object
        self._active_pipelines: Dict[str, Any] = {}

    def detect_problem_type(self, df: pd.DataFrame, target_col: Optional[str]) -> Dict[str, Any]:
        if not target_col or target_col not in df.columns:
            return {
                "detected_task": "clustering",
                "confidence": 0.85,
                "reason": "No target column specified. Clustering (unsupervised learning) is suggested."
            }
        
        s = df[target_col].dropna()
        n_unique = s.nunique()
        is_num = np.issubdtype(s.dtype, np.number)

        if not is_num or (is_num and n_unique <= 10 and len(s) > 30):
            return {
                "detected_task": "classification",
                "confidence": 0.95 if not is_num else 0.80,
                "target_type": "categorical" if not is_num else f"discrete numeric ({n_unique} unique classes)",
                "classes": [str(c) for c in s.unique()[:10]],
                "reason": f"Target column '{target_col}' has {n_unique} distinct classes."
            }
        else:
            return {
                "detected_task": "regression",
                "confidence": 0.95,
                "target_type": "continuous numeric",
                "reason": f"Target column '{target_col}' contains continuous numeric values with {n_unique} unique levels."
            }

    def recommend_models(self, df: pd.DataFrame, task_type: str, n_features: int) -> List[Dict[str, Any]]:
        n_samples = len(df)
        recs = []

        if task_type == "classification":
            recs.append({
                "model_name": "Random Forest Classifier",
                "algorithm_key": "random_forest",
                "task_type": "classification",
                "suitability_score": 0.95,
                "pros": ["High accuracy", "Handles non-linear patterns", "Resistant to overfitting", "Provides feature importances"],
                "cons": ["Slightly slower inference on very large datasets", "Less interpretable than a single tree"],
                "recommended": True
            })
            recs.append({
                "model_name": "Logistic Regression",
                "algorithm_key": "logistic_regression",
                "task_type": "classification",
                "suitability_score": 0.85 if n_samples > 50 else 0.70,
                "pros": ["Highly interpretable odds ratios", "Fast training", "Calibrated probabilities"],
                "cons": ["Assumes linear decision boundary", "Sensitive to outliers and multicollinearity"],
                "recommended": True
            })
            recs.append({
                "model_name": "HistGradientBoosting Classifier",
                "algorithm_key": "hist_gradient_boosting",
                "task_type": "classification",
                "suitability_score": 0.92,
                "pros": ["State of the art boosting performance", "Native handling of missing values", "High speed"],
                "cons": ["Hyperparameter sensitive", "Requires careful regularization"],
                "recommended": True
            })
            recs.append({
                "model_name": "Support Vector Machine (SVC)",
                "algorithm_key": "svm",
                "task_type": "classification",
                "suitability_score": 0.78,
                "pros": ["Effective in high-dimensional spaces", "Versatile kernel functions"],
                "cons": ["Computationally expensive on large datasets (O(n^3))", "Requires scaled features"],
                "recommended": False
            })

        elif task_type == "regression":
            recs.append({
                "model_name": "Random Forest Regressor",
                "algorithm_key": "random_forest",
                "task_type": "regression",
                "suitability_score": 0.95,
                "pros": ["Captures non-linear interactions", "Robust to monotonic outliers", "Feature importances"],
                "cons": ["Cannot extrapolate beyond training domain", "Larger memory footprint"],
                "recommended": True
            })
            recs.append({
                "model_name": "Ridge Regression (L2)",
                "algorithm_key": "ridge",
                "task_type": "regression",
                "suitability_score": 0.88,
                "pros": ["Prevents multicollinearity instability", "Fast analytic solution", "Interpretable coefficients"],
                "cons": ["Linear assumption", "Retains all features (no sparse selection)"],
                "recommended": True
            })
            recs.append({
                "model_name": "HistGradientBoosting Regressor",
                "algorithm_key": "hist_gradient_boosting",
                "task_type": "regression",
                "suitability_score": 0.92,
                "pros": ["Top benchmark accuracy on tabular regression", "Built-in missing value routing"],
                "cons": ["Complex tuning", "Black box predictions"],
                "recommended": True
            })
            recs.append({
                "model_name": "Lasso Regression (L1)",
                "algorithm_key": "lasso",
                "task_type": "regression",
                "suitability_score": 0.82,
                "pros": ["Enforces sparsity (built-in feature selection)", "Simple formula"],
                "cons": ["Arbitrarily selects one feature among collinear groups"],
                "recommended": False
            })

        else:  # clustering
            recs.append({
                "model_name": "K-Means Clustering",
                "algorithm_key": "kmeans",
                "task_type": "clustering",
                "suitability_score": 0.90,
                "pros": ["Fast and scalable", "Easy geometric interpretation via cluster centroids"],
                "cons": ["Assumes spherical clusters with equal variance", "Requires specifying k in advance"],
                "recommended": True
            })
            recs.append({
                "model_name": "DBSCAN Density Clustering",
                "algorithm_key": "dbscan",
                "task_type": "clustering",
                "suitability_score": 0.82,
                "pros": ["Discovers arbitrarily shaped clusters", "Identifies noise/outlier points automatically"],
                "cons": ["Sensitive to eps and min_samples parameters", "Struggles with varying densities"],
                "recommended": False
            })

        return recs

    def train_models(
        self,
        dataset_id: str,
        df: pd.DataFrame,
        task_type: str,
        target_col: Optional[str],
        feature_cols: List[str],
        model_keys: List[str],
        test_size: float = 0.20,
        random_state: int = 42,
        cv_folds: int = 5,
        tune_hyperparameters: bool = False,
        scaling_method: str = "standard",
        imputation_strategy: str = "median"
    ) -> List[Dict[str, Any]]:
        
        # Validation
        if not feature_cols:
            raise ValueError("At least one feature column must be selected.")
            
        # Clean working subset
        needed_cols = list(feature_cols)
        if target_col and target_col in df.columns:
            needed_cols.append(target_col)
        sub_df = df[needed_cols].copy()
        
        if target_col:
            sub_df = sub_df.dropna(subset=[target_col])
        if len(sub_df) < 15:
            raise ValueError("Insufficient non-null rows to train models (need >= 15).")

        # Classification / Regression target handling
        y = None
        target_encoder = None
        class_labels = None
        stratify = None

        if task_type in ("classification", "regression"):
            if not target_col or target_col not in sub_df.columns:
                raise ValueError(f"Target column '{target_col}' is required for {task_type}.")
            
            y_raw = sub_df[target_col]
            if task_type == "classification":
                target_encoder = LabelEncoder()
                y = target_encoder.fit_transform(y_raw.astype(str))
                class_labels = [str(c) for c in target_encoder.classes_]
                # Check class representation for stratification
                class_counts = pd.Series(y).value_counts()
                if (class_counts >= 2).all():
                    stratify = y
            else:
                y = pd.to_numeric(y_raw, errors="coerce").fillna(y_raw.median()).to_numpy()

        X = sub_df[feature_cols]

        # Train / Test split
        if task_type != "clustering":
            X_train, X_test, y_train, y_test = train_test_split(
                X, y, test_size=test_size, random_state=random_state, stratify=stratify
            )
        else:
            X_train, X_test, y_train, y_test = X, X, None, None

        # Build column transformer preprocessor
        preprocessor, num_cols, cat_cols = build_preprocessor(
            X_train, feature_cols, scaling_method=scaling_method, imputation_strategy=imputation_strategy
        )

        results = []

        if task_type == "classification":
            available_models = get_classification_models()
        elif task_type == "regression":
            available_models = get_regression_models()
        else:
            available_models = get_clustering_models()

        for key in model_keys:
            if key not in available_models:
                continue

            info = available_models[key]
            model_name = info["name"]
            start_time = time.time()
            model_id = str(uuid.uuid4())

            try:
                if task_type in ("classification", "regression"):
                    model_step = "classifier" if task_type == "classification" else "regressor"
                    estimator = info["model"]
                    pipe = Pipeline(steps=[
                        ("preprocessor", preprocessor),
                        (model_step, estimator)
                    ])

                    # Hyperparameter tuning if requested
                    param_grid = info.get("param_grid", {})
                    if tune_hyperparameters and param_grid:
                        search = GridSearchCV(pipe, param_grid=param_grid, cv=min(3, cv_folds), n_jobs=1)
                        search.fit(X_train, y_train)
                        fitted_pipe = search.best_estimator_
                        best_params = search.best_params_
                    else:
                        fitted_pipe = pipe.fit(X_train, y_train)
                        best_params = {}

                    # Evaluation on holdout test set
                    y_pred = fitted_pipe.predict(X_test)
                    training_time = round(time.time() - start_time, 3)

                    # Extract feature importances if available
                    feat_importances = []
                    try:
                        inner_est = fitted_pipe.named_steps[model_step]
                        if hasattr(inner_est, "feature_importances_"):
                            # Get transformed feature names if possible
                            raw_names = num_cols + cat_cols
                            importances = inner_est.feature_importances_
                            for i, imp in enumerate(importances[:len(raw_names)]):
                                feat_importances.append({"feature": raw_names[i], "importance": round(float(imp), 4)})
                            feat_importances.sort(key=lambda x: x["importance"], reverse=True)
                    except Exception:
                        pass

                    if task_type == "classification":
                        y_proba = None
                        try:
                            if hasattr(fitted_pipe, "predict_proba"):
                                y_proba = fitted_pipe.predict_proba(X_test)
                        except Exception:
                            pass
                        eval_res = evaluate_classification(y_test, y_pred, y_proba, classes=class_labels)
                    else:
                        eval_res = evaluate_regression(y_test, y_pred, n_features=len(feature_cols))

                    eval_res["feature_importances"] = feat_importances

                else:  # Clustering
                    estimator_cls = info["model_cls"]
                    est = estimator_cls(**info.get("default_params", {}))
                    pipe = Pipeline(steps=[
                        ("preprocessor", preprocessor),
                        ("clusterer", est)
                    ])
                    fitted_pipe = pipe.fit(X_train)
                    labels = fitted_pipe.named_steps["clusterer"].labels_
                    training_time = round(time.time() - start_time, 3)
                    
                    # Preprocessed matrix for metric calculation
                    X_transformed = fitted_pipe.named_steps["preprocessor"].transform(X_train)
                    eval_res = evaluate_clustering(X_transformed, labels)
                    best_params = {}

                # Save pipeline artifact to disk alongside class_labels
                artifact_file = ARTIFACTS_DIR / f"{model_id}.joblib"
                save_bundle = {
                    "pipeline": fitted_pipe,
                    "class_labels": class_labels,
                    "task_type": task_type
                }
                joblib.dump(save_bundle, artifact_file)
                self._active_pipelines[model_id] = save_bundle

                # Persist model in database
                conn = get_db_connection()
                cursor = conn.cursor()
                cursor.execute("""
                    INSERT INTO trained_models 
                    (id, dataset_id, model_name, task_type, target_column, feature_columns, metrics_json, hyperparameters_json, artifact_path, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    model_id, dataset_id, model_name, task_type, target_col,
                    json.dumps(feature_cols), json.dumps(eval_res.get("metrics", {})),
                    json.dumps(best_params), str(artifact_file), datetime.utcnow().isoformat()
                ))
                conn.commit()
                conn.close()

                model_result = {
                    "model_id": model_id,
                    "model_name": model_name,
                    "algorithm_key": key,
                    "task_type": task_type,
                    "training_time_seconds": training_time,
                    "metrics": eval_res.get("metrics", eval_res),
                    "confusion_matrix": eval_res.get("confusion_matrix"),
                    "class_labels": eval_res.get("class_labels"),
                    "feature_importances": eval_res.get("feature_importances"),
                    "roc_curve": eval_res.get("roc_curve"),
                    "pr_curve": eval_res.get("pr_curve"),
                    "actual_vs_pred": eval_res.get("actual_vs_pred"),
                    "residuals": eval_res.get("residuals"),
                    "status": "Completed"
                }
                results.append(model_result)

            except Exception as e:
                results.append({
                    "model_id": model_id,
                    "model_name": model_name,
                    "algorithm_key": key,
                    "task_type": task_type,
                    "training_time_seconds": round(time.time() - start_time, 3),
                    "metrics": {},
                    "status": f"Failed: {str(e)}"
                })

        return results

    def predict(self, model_id: str, input_records: List[Dict[str, Any]]) -> Dict[str, Any]:
        # Load model bundle
        bundle = self._active_pipelines.get(model_id)
        if bundle is None:
            artifact_file = ARTIFACTS_DIR / f"{model_id}.joblib"
            if not artifact_file.exists():
                raise KeyError(f"Trained model '{model_id}' was not found.")
            bundle = joblib.load(artifact_file)
            self._active_pipelines[model_id] = bundle

        if isinstance(bundle, dict):
            pipeline = bundle["pipeline"]
            class_labels = bundle.get("class_labels")
            task_type = bundle.get("task_type", "unknown")
        else:
            pipeline = bundle
            class_labels = None
            task_type = "unknown"

        # Fetch model metadata if needed
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM trained_models WHERE id = ?", (model_id,))
        row = cursor.fetchone()
        conn.close()
        
        if row and task_type == "unknown":
            task_type = row["task_type"]
        model_name = row["model_name"] if row else "Trained Model"

        # Construct DataFrame from input records
        df_input = pd.DataFrame(input_records)
        raw_preds = pipeline.predict(df_input)
        
        clean_preds = []
        for p in raw_preds:
            if class_labels and isinstance(p, (int, np.integer)) and 0 <= p < len(class_labels):
                clean_preds.append(class_labels[p])
            elif isinstance(p, (np.integer, bool)):
                clean_preds.append(int(p))
            elif isinstance(p, np.floating):
                clean_preds.append(round(float(p), 4))
            else:
                clean_preds.append(str(p))

        proba_list = None
        if hasattr(pipeline, "predict_proba"):
            try:
                probas = pipeline.predict_proba(df_input)
                classes = class_labels if class_labels else pipeline.classes_
                proba_list = []
                for p_row in probas:
                    p_dict = {str(classes[i]): round(float(p_row[i]), 4) for i in range(len(classes))}
                    proba_list.append(p_dict)
            except Exception:
                pass

        return {
            "model_id": model_id,
            "model_name": model_name,
            "task_type": task_type,
            "predictions": clean_preds,
            "probabilities": proba_list
        }

model_service = ModelService()
