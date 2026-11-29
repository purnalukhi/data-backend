import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Cpu, 
  Play, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Trophy, 
  ArrowRight,
  Sliders,
  Layers
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { useWorkflow } from '../context/WorkflowContext';
import { modelsApi } from '../services/api';
import EmptyDatasetState from '../components/common/EmptyDatasetState';

export default function ModelTraining() {
  const { activeDatasetId, activeDataset } = useDataset();
  const { markStage } = useWorkflow();
  const navigate = useNavigate();

  // Training Configuration State
  const [taskType, setTaskType] = useState('classification'); // 'classification' | 'regression' | 'clustering'
  const [targetCol, setTargetCol] = useState('');
  const [featureCols, setFeatureCols] = useState([]);
  const [selectedModels, setSelectedModels] = useState(['random_forest', 'logistic_regression']);
  const [testSplit, setTestSplit] = useState(0.20);
  const [cvFolds, setCvFolds] = useState(5);
  const [randomSeed, setRandomSeed] = useState(42);
  const [scalingMethod, setScalingMethod] = useState('standard');
  const [imputeStrategy, setImputeStrategy] = useState('median');
  const [tuneHyperparams, setTuneHyperparams] = useState(false);

  // Execution State
  const [isTraining, setIsTraining] = useState(false);
  const [trainingResults, setTrainingResults] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    if (activeDataset?.columns_info?.length > 1) {
      const lastCol = activeDataset.columns_info[activeDataset.columns_info.length - 1].name;
      setTargetCol(lastCol);
      const feats = activeDataset.columns_info.slice(0, -1).map(c => c.name);
      setFeatureCols(feats);

      // Auto check task type
      const isNum = activeDataset.numerical_columns?.includes(lastCol);
      if (isNum) {
        setTaskType('regression');
        setSelectedModels(['random_forest', 'ridge', 'hist_gradient_boosting']);
      } else {
        setTaskType('classification');
        setSelectedModels(['random_forest', 'logistic_regression', 'hist_gradient_boosting']);
      }
    }
  }, [activeDataset]);

  if (!activeDatasetId || !activeDataset) {
    return <EmptyDatasetState title="No Dataset" message="Upload a dataset first to train machine learning models." />;
  }

  const handleStartTraining = async (e) => {
    e.preventDefault();
    setIsTraining(true);
    setErrorMsg(null);

    try {
      const payload = {
        task_type: taskType,
        target_column: taskType === 'clustering' ? null : targetCol,
        feature_columns: featureCols,
        model_names: selectedModels,
        test_size: Number(testSplit),
        random_state: Number(randomSeed),
        cv_folds: Number(cvFolds),
        tune_hyperparameters: tuneHyperparams,
        scaling_method: scalingMethod,
        imputation_strategy: imputeStrategy,
      };

      const res = await modelsApi.train(activeDatasetId, payload);
      setTrainingResults(res.data.results);
      markStage('model_train', 'Completed');
      markStage('model_eval', 'Completed');
    } catch (err) {
      setErrorMsg(err.message || 'Model training failed');
    } finally {
      setIsTraining(false);
    }
  };

  const classificationModelOptions = [
    { key: 'random_forest', name: 'Random Forest Classifier (Ensemble)' },
    { key: 'logistic_regression', name: 'Logistic Regression (Linear / Probabilistic)' },
    { key: 'hist_gradient_boosting', name: 'HistGradientBoosting (Fast Gradient Boosted Trees)' },
    { key: 'gradient_boosting', name: 'Gradient Boosting (Scikit-learn)' },
    { key: 'decision_tree', name: 'Decision Tree Classifier (Interpretable)' },
    { key: 'knn', name: 'K-Nearest Neighbors (Instance-Based)' },
    { key: 'svm', name: 'Support Vector Machine (SVC Kernel)' },
    { key: 'naive_bayes', name: 'Gaussian Naive Bayes (Fast Baseline)' },
    { key: 'xgboost', name: 'XGBoost Classifier (Extreme Boosting)' },
  ];

  const regressionModelOptions = [
    { key: 'random_forest', name: 'Random Forest Regressor (Non-Linear Ensemble)' },
    { key: 'hist_gradient_boosting', name: 'HistGradientBoosting Regressor' },
    { key: 'ridge', name: 'Ridge Regression (L2 Regularized)' },
    { key: 'lasso', name: 'Lasso Regression (L1 Feature Selection)' },
    { key: 'elastic_net', name: 'ElasticNet (L1 + L2 Regularized)' },
    { key: 'linear_regression', name: 'Linear Regression (OLS Baseline)' },
    { key: 'decision_tree', name: 'Decision Tree Regressor' },
    { key: 'gradient_boosting', name: 'Gradient Boosting Regressor' },
    { key: 'xgboost', name: 'XGBoost Regressor' },
  ];

  const clusteringModelOptions = [
    { key: 'kmeans', name: 'K-Means Clustering (Centroid-Based)' },
    { key: 'agglomerative', name: 'Agglomerative Hierarchical Clustering' },
    { key: 'dbscan', name: 'DBSCAN (Density-Based Noise Filter)' },
  ];

  const currentModelOptions = taskType === 'classification'
    ? classificationModelOptions
    : (taskType === 'regression' ? regressionModelOptions : clusteringModelOptions);

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Model Training & Validation</h1>
            <span className="text-xs bg-brand-50 text-brand-700 border border-brand-200 px-2.5 py-0.5 rounded-full font-semibold">
              Scikit-learn & XGBoost Pipelines
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Fit models with zero data leakage using Scikit-learn ColumnTransformer pipelines and cross-validation.
          </p>
        </div>

        {trainingResults && (
          <button
            onClick={() => navigate('/model-evaluation', { state: { results: trainingResults } })}
            className="flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-2 rounded-lg shadow-sm transition-all"
          >
            <span>View Detailed Evaluation</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main Training Configuration Form */}
      <form onSubmit={handleStartTraining} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
        {/* Task and Target Configuration */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Learning Task</label>
            <select
              value={taskType}
              onChange={(e) => {
                setTaskType(e.target.value);
                if (e.target.value === 'classification') setSelectedModels(['random_forest', 'logistic_regression']);
                else if (e.target.value === 'regression') setSelectedModels(['random_forest', 'ridge']);
                else setSelectedModels(['kmeans']);
              }}
              className="w-full text-xs font-semibold bg-slate-50 border border-slate-300 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="classification">Supervised Classification</option>
              <option value="regression">Supervised Regression</option>
              <option value="clustering">Unsupervised Clustering</option>
            </select>
          </div>

          {taskType !== 'clustering' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Target Variable (Y)</label>
              <select
                value={targetCol}
                onChange={(e) => {
                  setTargetCol(e.target.value);
                  setFeatureCols(activeDataset.columns_info?.map(c => c.name).filter(c => c !== e.target.value) || []);
                }}
                className="w-full text-xs font-semibold bg-slate-50 border border-slate-300 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-brand-500"
                required
              >
                {activeDataset.columns_info?.map((c) => (
                  <option key={c.name} value={c.name}>{c.name} ({c.dtype})</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Holdout Test Split</label>
            <select
              value={testSplit}
              onChange={(e) => setTestSplit(parseFloat(e.target.value))}
              className="w-full text-xs font-semibold bg-slate-50 border border-slate-300 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value={0.20}>80% Train / 20% Holdout Test</option>
              <option value={0.25}>75% Train / 25% Holdout Test</option>
              <option value={0.30}>70% Train / 30% Holdout Test</option>
            </select>
          </div>
        </div>

        {/* Preprocessing & Tuning Options */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Feature Scaling</label>
            <select
              value={scalingMethod}
              onChange={(e) => setScalingMethod(e.target.value)}
              className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2 focus:outline-none"
            >
              <option value="standard">StandardScaler (Zero mean, unit variance)</option>
              <option value="minmax">MinMaxScaler (Bounded [0, 1])</option>
              <option value="robust">RobustScaler (Median / IQR)</option>
              <option value="none">None (Raw Features)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Imputation Strategy</label>
            <select
              value={imputeStrategy}
              onChange={(e) => setImputeStrategy(e.target.value)}
              className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2 focus:outline-none"
            >
              <option value="median">Median (Numeric)</option>
              <option value="mean">Mean (Numeric)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Cross-Validation Folds</label>
            <select
              value={cvFolds}
              onChange={(e) => setCvFolds(Number(e.target.value))}
              className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2 focus:outline-none"
            >
              <option value={3}>3-Fold CV</option>
              <option value={5}>5-Fold CV (Recommended)</option>
              <option value={10}>10-Fold CV</option>
            </select>
          </div>

          <div className="flex items-center space-x-2 pt-5">
            <input
              type="checkbox"
              id="tune-toggle"
              checked={tuneHyperparams}
              onChange={(e) => setTuneHyperparams(e.target.checked)}
              className="rounded text-brand-600 focus:ring-brand-500 w-4 h-4"
            />
            <label htmlFor="tune-toggle" className="text-xs font-bold text-slate-700 cursor-pointer">
              GridSearchCV Tuning
            </label>
          </div>
        </div>

        {/* Algorithm Checklist */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-700">
            Algorithms to Train & Benchmark ({selectedModels.length} selected)
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
            {currentModelOptions.map((opt) => (
              <label
                key={opt.key}
                className={`flex items-center space-x-2.5 p-3 rounded-xl border text-xs cursor-pointer transition-colors ${
                  selectedModels.includes(opt.key)
                    ? 'bg-brand-50 border-brand-300 text-brand-900 font-semibold'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <input
                  type="checkbox"
                  checked={selectedModels.includes(opt.key)}
                  onChange={() => {
                    if (selectedModels.includes(opt.key)) {
                      setSelectedModels(selectedModels.filter(k => k !== opt.key));
                    } else {
                      setSelectedModels([...selectedModels, opt.key]);
                    }
                  }}
                  className="rounded text-brand-600 focus:ring-brand-500 w-4 h-4"
                />
                <span className="truncate">{opt.name}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Feature selection checklist */}
        <div className="space-y-1.5">
          <div className="flex justify-between items-center text-xs">
            <label className="font-bold text-slate-700">Input Features ({featureCols.length} selected)</label>
            <div className="space-x-2">
              <button
                type="button"
                onClick={() => setFeatureCols(activeDataset.columns_info?.map(c => c.name).filter(c => c !== targetCol) || [])}
                className="text-[11px] text-brand-600 font-semibold hover:underline"
              >
                Select All
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5 p-3 border border-slate-200 rounded-xl bg-slate-50 max-h-36 overflow-y-auto">
            {activeDataset.columns_info?.filter(c => c.name !== targetCol).map((c) => (
              <button
                type="button"
                key={c.name}
                onClick={() => {
                  if (featureCols.includes(c.name)) setFeatureCols(featureCols.filter(f => f !== c.name));
                  else setFeatureCols([...featureCols, c.name]);
                }}
                className={`text-xs px-2.5 py-1 rounded-md font-medium border transition-colors ${
                  featureCols.includes(c.name)
                    ? 'bg-brand-600 text-white border-brand-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-100">
          <button
            type="submit"
            disabled={isTraining || selectedModels.length === 0 || featureCols.length === 0}
            className="flex items-center space-x-2 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-sm transition-all disabled:opacity-50"
          >
            {isTraining ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-current" />}
            <span>{isTraining ? 'Fitting Pipelines & Evaluating...' : 'Train Selected Models'}</span>
          </button>
        </div>
      </form>

      {/* Live Training Results Summary */}
      {trainingResults && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-slate-900 text-sm">Model Benchmark Summary</h3>
            <button
              onClick={() => navigate('/model-comparison')}
              className="text-xs font-semibold text-brand-600 hover:text-brand-800"
            >
              Open Full Leaderboard &rarr;
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {trainingResults.map((m) => {
              const mets = m.metrics || {};
              return (
                <div key={m.model_id} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <div className="flex justify-between items-start">
                    <h4 className="font-bold text-slate-900 text-xs truncate max-w-[180px]">{m.model_name}</h4>
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-bold">
                      {m.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                    {mets.accuracy !== undefined && (
                      <div>
                        <span className="text-[10px] text-slate-400 block uppercase">Accuracy</span>
                        <strong className="text-base text-brand-700 font-black">{(mets.accuracy * 100).toFixed(1)}%</strong>
                      </div>
                    )}
                    {mets.f1_weighted !== undefined && (
                      <div>
                        <span className="text-[10px] text-slate-400 block uppercase">F1-Score</span>
                        <strong className="text-base text-slate-800 font-bold">{mets.f1_weighted}</strong>
                      </div>
                    )}
                    {mets.r_squared !== undefined && (
                      <div>
                        <span className="text-[10px] text-slate-400 block uppercase">R-Squared</span>
                        <strong className="text-base text-brand-700 font-black">{mets.r_squared}</strong>
                      </div>
                    )}
                    {mets.rmse !== undefined && (
                      <div>
                        <span className="text-[10px] text-slate-400 block uppercase">RMSE</span>
                        <strong className="text-base text-slate-800 font-bold">{mets.rmse}</strong>
                      </div>
                    )}
                    {mets.silhouette_score !== undefined && (
                      <div>
                        <span className="text-[10px] text-slate-400 block uppercase">Silhouette</span>
                        <strong className="text-base text-brand-700 font-black">{mets.silhouette_score}</strong>
                      </div>
                    )}
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase">Train Time</span>
                      <strong className="text-xs text-slate-600">{m.training_time_seconds}s</strong>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
