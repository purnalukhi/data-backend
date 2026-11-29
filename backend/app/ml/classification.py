from typing import Any, Dict
from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier, HistGradientBoostingClassifier
from sklearn.neighbors import KNeighborsClassifier
from sklearn.svm import SVC
from sklearn.naive_bayes import GaussianNB

try:
    from xgboost import XGBClassifier
    HAS_XGBOOST = True
except ImportError:
    HAS_XGBOOST = False

def get_classification_models() -> Dict[str, Dict[str, Any]]:
    models = {
        "logistic_regression": {
            "name": "Logistic Regression",
            "model": LogisticRegression(max_iter=1000, random_state=42),
            "param_grid": {
                "classifier__C": [0.1, 1.0, 10.0]
            }
        },
        "decision_tree": {
            "name": "Decision Tree",
            "model": DecisionTreeClassifier(random_state=42),
            "param_grid": {
                "classifier__max_depth": [3, 5, 10, None],
                "classifier__min_samples_split": [2, 5]
            }
        },
        "random_forest": {
            "name": "Random Forest",
            "model": RandomForestClassifier(n_estimators=100, random_state=42),
            "param_grid": {
                "classifier__n_estimators": [50, 100],
                "classifier__max_depth": [5, 10, None]
            }
        },
        "knn": {
            "name": "K-Nearest Neighbors",
            "model": KNeighborsClassifier(n_neighbors=5),
            "param_grid": {
                "classifier__n_neighbors": [3, 5, 7]
            }
        },
        "svm": {
            "name": "Support Vector Machine",
            "model": SVC(probability=True, random_state=42),
            "param_grid": {
                "classifier__C": [0.5, 1.0, 5.0],
                "classifier__kernel": ["linear", "rbf"]
            }
        },
        "naive_bayes": {
            "name": "Gaussian Naive Bayes",
            "model": GaussianNB(),
            "param_grid": {}
        },
        "gradient_boosting": {
            "name": "Gradient Boosting",
            "model": GradientBoostingClassifier(n_estimators=100, random_state=42),
            "param_grid": {
                "classifier__n_estimators": [50, 100],
                "classifier__learning_rate": [0.05, 0.1]
            }
        },
        "hist_gradient_boosting": {
            "name": "HistGradientBoosting",
            "model": HistGradientBoostingClassifier(random_state=42),
            "param_grid": {
                "classifier__max_iter": [50, 100],
                "classifier__learning_rate": [0.05, 0.1]
            }
        }
    }

    if HAS_XGBOOST:
        models["xgboost"] = {
            "name": "XGBoost Classifier",
            "model": XGBClassifier(n_estimators=100, eval_metric="logloss", random_state=42),
            "param_grid": {
                "classifier__n_estimators": [50, 100],
                "classifier__learning_rate": [0.05, 0.1]
            }
        }

    return models
