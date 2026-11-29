import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trophy, ArrowRight, PlayCircle, BarChart2 } from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { modelsApi } from '../services/api';
import EmptyDatasetState from '../components/common/EmptyDatasetState';

export default function ModelComparison() {
  const { activeDatasetId, activeDataset } = useDataset();
  const navigate = useNavigate();
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeDatasetId) return;
    setLoading(true);
    modelsApi.compare(activeDatasetId)
      .then((res) => setModels(res.data.models || []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [activeDatasetId]);

  if (!activeDatasetId || !activeDataset) {
    return <EmptyDatasetState title="No Models" message="Upload a dataset and train models to view comparative benchmarks." />;
  }

  // Find best model based on accuracy or R2
  let bestModelId = null;
  if (models.length > 0) {
    let topScore = -9999;
    models.forEach((m) => {
      const s = m.metrics?.accuracy ?? m.metrics?.r_squared ?? -9999;
      if (s > topScore) {
        topScore = s;
        bestModelId = m.id;
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Model Comparison Leaderboard</h1>
          <p className="text-xs text-slate-500 mt-1">
            Empirical benchmark leaderboard comparing model accuracy, error metrics, and training runtimes.
          </p>
        </div>

        <button
          onClick={() => navigate('/predictions')}
          className="flex items-center space-x-2 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-4 py-2 rounded-lg shadow-sm transition-all"
        >
          <PlayCircle className="w-4 h-4" />
          <span>Make Predictions</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <h3 className="font-bold text-slate-900 text-sm">Trained Candidate Models ({models.length})</h3>

        {loading ? (
          <div className="p-12 text-center text-slate-500">Loading leaderboard...</div>
        ) : models.length === 0 ? (
          <div className="p-8 text-center text-slate-400 bg-slate-50 rounded-xl text-xs">
            No models trained yet. Visit <button onClick={() => navigate('/model-training')} className="text-brand-600 font-bold underline">Model Training</button> to train candidate models.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <th className="p-3">Rank / Model</th>
                  <th className="p-3">Task Type</th>
                  <th className="p-3">Primary Metric</th>
                  <th className="p-3">F1 / RMSE</th>
                  <th className="p-3">Predictor Count</th>
                  <th className="p-3">Trained Date</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {models.map((m) => {
                  const mets = m.metrics || {};
                  const isBest = m.id === bestModelId;
                  const primaryMetric = mets.accuracy !== undefined
                    ? `Accuracy: ${(mets.accuracy * 100).toFixed(1)}%`
                    : (mets.r_squared !== undefined ? `R²: ${mets.r_squared}` : (mets.silhouette_score !== undefined ? `Sil: ${mets.silhouette_score}` : 'Evaluated'));

                  const secondaryMetric = mets.f1_weighted !== undefined
                    ? `F1: ${mets.f1_weighted}`
                    : (mets.rmse !== undefined ? `RMSE: ${mets.rmse}` : '-');

                  return (
                    <tr key={m.id} className={`hover:bg-slate-50 ${isBest ? 'bg-amber-50/30' : ''}`}>
                      <td className="p-3">
                        <div className="flex items-center space-x-2">
                          {isBest && <Trophy className="w-4 h-4 text-amber-500 flex-shrink-0" title="Top Performer" />}
                          <span className="font-bold text-slate-900">{m.model_name}</span>
                          {isBest && (
                            <span className="bg-amber-100 text-amber-800 text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase">
                              Best
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3 font-mono text-[10px] text-slate-600">{m.task_type}</td>
                      <td className="p-3 font-extrabold text-indigo-700">{primaryMetric}</td>
                      <td className="p-3 font-semibold text-slate-700">{secondaryMetric}</td>
                      <td className="p-3 text-slate-600">{m.feature_columns?.length || 0} features</td>
                      <td className="p-3 text-slate-400 font-mono text-[10px]">
                        {new Date(m.created_at).toLocaleDateString()}
                      </td>
                      <td className="p-3 text-right">
                        <button
                          onClick={() => navigate('/predictions', { state: { preselectedModelId: m.id } })}
                          className="bg-slate-100 hover:bg-brand-600 hover:text-white text-slate-700 text-[11px] font-bold px-3 py-1.5 rounded-lg transition-colors"
                        >
                          Predict &rarr;
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
