from typing import Any, Dict
from sklearn.linear_model import LinearRegression, Ridge, Lasso, ElasticNet
from sklearn.tree import DecisionTreeRegressor
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor, HistGradientBoostingRegressor
from sklearn.svm import SVR

try:
    from xgboost import XGBRegressor
    HAS_XGBOOST = True
except ImportError:
    HAS_XGBOOST = False

def get_regression_models() -> Dict[str, Dict[str, Any]]:
    models = {
        "linear_regression": {
            "name": "Linear Regression (OLS)",
            "model": LinearRegression(),
            "param_grid": {}
        },
        "ridge": {
            "name": "Ridge Regression (L2)",
            "model": Ridge(random_state=42),
            "param_grid": {
                "regressor__alpha": [0.1, 1.0, 10.0]
            }
        },
        "lasso": {
            "name": "Lasso Regression (L1)",
            "model": Lasso(random_state=42),
            "param_grid": {
                "regressor__alpha": [0.01, 0.1, 1.0]
            }
        },
        "elastic_net": {
            "name": "ElasticNet Regression",
            "model": ElasticNet(random_state=42),
            "param_grid": {
                "regressor__alpha": [0.1, 1.0],
                "regressor__l1_ratio": [0.2, 0.5, 0.8]
            }
        },
        "decision_tree": {
            "name": "Decision Tree Regressor",
            "model": DecisionTreeRegressor(random_state=42),
            "param_grid": {
                "regressor__max_depth": [3, 5, 8, None],
                "regressor__min_samples_split": [2, 5]
            }
        },
        "random_forest": {
            "name": "Random Forest Regressor",
            "model": RandomForestRegressor(n_estimators=100, random_state=42),
            "param_grid": {
                "regressor__n_estimators": [50, 100],
                "regressor__max_depth": [5, 10, None]
            }
        },
        "svr": {
            "name": "Support Vector Regressor",
            "model": SVR(),
            "param_grid": {
                "regressor__C": [1.0, 5.0],
                "regressor__kernel": ["linear", "rbf"]
            }
        },
        "gradient_boosting": {
            "name": "Gradient Boosting Regressor",
            "model": GradientBoostingRegressor(n_estimators=100, random_state=42),
            "param_grid": {
                "regressor__n_estimators": [50, 100],
                "regressor__learning_rate": [0.05, 0.1]
            }
        },
        "hist_gradient_boosting": {
            "name": "HistGradientBoosting Regressor",
            "model": HistGradientBoostingRegressor(random_state=42),
            "param_grid": {
                "regressor__max_iter": [50, 100],
                "regressor__learning_rate": [0.05, 0.1]
            }
        }
    }

    if HAS_XGBOOST:
        models["xgboost"] = {
            "name": "XGBoost Regressor",
            "model": XGBRegressor(n_estimators=100, random_state=42),
            "param_grid": {
                "regressor__n_estimators": [50, 100],
                "regressor__learning_rate": [0.05, 0.1]
            }
        }

    return models
