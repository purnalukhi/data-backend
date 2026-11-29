# DataInsight AI
> **"From Raw Data to Intelligent Decisions."**

A complete, production-quality **AI-powered Data Science & Analytics platform** covering the full data-science lifecycle — from raw dataset upload through EDA, statistical hypothesis testing, machine learning model training, and AI-interpreted PDF/HTML report generation.

---

## ✨ Feature Overview

| Module | Capability |
|---|---|
| **Data Insertion** | CSV, XLSX, XLS, JSON, JSONL, TSV, Parquet, TXT upload; Paste CSV text; 6 built-in sample datasets |
| **Data Overview** | Paginated/sortable/searchable table, column profiling, type distribution |
| **Data Quality** | Transparent 0-100 quality score, missingness, duplicate audits, constant-column, high-cardinality detection |
| **Data Cleaning** | Non-destructive: imputation, duplicate removal, type casting, outlier winsorization, text normalization, scaling, encoding, undo/reset, clean export |
| **EDA** | Statistical moments, univariate histograms/KDE/box, bivariate scatter/regression, multivariate & heatmaps |
| **Hypothesis Generator** | Gemini AI hypothesis generation (H₀, H₁, recommended test, assumptions) with 1-click "Test" |
| **Statistical Testing** | Welch's t, Mann-Whitney U, ANOVA, Kruskal-Wallis, Chi-Square, Pearson/Spearman, OLS F; Bonferroni & BH FDR |
| **Feature Engineering** | Safe math formula evaluator, date decomposition, encoding, rename/drop |
| **Feature Selection** | Random Forest, ANOVA F, Mutual Info, Lasso, RFE, Variance Filter |
| **ML Training** | Classification, Regression, Clustering; zero-leakage sklearn Pipeline; GridSearchCV tuning |
| **Model Evaluation** | Accuracy, Precision, Recall, F1, ROC-AUC, Confusion Matrix, MAE, RMSE, R², Silhouette |
| **Predictions** | Manual single-row + batch CSV inference with fitted pipeline |
| **AI Chat** | Gemini-powered contextual chat with active dataset memory |
| **Reports** | Downloadable HTML & PDF reports (ReportLab) |

---

## 🏗️ Architecture

```
Purna ide/
├── backend/                 # Python FastAPI
│   ├── app/
│   │   ├── main.py          # FastAPI app + CORS
│   │   ├── config.py        # Settings (pydantic-settings / dotenv)
│   │   ├── database.py      # SQLite schema (datasets, history, models, reports)
│   │   ├── api/             # Route handlers (10 routers)
│   │   │   ├── datasets.py
│   │   │   ├── overview.py
│   │   │   ├── quality.py
│   │   │   ├── cleaning.py
│   │   │   ├── eda.py
│   │   │   ├── hypothesis.py
│   │   │   ├── feature_engineering.py
│   │   │   ├── models.py
│   │   │   ├── ai.py
│   │   │   └── reports.py
│   │   ├── services/        # Business logic (9 services)
│   │   ├── ml/              # Sklearn pipelines (preprocessing, classification, regression, clustering, evaluation)
│   │   ├── utils/           # safe_eval.py, sample_datasets.py
│   │   └── schemas/         # Pydantic models
│   ├── tests/
│   │   └── test_backend.py  # 7 unit tests (all passing)
│   ├── .env                 # ← Add your GEMINI_API_KEY here
│   ├── .env.example
│   ├── requirements.txt
│   └── .gitignore
│
└── frontend/                # React 19 + Vite 8 + Tailwind CSS 3
    ├── src/
    │   ├── App.jsx           # React Router with all 24 routes
    │   ├── main.jsx
    │   ├── context/
    │   │   ├── DatasetContext.jsx   # Active dataset state (persisted to localStorage)
    │   │   └── WorkflowContext.jsx  # Stage completion status
    │   ├── components/
    │   │   ├── layout/
    │   │   │   ├── Navbar.jsx
    │   │   │   ├── Sidebar.jsx     # 24-item collapsible nav with stage indicators
    │   │   │   └── AppLayout.jsx
    │   │   └── common/
    │   │       └── EmptyDatasetState.jsx
    │   ├── pages/            # 24 fully implemented pages
    │   └── services/
    │       └── api.js        # Axios client (proxied to :8000)
    ├── vite.config.js
    ├── tailwind.config.js
    └── package.json
```

---

## 🚀 Quick Start

### Prerequisites
- **Python 3.11+**
- **Node.js v20.19+** (or v22.12+)
- A **Google Gemini API key** (optional — the app works without it using heuristic fallbacks)

---

### 1. Clone / Open the project

```
cd "Purna ide"
```

---

### 2. Backend Setup

