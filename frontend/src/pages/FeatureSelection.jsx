import React, { useState, useEffect } from 'react';
import { 
  Filter, 
  Play, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Loader2, 
  Sparkles,
  BarChart2
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { useWorkflow } from '../context/WorkflowContext';
import { featuresApi } from '../services/api';
import EmptyDatasetState from '../components/common/EmptyDatasetState';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell 
} from 'recharts';

export default function FeatureSelection() {
  const { activeDatasetId, activeDataset } = useDataset();
  const { markStage } = useWorkflow();

  const [targetCol, setTargetCol] = useState('');
  const [featureCols, setFeatureCols] = useState([]);
  const [method, setMethod] = useState('random_forest');
  const [kCount, setKCount] = useState('');
  
  const [selectionResult, setSelectionResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    if (activeDataset?.columns_info?.length > 1) {
      // Pick last column as candidate target by default
      const lastCol = activeDataset.columns_info[activeDataset.columns_info.length - 1].name;
      setTargetCol(lastCol);
      const feats = activeDataset.columns_info.slice(0, -1).map(c => c.name);
      setFeatureCols(feats);
      setKCount(Math.max(1, Math.round(feats.length * 0.7)));
    }
  }, [activeDataset]);

  if (!activeDatasetId || !activeDataset) {
    return <EmptyDatasetState title="No Dataset" message="Upload a dataset first to evaluate feature selection." />;
  }

  const handleRunSelection = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await featuresApi.select(activeDatasetId, {
        target_column: targetCol,
        feature_columns: featureCols,
        method: method,
        k: kCount ? Number(kCount) : null,
      });
      setSelectionResult(res.data);
      markStage('feature_sel', 'Completed');
    } catch (err) {
      setErrorMsg(err.message || 'Feature selection failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Feature Selection</h1>
            <span className="text-xs bg-brand-50 text-brand-700 border border-brand-200 px-2.5 py-0.5 rounded-full font-semibold">
              Filter, Wrapper & Embedded Methods
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Identify the most predictive feature subset using Random Forest MDI, Mutual Information, ANOVA F-test, Lasso, or RFE.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Configuration Form */}
      <form onSubmit={handleRunSelection} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Target Variable (Y)</label>
            <select
              value={targetCol}
              onChange={(e) => {
                setTargetCol(e.target.value);
                setFeatureCols(activeDataset.columns_info?.map(c => c.name).filter(c => c !== e.target.value) || []);
              }}
              className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-brand-500 focus:outline-none font-semibold"
              required
            >
              {activeDataset.columns_info?.map((c) => (
                <option key={c.name} value={c.name}>{c.name} ({c.dtype})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Selection Method</label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-brand-500 focus:outline-none font-semibold"
            >
              <option value="random_forest">Random Forest Feature Importance (Embedded - Recommended)</option>
              <option value="mutual_info">Mutual Information (Non-Linear Filter)</option>
              <option value="anova_f">ANOVA F-test (Linear Filter)</option>
              <option value="lasso">Lasso L1 Regularization (Sparse Selection)</option>
              <option value="rfe">Recursive Feature Elimination (RFE Wrapper)</option>
              <option value="variance">Variance Threshold (Univariate Filter)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Number of Features to Select (k)</label>
            <input
              type="number"
              min="1"
              max={featureCols.length}
              value={kCount}
              onChange={(e) => setKCount(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-brand-500 focus:outline-none"
              placeholder={`Max: ${featureCols.length}`}
            />
          </div>
        </div>

        {/* Feature Checkbox Grid */}
        <div className="space-y-1.5">
          <div className="flex justify-between items-center text-xs">
            <label className="font-bold text-slate-700">Candidate Input Features ({featureCols.length} selected)</label>
            <div className="space-x-2">
              <button
                type="button"
                onClick={() => setFeatureCols(activeDataset.columns_info?.map(c => c.name).filter(c => c !== targetCol) || [])}
                className="text-[11px] text-brand-600 hover:underline font-semibold"
              >
                Select All
              </button>
              <span>&bull;</span>
              <button
                type="button"
                onClick={() => setFeatureCols([])}
                className="text-[11px] text-slate-500 hover:underline"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 p-3 border border-slate-200 rounded-xl bg-slate-50 max-h-40 overflow-y-auto">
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
            disabled={loading || featureCols.length === 0}
            className="flex items-center space-x-2 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-sm transition-all disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-current" />}
            <span>Execute Feature Selection</span>
          </button>
        </div>
      </form>

      {/* Results Panel */}
      {selectionResult && (
        <div className="bg-white p-6 md:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <span className="text-[10px] font-bold text-brand-600 uppercase tracking-wider">
                {selectionResult.method.toUpperCase()} &bull; {selectionResult.task_type.toUpperCase()}
              </span>
              <h2 className="text-xl font-black text-slate-900 mt-0.5">
                Feature Importance Rankings for Target: {selectionResult.target_column}
              </h2>
            </div>
            <div className="text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1 rounded-xl font-bold">
              {selectionResult.k_selected} of {selectionResult.total_features} Features Retained
            </div>
          </div>

          {/* Feature Importance Bar Chart */}
          <div className="space-y-2">
            <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider">
              {selectionResult.metric_label} Distribution
            </h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={selectionResult.rankings} layout="vertical" margin={{ top: 5, right: 30, left: 60, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" />
                  <YAxis type="category" dataKey="feature" tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val) => [val, selectionResult.metric_label]} />
                  <Bar dataKey="score" radius={[0, 4, 4, 0]}>
                    {selectionResult.rankings?.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.selected ? '#4f46e5' : '#cbd5e1'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Selected vs Removed Badges */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="p-4 bg-emerald-50/50 border border-emerald-200 rounded-xl space-y-2">
              <div className="flex items-center space-x-1.5 text-xs font-bold text-emerald-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Selected High-Impact Predictors ({selectionResult.selected_features.length})</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {selectionResult.selected_features.map((f) => (
                  <span key={f} className="bg-white border border-emerald-300 text-emerald-900 text-xs px-2.5 py-1 rounded-lg font-semibold font-mono">
                    {f}
                  </span>
                ))}
              </div>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-600">
                <XCircle className="w-4 h-4 text-slate-400" />
                <span>Filtered / Redundant Predictors ({selectionResult.removed_features.length})</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {selectionResult.removed_features.map((f) => (
                  <span key={f} className="bg-white border border-slate-200 text-slate-500 text-xs px-2.5 py-1 rounded-lg font-mono">
                    {f}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
