import React, { useState, useEffect } from 'react';
import { useDataset } from '../context/DatasetContext';
import { edaApi } from '../services/api';
import EmptyDatasetState from '../components/common/EmptyDatasetState';
import { Activity, Sliders, Info, AlertTriangle } from 'lucide-react';

export default function Correlation() {
  const { activeDatasetId, activeDataset } = useDataset();
  const [method, setMethod] = useState('pearson'); // 'pearson' | 'spearman'
  const [threshold, setThreshold] = useState(0.0);
  const [corrData, setCorrData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!activeDatasetId) return;
    setLoading(true);
    edaApi.correlation(activeDatasetId, method, threshold)
      .then((res) => setCorrData(res.data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [activeDatasetId, method, threshold]);

  if (!activeDatasetId || !activeDataset) {
    return <EmptyDatasetState title="No Dataset" message="Upload a dataset first for correlation analysis." />;
  }

  // Get cell color based on correlation coefficient
  const getCellColor = (val) => {
    if (val === null || val === undefined) return '#f8fafc';
    if (val === 1) return '#e0e7ff';
    if (val > 0) {
      // Blue/Indigo scale
      const opacity = Math.min(1, Math.max(0.1, Math.abs(val)));
      return `rgba(79, 70, 229, ${opacity * 0.75})`;
    } else {
      // Rose/Red scale
      const opacity = Math.min(1, Math.max(0.1, Math.abs(val)));
      return `rgba(225, 29, 72, ${opacity * 0.75})`;
    }
  };

  const getTextColor = (val) => {
    if (val === null || val === undefined) return '#94a3b8';
    return Math.abs(val) > 0.5 ? '#ffffff' : '#0f172a';
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls Bar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Correlation Analysis</h1>
          <p className="text-xs text-slate-500 mt-1">
            Compute linear (Pearson) or monotonic (Spearman) relationships between continuous attributes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase">Method</label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className="text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="pearson">Pearson (Linear)</option>
              <option value="spearman">Spearman Rank (Monotonic)</option>
            </select>
          </div>

          <div>
            <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase">
              <span>Threshold Filter</span>
              <span>&ge; {threshold}</span>
            </div>
            <input
              type="range"
              min="0.0"
              max="0.9"
              step="0.05"
              value={threshold}
              onChange={(e) => setThreshold(parseFloat(e.target.value))}
              className="w-28 accent-brand-600"
            />
          </div>
        </div>
      </div>

      {/* Causation Warning Banner */}
      <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs flex items-center space-x-2.5">
        <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
        <span>
          <strong>Critical Statistical Reminder:</strong> Correlation indicates empirical association between variables; it does <em>not</em> establish causation or directionality of influence.
        </span>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-500">
          <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Computing correlation matrices...
        </div>
      ) : !corrData || corrData.columns?.length === 0 ? (
        <div className="p-8 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
          Need at least 2 numerical columns to construct a correlation matrix.
        </div>
      ) : (
        <div className="space-y-6">
          {/* Interactive Heatmap Table */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">
                Pairwise Correlation Matrix ({method.toUpperCase()})
              </h3>
              <div className="flex items-center space-x-3 text-[11px] text-slate-500">
                <span className="flex items-center space-x-1">
                  <span className="w-3 h-3 rounded bg-indigo-600 inline-block" />
                  <span>Positive (+)</span>
                </span>
                <span className="flex items-center space-x-1">
                  <span className="w-3 h-3 rounded bg-rose-600 inline-block" />
                  <span>Negative (-)</span>
                </span>
              </div>
            </div>

            <div className="overflow-x-auto max-w-full">
              <table className="border-collapse text-xs">
                <thead>
                  <tr>
                    <th className="p-2 border border-slate-200 bg-slate-50 text-slate-400"></th>
                    {corrData.columns.map((c) => (
                      <th key={c} className="p-2 border border-slate-200 bg-slate-100 font-bold text-slate-700 whitespace-nowrap max-w-[120px] truncate text-center">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {corrData.columns.map((rowCol, rIdx) => (
                    <tr key={rowCol}>
                      <td className="p-2 border border-slate-200 bg-slate-100 font-bold text-slate-700 whitespace-nowrap max-w-[120px] truncate">
                        {rowCol}
                      </td>
                      {corrData.matrix[rIdx]?.map((val, cIdx) => (
                        <td
                          key={cIdx}
                          style={{
                            backgroundColor: getCellColor(val),
                            color: getTextColor(val)
                          }}
                          className="p-3 border border-slate-200 text-center font-mono font-bold text-[11px] min-w-[70px] select-all transition-colors"
                          title={`${rowCol} vs ${corrData.columns[cIdx]}: ${val}`}
                        >
                          {val !== null ? val : '-'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Significant Pairs Leaderboard */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 text-sm">Significant Correlation Pairs (|r| &ge; {threshold})</h3>
            {corrData.significant_pairs?.length === 0 ? (
              <p className="text-xs text-slate-500 italic">No column pairs exceed the current threshold.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {corrData.significant_pairs.map((pair, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-slate-800 truncate">{pair.col1} &bull; {pair.col2}</span>
                      <span className={`font-mono font-black ${pair.correlation > 0 ? 'text-indigo-600' : 'text-rose-600'}`}>
                        {pair.correlation}
                      </span>
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span>Direction: <strong>{pair.correlation > 0 ? 'Positive' : 'Negative'}</strong></span>
                      <span>Strength: <strong>{pair.strength}</strong></span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
