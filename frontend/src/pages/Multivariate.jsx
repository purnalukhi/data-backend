import React, { useState, useEffect } from 'react';
import { useDataset } from '../context/DatasetContext';
import { edaApi } from '../services/api';
import EmptyDatasetState from '../components/common/EmptyDatasetState';
import { Layers, Activity, GitCommit } from 'lucide-react';

export default function Multivariate() {
  const { activeDatasetId, activeDataset } = useDataset();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeDatasetId) return;
    setLoading(true);
    edaApi.multivariate(activeDatasetId)
      .then((res) => setData(res.data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [activeDatasetId]);

  if (!activeDatasetId || !activeDataset) {
    return <EmptyDatasetState title="No Dataset" message="Upload a dataset first for multivariate analysis." />;
  }

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-500">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        Analyzing multivariate interactions and covariance structures...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Multivariate Analysis</h1>
        <p className="text-xs text-slate-500 mt-1">
          Explore high-dimensional interactions across Pearson linear associations and Spearman non-linear monotonic associations.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Pearson Pairs */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center space-x-2">
            <Activity className="w-4 h-4 text-indigo-600" />
            <h3 className="font-bold text-slate-900 text-sm">Top Linear (Pearson) Correlated Features</h3>
          </div>
          <div className="space-y-2">
            {data?.pearson?.significant_pairs?.slice(0, 6).map((pair, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl text-xs border border-slate-100">
                <span className="font-bold text-slate-800">{pair.col1} &bull; {pair.col2}</span>
                <span className="font-mono font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                  r = {pair.correlation}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Top Spearman Rank Pairs */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center space-x-2">
            <GitCommit className="w-4 h-4 text-purple-600" />
            <h3 className="font-bold text-slate-900 text-sm">Top Rank (Spearman) Monotonic Relationships</h3>
          </div>
          <div className="space-y-2">
            {data?.spearman?.significant_pairs?.slice(0, 6).map((pair, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl text-xs border border-slate-100">
                <span className="font-bold text-slate-800">{pair.col1} &bull; {pair.col2}</span>
                <span className="font-mono font-black text-purple-600 bg-purple-50 px-2 py-0.5 rounded border border-purple-100">
                  ρ = {pair.correlation}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
