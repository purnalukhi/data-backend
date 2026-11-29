import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Layers, 
  Cpu, 
  Sparkles, 
  CheckCircle2, 
  ArrowRight, 
  HelpCircle,
  AlertCircle
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { useWorkflow } from '../context/WorkflowContext';
import { modelsApi } from '../services/api';
import EmptyDatasetState from '../components/common/EmptyDatasetState';

export default function ModelSelection() {
  const { activeDatasetId, activeDataset } = useDataset();
  const { markStage } = useWorkflow();
  const navigate = useNavigate();

  const [targetCol, setTargetCol] = useState('');
  const [taskInfo, setTaskInfo] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (activeDataset?.columns_info?.length > 1 && !targetCol) {
      // Pick last column as candidate target
      const lastCol = activeDataset.columns_info[activeDataset.columns_info.length - 1].name;
      setTargetCol(lastCol);
    }
  }, [activeDataset]);

  const handleDetect = async (col) => {
    if (!activeDatasetId) return;
    setLoading(true);
    try {
      const res = await modelsApi.recommend(activeDatasetId, col || null);
      setTaskInfo(res.data.task_info);
      setRecommendations(res.data.recommendations || []);
      markStage('model_sel', 'Completed');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeDatasetId && targetCol) {
      handleDetect(targetCol);
    }
  }, [activeDatasetId, targetCol]);

  if (!activeDatasetId || !activeDataset) {
    return <EmptyDatasetState title="No Dataset" message="Upload a dataset first to review model selection." />;
  }

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Machine Learning Model Selection</h1>
            <span className="text-xs bg-brand-50 text-brand-700 border border-brand-200 px-2.5 py-0.5 rounded-full font-semibold">
              {activeDataset.name}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Automatic problem formulation detection and candidate model recommendations based on dataset characteristics.
          </p>
        </div>

        <button
          onClick={() => navigate('/model-training')}
          className="flex items-center space-x-2 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-4 py-2 rounded-lg shadow-sm transition-all"
        >
          <span>Proceed to Model Training</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Target Column Selection & Task Detection Card */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="w-full md:w-80">
            <label className="block text-xs font-bold text-slate-700 mb-1">Target Variable (Prediction Objective)</label>
            <select
              value={targetCol}
              onChange={(e) => setTargetCol(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg p-2.5 font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">-- None (Unsupervised Clustering) --</option>
              {activeDataset.columns_info?.map((c) => (
                <option key={c.name} value={c.name}>{c.name} ({c.dtype})</option>
              ))}
            </select>
          </div>

          {taskInfo && (
            <div className="flex items-center space-x-3 p-3.5 bg-brand-50/70 border border-brand-200 rounded-xl">
              <div className="w-8 h-8 rounded-lg bg-brand-600 text-white flex items-center justify-center font-bold text-xs">
                AI
              </div>
              <div>
                <div className="text-xs font-bold text-brand-900 uppercase tracking-wider">
                  Auto-Detected Task: <span className="text-indigo-600 font-extrabold">{taskInfo.detected_task.toUpperCase()}</span>
                </div>
                <div className="text-[11px] text-slate-600 mt-0.5">{taskInfo.reason}</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Model Recommendations Grid */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
          Algorithm Suite & Suitability Index
        </h3>

        {loading ? (
          <div className="p-12 text-center text-slate-500">Evaluating candidate model architectures...</div>
        ) : recommendations.length === 0 ? (
          <div className="p-8 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
            Select a target column above to view algorithm recommendations.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {recommendations.map((rec) => (
              <div
                key={rec.algorithm_key}
                className={`bg-white p-6 rounded-2xl border transition-all flex flex-col justify-between shadow-sm ${
                  rec.recommended ? 'border-brand-300 ring-2 ring-brand-500/10' : 'border-slate-200'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                      rec.recommended ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                    }`}>
                      {rec.recommended ? 'Recommended' : 'Alternative'}
                    </span>
                    <span className="text-xs font-bold text-slate-400">
                      Score: {(rec.suitability_score * 100).toFixed(0)}%
                    </span>
                  </div>

                  <h4 className="font-bold text-slate-900 text-base">{rec.model_name}</h4>

                  {/* Pros */}
                  <div className="space-y-1 text-xs">
                    <span className="text-[10px] font-bold text-emerald-700 uppercase">Advantages:</span>
                    <ul className="list-disc list-inside text-slate-600 text-[11px] space-y-0.5">
                      {rec.pros.map((p, pi) => (
                        <li key={pi}>{p}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Cons */}
                  <div className="space-y-1 text-xs pt-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Considerations:</span>
                    <ul className="list-disc list-inside text-slate-500 text-[11px] space-y-0.5">
                      {rec.cons.map((c, ci) => (
                        <li key={ci}>{c}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 mt-4">
                  <button
                    onClick={() => navigate('/model-training')}
                    className="w-full flex items-center justify-center space-x-1.5 bg-slate-100 hover:bg-brand-600 hover:text-white text-slate-700 font-semibold text-xs py-2 rounded-lg transition-colors"
                  >
                    <span>Configure in Training</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
