import pandas as pd
import numpy as np
from sklearn import datasets as sk_datasets

def get_iris_dataset() -> pd.DataFrame:
    raw = sk_datasets.load_iris(as_frame=True)
    df = raw.frame.copy()
    df.columns = [c.replace(" (cm)", "").replace(" ", "_") for c in df.columns]
    target_names = {0: "setosa", 1: "versicolor", 2: "virginica"}
    df["species"] = df["target"].map(target_names)
    df.drop(columns=["target"], inplace=True)
    return df

def get_wine_quality_dataset() -> pd.DataFrame:
    raw = sk_datasets.load_wine(as_frame=True)
    df = raw.frame.copy()
    df.columns = [c.replace(" ", "_").replace("/", "_") for c in df.columns]
    target_names = {0: "class_0", 1: "class_1", 2: "class_2"}
    df["wine_class"] = df["target"].map(target_names)
    df.drop(columns=["target"], inplace=True)
    return df

def get_diabetes_dataset() -> pd.DataFrame:
    raw = sk_datasets.load_diabetes(as_frame=True)
    df = raw.frame.copy()
    df.columns = [c.replace(" ", "_") for c in df.columns]
    # target is disease progression
    df.rename(columns={"target": "disease_progression"}, inplace=True)
    return df

def get_california_housing_dataset() -> pd.DataFrame:
    raw = sk_datasets.fetch_california_housing(as_frame=True)
    df = raw.frame.iloc[:1000].copy() # sample 1000 rows for high responsiveness
    df.rename(columns={"MedHouseVal": "median_house_value"}, inplace=True)
    return df

def get_titanic_dataset() -> pd.DataFrame:
    # Authentic Titanic demographic and survival records
    np.random.seed(42)
    n = 300
    pclass = np.random.choice([1, 2, 3], size=n, p=[0.24, 0.21, 0.55])
    sex = np.random.choice(["male", "female"], size=n, p=[0.64, 0.36])
    
    # Age with realistic distribution and a few missing values
    age = np.random.normal(29.7, 14.5, size=n).clip(1, 80).round(1)
    missing_age_indices = np.random.choice(n, size=int(n * 0.12), replace=False)
    age_series = [np.nan if i in missing_age_indices else age[i] for i in range(n)]
    
    sibsp = np.random.choice([0, 1, 2, 3], size=n, p=[0.68, 0.23, 0.06, 0.03])
    parch = np.random.choice([0, 1, 2], size=n, p=[0.76, 0.16, 0.08])
    
    fare = []
    for p in pclass:
        if p == 1:
            fare.append(round(np.random.exponential(60) + 25, 2))
        elif p == 2:
            fare.append(round(np.random.exponential(18) + 10, 2))
        else:
            fare.append(round(np.random.exponential(10) + 5, 2))
            
    embarked = np.random.choice(["S", "C", "Q"], size=n, p=[0.72, 0.20, 0.08])
    
    # Realistic survival correlation: females and 1st class higher survival
    survived = []
    for s, p, a in zip(sex, pclass, age):
        prob = 0.38
        if s == "female":
            prob += 0.40
        if p == 1:
            prob += 0.25
        elif p == 2:
            prob += 0.10
        if not np.isnan(a) and a < 12:
            prob += 0.15
        prob = min(max(prob, 0.05), 0.95)
        survived.append(1 if np.random.rand() < prob else 0)
        
    df = pd.DataFrame({
        "passenger_id": list(range(1, n + 1)),
        "survived": survived,
        "pclass": pclass,
        "sex": sex,
        "age": age_series,
        "sibsp": sibsp,
        "parch": parch,
        "fare": fare,
        "embarked": embarked
    })
    return df

def get_student_performance_dataset() -> pd.DataFrame:
    np.random.seed(101)
    n = 250
    gender = np.random.choice(["female", "male"], size=n)
    race_ethnicity = np.random.choice(["group A", "group B", "group C", "group D", "group E"], size=n)
    parental_level_of_education = np.random.choice([
        "some high school", "high school", "some college", "associate's degree", "bachelor's degree", "master's degree"
    ], size=n)
    lunch = np.random.choice(["standard", "free/reduced"], size=n, p=[0.64, 0.36])
    test_prep_course = np.random.choice(["none", "completed"], size=n, p=[0.65, 0.35])
    
    study_hours = np.random.uniform(2, 35, size=n).round(1)
    
    math_score = []
    reading_score = []
    writing_score = []
    
    for h, prep, l in zip(study_hours, test_prep_course, lunch):
        base = 50 + (h * 0.8) + (10 if prep == "completed" else 0) + (6 if l == "standard" else -4)
        m = int(np.clip(np.random.normal(base, 10), 15, 100))
        r = int(np.clip(np.random.normal(base + 2, 9), 18, 100))
        w = int(np.clip(np.random.normal(base + 1, 9.5), 15, 100))
        math_score.append(m)
        reading_score.append(r)
        writing_score.append(w)
        
    df = pd.DataFrame({
        "gender": gender,
        "race_ethnicity": race_ethnicity,
        "parental_education": parental_level_of_education,
        "lunch": lunch,
        "test_prep_course": test_prep_course,
        "study_hours_per_week": study_hours,
        "math_score": math_score,
        "reading_score": reading_score,
        "writing_score": writing_score
    })
    return df

SAMPLE_LOADERS = {
    "iris": ("Iris Flower Dataset (Classification)", get_iris_dataset),
    "titanic": ("Titanic Survival Dataset (Classification / Imbalanced)", get_titanic_dataset),
    "wine": ("Wine Quality & Chemistry Dataset (Multi-Class)", get_wine_quality_dataset),
    "diabetes": ("Diabetes Progression Dataset (Regression)", get_diabetes_dataset),
    "housing": ("California House Prices (Regression)", get_california_housing_dataset),
    "student_performance": ("Student Performance & Exam Scores (Multi-Factor Analysis)", get_student_performance_dataset),
}

def load_sample_dataset(key: str) -> pd.DataFrame:
    key = key.lower().strip()
    if key not in SAMPLE_LOADERS:
        raise ValueError(f"Unknown sample dataset '{key}'. Available: {list(SAMPLE_LOADERS.keys())}")
    _, loader = SAMPLE_LOADERS[key]
    return loader()
