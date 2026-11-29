import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { 
  Target, 
  Trophy, 
  ArrowRight, 
  CheckCircle2, 
  HelpCircle,
  BarChart2,
  Activity
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { modelsApi } from '../services/api';
import EmptyDatasetState from '../components/common/EmptyDatasetState';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  ScatterChart, 
  Scatter,
  BarChart,
  Bar
} from 'recharts';

export default function ModelEvaluation() {
  const { activeDatasetId, activeDataset } = useDataset();
  const location = useLocation();
  const navigate = useNavigate();

  const [modelsList, setModelsList] = useState([]);
  const [selectedModelIdx, setSelectedModelIdx] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (location.state?.results) {
      setModelsList(location.state.results);
    } else if (activeDatasetId) {
      setLoading(true);
      modelsApi.compare(activeDatasetId)
        .then((res) => setModelsList(res.data.models || []))
        .catch((err) => console.error(err))
        .finally(() => setLoading(false));
    }
  }, [activeDatasetId, location.state]);

  if (!activeDatasetId || !activeDataset) {
    return <EmptyDatasetState title="No Models" message="Upload a dataset and train models first." />;
  }

  if (loading) {
    return <div className="p-12 text-center text-slate-500">Loading model evaluation artifacts...</div>;
  }

  if (modelsList.length === 0) {
    return (
      <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm text-center max-w-xl mx-auto space-y-4">
        <Target className="w-10 h-10 text-brand-600 mx-auto" />
        <h3 className="text-lg font-bold text-slate-800">No Models Trained Yet</h3>
        <p className="text-xs text-slate-500">
          Train models in the Model Training workspace to visualize confusion matrices, ROC curves, and residual plots.
        </p>
        <button
          onClick={() => navigate('/model-training')}
          className="bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-sm transition-all"
        >
          Train Models Now
        </button>
      </div>
    );
  }

  const currentModel = modelsList[selectedModelIdx] || modelsList[0];
  const mets = currentModel.metrics || {};
  const isClassification = currentModel.task_type === 'classification';
  const isRegression = currentModel.task_type === 'regression';

  return (
    <div className="space-y-6">
      {/* Header & Model Selector */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Model Evaluation Diagnostics</h1>
          <p className="text-xs text-slate-500 mt-1">
            Detailed performance analysis on holdout validation split (Zero Data Leakage).
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <label className="text-xs font-bold text-slate-700">Select Model:</label>
          <select
            value={selectedModelIdx}
            onChange={(e) => setSelectedModelIdx(Number(e.target.value))}
            className="text-xs font-bold bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:ring-2 focus:ring-brand-500"
          >
            {modelsList.map((m, idx) => (
              <option key={m.model_id || idx} value={idx}>
                {m.model_name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Primary Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {isClassification ? (
          <>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-[10px] text-slate-400 font-bold uppercase">Accuracy</span>
              <div className="text-2xl font-black text-brand-600 mt-1">
                {mets.accuracy !== undefined ? `${(mets.accuracy * 100).toFixed(1)}%` : 'N/A'}
              </div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-[10px] text-slate-400 font-bold uppercase">Precision (Weighted)</span>
              <div className="text-2xl font-black text-slate-900 mt-1">{mets.precision_weighted ?? 'N/A'}</div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-[10px] text-slate-400 font-bold uppercase">Recall (Weighted)</span>
              <div className="text-2xl font-black text-slate-900 mt-1">{mets.recall_weighted ?? 'N/A'}</div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-[10px] text-slate-400 font-bold uppercase">F1-Score</span>
              <div className="text-2xl font-black text-purple-600 mt-1">{mets.f1_weighted ?? 'N/A'}</div>
            </div>
          </>
        ) : isRegression ? (
          <>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-[10px] text-slate-400 font-bold uppercase">R-Squared (R²)</span>
              <div className="text-2xl font-black text-brand-600 mt-1">{mets.r_squared ?? 'N/A'}</div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-[10px] text-slate-400 font-bold uppercase">RMSE</span>
              <div className="text-2xl font-black text-slate-900 mt-1">{mets.rmse ?? 'N/A'}</div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-[10px] text-slate-400 font-bold uppercase">MAE</span>
              <div className="text-2xl font-black text-slate-900 mt-1">{mets.mae ?? 'N/A'}</div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-[10px] text-slate-400 font-bold uppercase">MSE</span>
              <div className="text-2xl font-black text-slate-800 mt-1">{mets.mse ?? 'N/A'}</div>
            </div>
          </>
        ) : (
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm col-span-2">
            <span className="text-[10px] text-slate-400 font-bold uppercase">Silhouette Coefficient</span>
            <div className="text-2xl font-black text-brand-600 mt-1">{mets.silhouette_score ?? 'N/A'}</div>
          </div>
        )}
      </div>

      {/* Classification Charts Layout */}
      {isClassification && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Confusion Matrix Heatmap */}
          {currentModel.confusion_matrix && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="font-bold text-slate-900 text-sm">Confusion Matrix Heatmap</h3>
              <div className="overflow-x-auto">
                <table className="border-collapse text-xs mx-auto">
                  <thead>
                    <tr>
                      <th className="p-2 border border-slate-200 bg-slate-50 text-[10px] font-bold text-slate-400 uppercase">
                        Actual \ Pred
                      </th>
                      {currentModel.class_labels?.map((l) => (
                        <th key={l} className="p-2 border border-slate-200 bg-slate-100 font-bold text-center">
                          {l}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {currentModel.confusion_matrix.map((row, rIdx) => (
                      <tr key={rIdx}>
                        <td className="p-2 border border-slate-200 bg-slate-100 font-bold">
                          {currentModel.class_labels ? currentModel.class_labels[rIdx] : `Class ${rIdx}`}
                        </td>
                        {row.map((count, cIdx) => (
                          <td
                            key={cIdx}
                            className={`p-3 border border-slate-200 text-center font-mono font-bold text-xs ${
                              rIdx === cIdx ? 'bg-indigo-100/70 text-indigo-900 font-black' : 'bg-slate-50 text-slate-600'
                            }`}
                          >
                            {count}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ROC Curve */}
          {currentModel.roc_curve && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-slate-900 text-sm">Receiver Operating Characteristic (ROC)</h3>
                <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                  AUC = {mets.roc_auc}
                </span>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={currentModel.roc_curve} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="fpr" tick={{ fontSize: 10 }} label={{ value: 'False Positive Rate', position: 'insideBottom', offset: -10, fontSize: 10 }} />
                    <YAxis dataKey="tpr" tick={{ fontSize: 10 }} label={{ value: 'True Positive Rate', angle: -90, position: 'insideLeft', fontSize: 10 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="tpr" stroke="#4f46e5" strokeWidth={2.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Regression Charts Layout */}
      {isRegression && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Actual vs Predicted Scatter */}
          {currentModel.actual_vs_pred && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="font-bold text-slate-900 text-sm">Actual vs Predicted Observations</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" dataKey="actual" name="Actual" tick={{ fontSize: 10 }} />
                    <YAxis type="number" dataKey="predicted" name="Predicted" tick={{ fontSize: 10 }} />
                    <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                    <Scatter data={currentModel.actual_vs_pred} fill="#4f46e5" fillOpacity={0.6} />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Residual Distribution */}
          {currentModel.residuals && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="font-bold text-slate-900 text-sm">Residual Plot (Error vs Predicted)</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" dataKey="predicted" name="Predicted" tick={{ fontSize: 10 }} />
                    <YAxis type="number" dataKey="residual" name="Residual" tick={{ fontSize: 10 }} />
                    <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                    <Scatter data={currentModel.residuals} fill="#ef4444" fillOpacity={0.6} />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Feature Importances if available */}
      {currentModel.feature_importances?.length > 0 && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="font-bold text-slate-900 text-sm">Tree Feature Importances (MDI)</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={currentModel.feature_importances} layout="vertical" margin={{ top: 5, right: 30, left: 60, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" />
                <YAxis type="category" dataKey="feature" tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="importance" fill="#6366f1" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
