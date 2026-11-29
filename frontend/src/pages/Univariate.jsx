import React, { useState, useEffect } from 'react';
import { useDataset } from '../context/DatasetContext';
import { edaApi } from '../services/api';
import EmptyDatasetState from '../components/common/EmptyDatasetState';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  LineChart, 
  Line,
  PieChart,
  Pie,
  Cell
} from 'recharts';

const COLORS = ['#6366f1', '#a855f7', '#ec4899', '#f43f5e', '#f97316', '#eab308', '#22c55e', '#06b6d4'];

export default function Univariate() {
  const { activeDatasetId, activeDataset } = useDataset();
  const [selectedColumn, setSelectedColumn] = useState('');
  const [distData, setDistData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (activeDataset?.columns_info?.length > 0 && !selectedColumn) {
      setSelectedColumn(activeDataset.columns_info[0].name);
    }
  }, [activeDataset]);

  useEffect(() => {
    if (!activeDatasetId || !selectedColumn) return;
    setLoading(true);
    edaApi.univariate(activeDatasetId, selectedColumn)
      .then((res) => setDistData(res.data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [activeDatasetId, selectedColumn]);

  if (!activeDatasetId || !activeDataset) {
    return <EmptyDatasetState title="No Dataset" message="Upload a dataset first for univariate distribution analysis." />;
  }

  const isNumeric = distData?.data_type === 'numerical';

  // Format KDE chart data
  const kdeChartData = distData?.kde?.x?.map((xVal, i) => ({
    x: xVal,
    density: distData.kde.y[i]
  })) || [];

  return (
    <div className="space-y-6">
      {/* Header bar with column selector */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Univariate Distribution Analysis</h1>
          <p className="text-xs text-slate-500 mt-1">
            Empirical histograms, Kernel Density Estimation curves, box plot parameters, and category frequencies.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <label className="text-xs font-bold text-slate-700">Select Variable:</label>
          <select
            value={selectedColumn}
            onChange={(e) => setSelectedColumn(e.target.value)}
            className="text-xs font-semibold bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:ring-2 focus:ring-brand-500 focus:outline-none"
          >
            {activeDataset.columns_info?.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name} ({c.dtype})
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-500">
          <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Rendering distribution charts...
        </div>
      ) : !distData ? (
        <div className="p-8 text-center text-slate-400">Select a column to plot.</div>
      ) : isNumeric ? (
        /* Numerical Analysis Layout */
        <div className="space-y-6">
          {/* Box plot metrics summary cards */}
          {distData.box_stats && (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Min</span>
                <div className="text-base font-black text-slate-800 mt-0.5">{distData.box_stats.min}</div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Q1 (25th)</span>
                <div className="text-base font-black text-slate-800 mt-0.5">{distData.box_stats.q1}</div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-brand-200 bg-brand-50/20">
                <span className="text-[10px] text-brand-600 font-bold uppercase">Median (50th)</span>
                <div className="text-base font-black text-brand-700 mt-0.5">{distData.box_stats.median}</div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Mean</span>
                <div className="text-base font-black text-slate-800 mt-0.5">{distData.box_stats.mean}</div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Q3 (75th)</span>
                <div className="text-base font-black text-slate-800 mt-0.5">{distData.box_stats.q3}</div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Max</span>
                <div className="text-base font-black text-slate-800 mt-0.5">{distData.box_stats.max}</div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Std Dev</span>
                <div className="text-base font-black text-slate-800 mt-0.5">{distData.box_stats.std}</div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Histogram */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="font-bold text-slate-900 text-sm">Frequency Histogram</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={distData.histogram} margin={{ top: 10, right: 10, left: 0, bottom: 25 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 10 }} angle={-25} textAnchor="end" />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Kernel Density Estimation */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="font-bold text-slate-900 text-sm">Gaussian Kernel Density Estimation (KDE)</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={kdeChartData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="x" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="density" stroke="#8b5cf6" strokeWidth={2.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Categorical Analysis Layout */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Category Bar Chart */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 text-sm">Category Value Counts</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={distData.category_counts} layout="vertical" margin={{ top: 5, right: 20, left: 50, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" />
                  <YAxis type="category" dataKey="category" tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val, name, item) => [`${val} (${item.payload.percentage}%)`, 'Count']} />
                  <Bar dataKey="count" fill="#6366f1" radius={[0, 4, 4, 0]}>
                    {distData.category_counts?.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Pie Chart / Frequency Breakdown */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 text-sm">Percentage Composition</h3>
            <div className="h-72 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={distData.category_counts}
                    dataKey="count"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label={(entry) => `${entry.category}: ${entry.percentage}%`}
                  >
                    {distData.category_counts?.map((_, index) => (
                      <Cell key={`pie-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val, name, item) => [`${val} (${item.payload.percentage}%)`, name]} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
