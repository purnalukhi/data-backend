from typing import Any, Dict, List, Optional
import numpy as np
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
    roc_curve,
    auc,
    precision_recall_curve,
    mean_absolute_error,
    mean_squared_error,
    r2_score,
    silhouette_score,
    davies_bouldin_score,
    calinski_harabasz_score
)

def evaluate_classification(
    y_true: np.ndarray,
    y_pred: np.ndarray,
    y_proba: Optional[np.ndarray] = None,
    classes: Optional[List[str]] = None
) -> Dict[str, Any]:
    acc = float(accuracy_score(y_true, y_pred))
    prec_macro = float(precision_score(y_true, y_pred, average="macro", zero_division=0))
    prec_weighted = float(precision_score(y_true, y_pred, average="weighted", zero_division=0))
    rec_macro = float(recall_score(y_true, y_pred, average="macro", zero_division=0))
    rec_weighted = float(recall_score(y_true, y_pred, average="weighted", zero_division=0))
    f1_macro = float(f1_score(y_true, y_pred, average="macro", zero_division=0))
    f1_weighted = float(f1_score(y_true, y_pred, average="weighted", zero_division=0))

    cm = confusion_matrix(y_true, y_pred)
    cm_list = [[int(val) for val in row] for row in cm]

    roc_data = None
    pr_data = None
    roc_auc_val = None

    # Binary ROC-AUC calculation
    n_classes = len(np.unique(y_true))
    if n_classes == 2 and y_proba is not None:
        try:
            proba_positive = y_proba[:, 1] if y_proba.ndim > 1 else y_proba
            fpr, tpr, _ = roc_curve(y_true, proba_positive)
            roc_auc_val = float(auc(fpr, tpr))
            # Downsample curve points for UI chart (max 30 points)
            step = max(1, len(fpr) // 30)
            roc_data = [
                {"fpr": round(float(fpr[i]), 4), "tpr": round(float(tpr[i]), 4)}
                for i in range(0, len(fpr), step)
            ]
            
            p_curve, r_curve, _ = precision_recall_curve(y_true, proba_positive)
            step_pr = max(1, len(p_curve) // 30)
            pr_data = [
                {"recall": round(float(r_curve[i]), 4), "precision": round(float(p_curve[i]), 4)}
                for i in range(0, len(p_curve), step_pr)
            ]
        except Exception:
            pass

    return {
        "metrics": {
            "accuracy": round(acc, 4),
            "precision_macro": round(prec_macro, 4),
            "precision_weighted": round(prec_weighted, 4),
            "recall_macro": round(rec_macro, 4),
            "recall_weighted": round(rec_weighted, 4),
            "f1_macro": round(f1_macro, 4),
            "f1_weighted": round(f1_weighted, 4),
            "roc_auc": round(roc_auc_val, 4) if roc_auc_val is not None else None
        },
        "confusion_matrix": cm_list,
        "class_labels": classes if classes else [str(c) for c in np.unique(y_true)],
        "roc_curve": roc_data,
        "pr_curve": pr_data
    }

def evaluate_regression(
    y_true: np.ndarray,
    y_pred: np.ndarray,
    n_features: int
) -> Dict[str, Any]:
    mae = float(mean_absolute_error(y_true, y_pred))
    mse = float(mean_squared_error(y_true, y_pred))
    rmse = float(np.sqrt(mse))
    r2 = float(r2_score(y_true, y_pred))
    
    n_samples = len(y_true)
    adj_r2 = float(1 - (1 - r2) * (n_samples - 1) / (n_samples - n_features - 1)) if (n_samples - n_features - 1) > 0 else r2

    residuals = y_true - y_pred

    # Downsample points for scatter visualization (up to 150 points)
    step = max(1, n_samples // 150)
    actual_vs_pred = [
        {"actual": round(float(y_true[i]), 4), "predicted": round(float(y_pred[i]), 4)}
        for i in range(0, n_samples, step)
    ]
    res_plot = [
        {"predicted": round(float(y_pred[i]), 4), "residual": round(float(residuals[i]), 4)}
        for i in range(0, n_samples, step)
    ]

    return {
        "metrics": {
            "mae": round(mae, 4),
            "mse": round(mse, 4),
            "rmse": round(rmse, 4),
            "r_squared": round(r2, 4),
            "adjusted_r_squared": round(adj_r2, 4)
        },
        "actual_vs_pred": actual_vs_pred,
        "residuals": res_plot
    }

def evaluate_clustering(
    X: np.ndarray,
    labels: np.ndarray
) -> Dict[str, Any]:
    n_labels = len(np.unique(labels[labels != -1]))
    if n_labels < 2:
        return {
            "silhouette_score": None,
            "davies_bouldin": None,
            "calinski_harabasz": None,
            "clusters_found": n_labels,
            "message": "Fewer than 2 distinct valid clusters found."
        }
    
    try:
        sil = float(silhouette_score(X, labels))
    except Exception:
        sil = None
    try:
        db = float(davies_bouldin_score(X, labels))
    except Exception:
        db = None
    try:
        ch = float(calinski_harabasz_score(X, labels))
    except Exception:
        ch = None

    return {
        "silhouette_score": round(sil, 4) if sil is not None else None,
        "davies_bouldin": round(db, 4) if db is not None else None,
        "calinski_harabasz": round(ch, 4) if ch is not None else None,
        "clusters_found": n_labels
    }