```powershell
# From repo root
cd backend

# (Recommended) Create a virtual environment
python -m venv .venv
.venv\Scripts\activate      # Windows
# source .venv/bin/activate  # macOS / Linux

# Install dependencies
pip install -r requirements.txt

# Configure environment
copy .env.example .env
# Edit .env and set GEMINI_API_KEY=your_key_here

# Start the server
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

API docs: http://127.0.0.1:8000/docs  
Health: http://127.0.0.1:8000/api/health

---

### 3. Frontend Setup

```powershell
# From repo root
cd frontend

npm install
npm run dev
```

App URL: **http://localhost:5173**

---

### 4. Configure Gemini AI (optional)

Edit `backend/.env`:
```env
GEMINI_API_KEY=your_actual_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
FRONTEND_URL=http://localhost:5173
MAX_UPLOAD_SIZE_MB=100
```

> The key is **never exposed to the browser**. All AI calls go through `/api/ai/...` on the backend.

---

## 🧪 Running Tests

```powershell
cd backend
$env:PYTHONPATH = "."
python -m pytest tests/test_backend.py -v
```

Expected output: **7 passed**
- `test_sample_datasets`
- `test_safe_expression_evaluator`
- `test_data_quality`
- `test_cleaning_imputation_and_undo`
- `test_statistical_testing`
- `test_machine_learning_classification`
- `test_report_generation`

---

## 🔌 API Reference

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Server health + Gemini status |
| GET | `/api/datasets` | List all uploaded datasets |
| POST | `/api/datasets/upload` | Upload a file (multipart) |
| POST | `/api/datasets/paste` | Insert pasted CSV text |
| POST | `/api/datasets/sample` | Load a built-in sample dataset |
| GET | `/api/datasets/{id}` | Dataset summary metadata |
| GET | `/api/datasets/{id}/preview` | First N rows |
| GET | `/api/overview/{id}` | Full column profiling |
| GET | `/api/quality/{id}` | Quality score + flags |
| POST | `/api/cleaning/{id}/preview` | Preview a cleaning operation |
| POST | `/api/cleaning/{id}/apply` | Apply a cleaning operation |
| POST | `/api/cleaning/{id}/undo` | Undo last operation |
| POST | `/api/cleaning/{id}/reset` | Reset to original |
| GET | `/api/cleaning/{id}/history` | Transformation history |
| GET | `/api/eda/{id}/summary` | Statistical moments |
| GET | `/api/eda/{id}/univariate` | Univariate analysis (histogram, KDE) |
| POST | `/api/eda/{id}/bivariate` | Bivariate analysis |
| GET | `/api/eda/{id}/correlation` | Correlation matrix |
| GET | `/api/eda/{id}/outliers` | Outlier summary |
| POST | `/api/hypothesis/generate` | AI hypothesis generation |
| POST | `/api/hypothesis/test/{dataset_id}` | Run statistical test (fields: test_type, var_1, var_2, group_col, alpha) |
| POST | `/api/feature-engineering/{id}/create` | Create feature |
| POST | `/api/feature-engineering/{id}/select` | Feature selection |
| POST | `/api/models/train/{dataset_id}` | Train ML model (fields: task_type, target_column, feature_columns, model_names, test_size, cv_folds) |
| POST | `/api/models/predict/{dataset_id}` | Predict with trained model |
| GET | `/api/models/compare/{dataset_id}` | List & compare trained models |
| GET | `/api/models/{model_id}/details` | Get a specific model's details |
| POST | `/api/ai/interpret` | Gemini AI interpretation |
| POST | `/api/ai/chat/{dataset_id}` | AI chat message |
| POST | `/api/reports/generate/{dataset_id}` | Generate HTML or PDF report |
| GET | `/api/reports/{report_id}/download` | Download a generated report |

---

## 🛡️ Security & Design Principles

- **No data leakage in ML**: Preprocessors (imputers, scalers, encoders) are always inside `sklearn.pipeline.Pipeline` with `ColumnTransformer`, fit only on training data.
- **Safe expression evaluator**: Feature formulas use a strict `ast.NodeVisitor` whitelist — no `exec`, no `eval`, no imports.
- **Non-destructive cleaning**: The original dataset is always preserved. Cleaned datasets are copies tracked via a step-by-step undo stack.
- **API key security**: `GEMINI_API_KEY` lives only in `backend/.env`, read at startup. It is never forwarded to the React frontend or included in API responses.
- **Authentic metrics**: All statistics, p-values, and model scores are computed by Pandas / SciPy / Statsmodels / Scikit-learn from real data — no hardcoded or mocked values.

---

## 📦 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, Tailwind CSS 3, Recharts, Plotly.js, React Router 7, Axios, Lucide React |
| Backend | Python 3.11+, FastAPI, Uvicorn, Pydantic v2 |
| Data / ML | Pandas, NumPy, SciPy, Statsmodels, Scikit-learn, Imbalanced-learn |
| AI | Google Gen AI Python SDK (`google-genai`), Gemini 2.5 Flash |
| Storage | In-memory + Parquet cache, SQLite (metadata & history) |
| Reports | ReportLab (PDF), Jinja2-style HTML templates |

---

## 📄 License

MIT — see [LICENSE](./LICENSE) file.
