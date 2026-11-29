import React, { useState, useEffect } from 'react';
import { useDataset } from '../context/DatasetContext';
import { edaApi } from '../services/api';
import EmptyDatasetState from '../components/common/EmptyDatasetState';
import { 
  ScatterChart, 
  Scatter, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  BarChart, 
  Bar,
  Legend
} from 'recharts';

export default function Bivariate() {
  const { activeDatasetId, activeDataset } = useDataset();
  const [xCol, setXCol] = useState('');
  const [yCol, setYCol] = useState('');
  const [bivData, setBivData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (activeDataset?.columns_info?.length >= 2 && (!xCol || !yCol)) {
      setXCol(activeDataset.columns_info[0].name);
      setYCol(activeDataset.columns_info[1].name);
    }
  }, [activeDataset]);

  useEffect(() => {
    if (!activeDatasetId || !xCol || !yCol || xCol === yCol) return;
    setLoading(true);
    edaApi.bivariate(activeDatasetId, xCol, yCol)
      .then((res) => setBivData(res.data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [activeDatasetId, xCol, yCol]);

  if (!activeDatasetId || !activeDataset) {
    return <EmptyDatasetState title="No Dataset" message="Upload a dataset first for bivariate cross-variable analysis." />;
  }

  const relType = bivData?.relationship_type;

  return (
    <div className="space-y-6">
      {/* Header & Selectors */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Bivariate Analysis</h1>
          <p className="text-xs text-slate-500 mt-1">
            Compare two variables with automatic relationship detection (Num-Num, Num-Cat, Cat-Cat).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 bg-white p-2 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center space-x-1.5">
            <span className="text-xs font-bold text-slate-500">X:</span>
            <select
              value={xCol}
              onChange={(e) => setXCol(e.target.value)}
              className="text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              {activeDataset.columns_info?.map((c) => (
                <option key={c.name} value={c.name}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center space-x-1.5">
            <span className="text-xs font-bold text-slate-500">Y:</span>
            <select
              value={yCol}
              onChange={(e) => setYCol(e.target.value)}
              className="text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              {activeDataset.columns_info?.map((c) => (
                <option key={c.name} value={c.name}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-500">
          <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Rendering cross-variable relationships...
        </div>
      ) : !bivData ? (
        <div className="p-8 text-center text-slate-400">Select two distinct columns above to analyze.</div>
      ) : relType === 'num_num' ? (
        /* Numerical vs Numerical */
        <div className="space-y-6">
          {/* Correlation & Regression Metric Pills */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-[10px] text-slate-400 uppercase font-bold">Pearson Correlation (r)</span>
              <div className="text-xl font-black text-indigo-600 mt-1">{bivData.pearson_corr}</div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-[10px] text-slate-400 uppercase font-bold">Spearman Rank (ρ)</span>
              <div className="text-xl font-black text-purple-600 mt-1">{bivData.spearman_corr}</div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-[10px] text-slate-400 uppercase font-bold">R-Squared (R²)</span>
              <div className="text-xl font-black text-slate-800 mt-1">{bivData.regression_line?.r_squared}</div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-[10px] text-slate-400 uppercase font-bold">Trend Slope</span>
              <div className="text-xl font-black text-slate-800 mt-1">{bivData.regression_line?.slope}</div>
            </div>
          </div>

          {/* Scatter Chart */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <h3 className="font-bold text-slate-900 text-sm">Scatter Distribution: {xCol} vs {yCol}</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" dataKey="x" name={xCol} tick={{ fontSize: 11 }} />
                  <YAxis type="number" dataKey="y" name={yCol} tick={{ fontSize: 11 }} />
                  <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                  <Scatter name="Observations" data={bivData.points} fill="#4f46e5" fillOpacity={0.6} />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      ) : relType === 'num_cat' ? (
        /* Numerical vs Categorical */
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="font-bold text-slate-900 text-sm">Grouped Summary: {bivData.numeric_column} by {bivData.categorical_column}</h3>
          
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bivData.grouped_stats} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="mean" name="Mean" fill="#6366f1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="median" name="Median" fill="#a855f7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 mt-4">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <th className="p-2.5">Category Level</th>
                  <th className="p-2.5">Count</th>
                  <th className="p-2.5">Mean</th>
                  <th className="p-2.5">Std Dev</th>
                  <th className="p-2.5">Median</th>
                  <th className="p-2.5">Min</th>
                  <th className="p-2.5">Max</th>
                  <th className="p-2.5">Q1</th>
                  <th className="p-2.5">Q3</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                {bivData.grouped_stats?.map((row) => (
                  <tr key={row.category} className="hover:bg-slate-50">
                    <td className="p-2.5 font-bold font-sans text-slate-900">{row.category}</td>
                    <td className="p-2.5">{row.count}</td>
                    <td className="p-2.5 font-semibold text-brand-700">{row.mean}</td>
                    <td className="p-2.5 text-slate-500">{row.std}</td>
                    <td className="p-2.5">{row.median}</td>
                    <td className="p-2.5 text-slate-500">{row.min}</td>
                    <td className="p-2.5 text-slate-500">{row.max}</td>
                    <td className="p-2.5 text-slate-500">{row.q1}</td>
                    <td className="p-2.5 text-slate-500">{row.q3}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Categorical vs Categorical (Contingency) */
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-sm">Two-Way Contingency Table: {xCol} &times; {yCol}</h3>
            <div className="text-xs text-slate-500 bg-slate-100 px-3 py-1 rounded-lg">
              Chi-Square: <strong>{bivData.chi2_statistic}</strong> &bull; p-value: <strong>{bivData.p_value?.toExponential(3)}</strong>
            </div>
          </div>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bivData.chart_data} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                <YAxis />
                <Tooltip />
                <Legend />
                {bivData.categories_y?.map((cat, i) => (
                  <Bar key={cat} dataKey={cat} fill={['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#3b82f6'][i % 5]} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
