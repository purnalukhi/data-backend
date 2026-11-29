import React, { useState, useEffect } from 'react';
import { useDataset } from '../context/DatasetContext';
import { edaApi } from '../services/api';
import EmptyDatasetState from '../components/common/EmptyDatasetState';
import { FileSpreadsheet, Download } from 'lucide-react';

export default function StatisticalSummary() {
  const { activeDatasetId, activeDataset } = useDataset();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeDatasetId) return;
    setLoading(true);
    edaApi.statistics(activeDatasetId)
      .then((res) => setStats(res.data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [activeDatasetId]);

  if (!activeDatasetId || !activeDataset) {
    return <EmptyDatasetState title="No Dataset" message="Upload a dataset first to view statistical moments." />;
  }

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-500">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="font-medium text-slate-700">Calculating statistical moments...</p>
        <p className="text-xs text-slate-400 mt-2">
          If this is the first request, the server may take up to 60 seconds to wake up (Render free tier).
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Statistical Summary</h1>
        <p className="text-xs text-slate-500 mt-1">
          Complete statistical moments (Count, Mean, Std, Variance, Q1, Q3, IQR, Skewness, Kurtosis, Percentiles) computed via SciPy.
        </p>
      </div>

      {/* Numerical Attributes Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <h3 className="font-bold text-slate-900 text-sm">Numerical Variables (Central Tendency & Dispersion)</h3>
        {stats?.numerical?.length === 0 ? (
          <p className="text-xs text-slate-500 italic">No continuous numeric columns available.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <th className="p-3">Attribute</th>
                  <th className="p-3">Count</th>
                  <th className="p-3">Mean</th>
                  <th className="p-3">Std Dev</th>
                  <th className="p-3">Median</th>
                  <th className="p-3">Min</th>
                  <th className="p-3">Max</th>
                  <th className="p-3">Range</th>
                  <th className="p-3">IQR</th>
                  <th className="p-3">Skewness</th>
                  <th className="p-3">Kurtosis</th>
                  <th className="p-3">5th %ile</th>
                  <th className="p-3">95th %ile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                {stats.numerical.map((s) => (
                  <tr key={s.column} className="hover:bg-slate-50">
                    <td className="p-3 font-bold font-sans text-slate-900">{s.column}</td>
                    <td className="p-3 text-slate-700">{s.count}</td>
                    <td className="p-3 text-slate-800 font-semibold">{s.mean}</td>
                    <td className="p-3 text-slate-600">{s.std}</td>
                    <td className="p-3 text-slate-800">{s.median}</td>
                    <td className="p-3 text-slate-600">{s.min}</td>
                    <td className="p-3 text-slate-600">{s.max}</td>
                    <td className="p-3 text-slate-600">{s.range}</td>
                    <td className="p-3 text-slate-600">{s.iqr}</td>
                    <td className={`p-3 font-semibold ${Math.abs(s.skewness) > 1 ? 'text-amber-600' : 'text-slate-600'}`}>
                      {s.skewness}
                    </td>
                    <td className="p-3 text-slate-600">{s.kurtosis}</td>
                    <td className="p-3 text-slate-500">{s.p5}</td>
                    <td className="p-3 text-slate-500">{s.p95}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Categorical Attributes Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <h3 className="font-bold text-slate-900 text-sm">Categorical Variables (Frequencies & Modes)</h3>
        {stats?.categorical?.length === 0 ? (
          <p className="text-xs text-slate-500 italic">No discrete categorical columns found.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <th className="p-3">Attribute</th>
                  <th className="p-3">Unique Categories</th>
                  <th className="p-3">Most Frequent (Mode)</th>
                  <th className="p-3">Mode Frequency</th>
                  <th className="p-3">Category Frequency Distribution</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {stats.categorical.map((c) => (
                  <tr key={c.column} className="hover:bg-slate-50">
                    <td className="p-3 font-bold text-slate-900">{c.column}</td>
                    <td className="p-3 font-semibold text-slate-700">{c.unique_count}</td>
                    <td className="p-3 font-semibold text-indigo-700">{c.top_value}</td>
                    <td className="p-3 text-slate-600">{c.top_frequency} rows</td>
                    <td className="p-3 text-[11px] text-slate-500 font-mono max-w-md truncate">
                      {Object.entries(c.frequency_distribution || {})
                        .slice(0, 5)
                        .map(([k, v]) => `${k}: ${v}`)
                        .join(' | ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
