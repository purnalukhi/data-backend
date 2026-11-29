from typing import List, Optional, Tuple
import pandas as pd
import numpy as np
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler, MinMaxScaler, RobustScaler, OneHotEncoder

def build_preprocessor(
    df: pd.DataFrame,
    feature_cols: List[str],
    scaling_method: str = "standard",
    imputation_strategy: str = "median"
) -> Tuple[ColumnTransformer, List[str], List[str]]:
    
    num_cols = [c for c in feature_cols if c in df.columns and np.issubdtype(df[c].dtype, np.number)]
    cat_cols = [c for c in feature_cols if c in df.columns and c not in num_cols]

    # Numeric pipeline
    if scaling_method == "minmax":
        scaler = MinMaxScaler()
    elif scaling_method == "robust":
        scaler = RobustScaler()
    elif scaling_method == "none":
        scaler = "passthrough"
    else:
        scaler = StandardScaler()

    num_pipe = Pipeline(steps=[
        ("imputer", SimpleImputer(strategy=imputation_strategy if imputation_strategy in ["mean", "median"] else "median")),
        ("scaler", scaler)
    ])

    # Categorical pipeline
    cat_pipe = Pipeline(steps=[
        ("imputer", SimpleImputer(strategy="most_frequent")),
        ("encoder", OneHotEncoder(handle_unknown="ignore", sparse_output=False))
    ])

    transformers = []
    if num_cols:
        transformers.append(("num", num_pipe, num_cols))
    if cat_cols:
        transformers.append(("cat", cat_pipe, cat_cols))

    preprocessor = ColumnTransformer(transformers=transformers, remainder="drop")
    return preprocessor, num_cols, cat_cols
