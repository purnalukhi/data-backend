import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  Sparkles, 
  Wrench, 
  ArrowRight, 
  Info, 
  Layers,
  HelpCircle
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { qualityApi } from '../services/api';
import EmptyDatasetState from '../components/common/EmptyDatasetState';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  PieChart,
  Pie
} from 'recharts';

export default function DataQuality() {
  const { activeDatasetId, activeDataset } = useDataset();
  const navigate = useNavigate();

  const [assessment, setAssessment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!activeDatasetId) return;
    setLoading(true);
    qualityApi.get(activeDatasetId)
      .then((res) => {
        setAssessment(res.data);
        setError(null);
      })
      .catch((err) => {
        setError(err.message || 'Failed to analyze data quality');
      })
      .finally(() => setLoading(false));
  }, [activeDatasetId]);

  if (!activeDatasetId) {
    return <EmptyDatasetState title="No Dataset to Audit" message="Upload a dataset first to analyze quality." />;
  }

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-500">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        Auditing data quality metrics, missingness, and column variance...
      </div>
    );
  }

  if (error || !assessment) {
    return <div className="p-6 bg-red-50 text-red-700 rounded-xl">Error: {error}</div>;
  }

  const score = assessment.quality_score;
  const scoreCategory = assessment.score_category;
  const scoreColor = score >= 85 ? 'text-emerald-600' : (score >= 70 ? 'text-blue-600' : (score >= 50 ? 'text-amber-500' : 'text-rose-600'));
  const scoreBg = score >= 85 ? 'bg-emerald-50 border-emerald-200' : (score >= 70 ? 'bg-blue-50 border-blue-200' : (score >= 50 ? 'bg-amber-50 border-amber-200' : 'bg-rose-50 border-rose-200'));

  // Missingness Chart Data
  const missingChartData = assessment.column_indicators
    ?.filter((c) => c.missing_percentage > 0)
    ?.map((c) => ({
      column: c.column,
      missing_pct: c.missing_percentage,
    })) || [];

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Data Quality Assessment</h1>
            <span className="text-xs bg-brand-50 text-brand-700 border border-brand-200 px-2.5 py-0.5 rounded-full font-semibold">
              {activeDataset.name}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Deterministic rule-based audit scoring, integrity warnings, and recommended remedies.
          </p>
        </div>

        <button
          onClick={() => navigate('/cleaning')}
          className="flex items-center space-x-2 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-4 py-2 rounded-lg shadow-sm transition-all"
        >
          <Wrench className="w-3.5 h-3.5" />
          <span>Launch Data Cleaning</span>
        </button>
      </div>

      {/* Main Score & Deductions Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Score Card */}
        <div className={`p-6 rounded-2xl border ${scoreBg} flex flex-col justify-between shadow-sm`}>
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Data Quality Health Score
              </span>
              <ShieldCheck className={`w-6 h-6 ${scoreColor}`} />
            </div>

            <div className="mt-4 flex items-baseline space-x-2">
              <span className={`text-5xl font-black tracking-tight ${scoreColor}`}>{score}</span>
              <span className="text-lg font-bold text-slate-400">/ 100</span>
            </div>

            <div className="mt-2 text-sm font-bold text-slate-800">
              Grade: <span className={scoreColor}>{scoreCategory} Condition</span>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-200/60 text-xs text-slate-600 space-y-1">
            <div className="flex justify-between">
              <span>Missing Values:</span>
              <strong>{assessment.missing_cells} cells ({assessment.missing_percentage}%)</strong>
            </div>
            <div className="flex justify-between">
              <span>Duplicate Rows:</span>
              <strong>{assessment.duplicate_rows} ({assessment.duplicate_percentage}%)</strong>
            </div>
            <div className="flex justify-between">
              <span>Constant Columns:</span>
              <strong>{assessment.constant_columns.length}</strong>
            </div>
          </div>
        </div>

        {/* Deductions Breakdown */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-sm">Documented Rule Deductions</h3>
            <span className="text-[11px] text-slate-400">Base Score: 100 pts</span>
          </div>

          {assessment.deductions?.length === 0 ? (
            <div className="p-4 bg-emerald-50 text-emerald-800 rounded-xl text-xs flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>Zero penalties deducted! This dataset passed all integrity checks cleanly.</span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {assessment.deductions?.map((d, i) => (
                <div key={i} className="flex items-start justify-between p-3 bg-slate-50 rounded-xl text-xs border border-slate-100">
                  <div className="space-y-0.5">
                    <span className="font-semibold text-slate-800">{d.rule}</span>
                    <p className="text-slate-500 text-[11px]">{d.reason}</p>
                  </div>
                  <span className="font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                    -{d.penalty} pts
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="text-[11px] text-slate-500 bg-slate-50 p-3 rounded-lg border border-slate-100 flex items-start space-x-2">
            <Info className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
            <span>
              <strong>Note on Quality Scoring:</strong> This metric evaluates empirical tabular integrity (missingness, duplicates, variance, cardinality) and does not guarantee downstream statistical fit for specific domain problems.
            </span>
          </div>
        </div>
      </div>

      {/* Missing Values Chart & AI Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Missing Values Chart */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="font-bold text-slate-900 text-sm">Missing Value Distribution by Column</h3>
          {missingChartData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-xs text-slate-400 bg-slate-50 rounded-xl">
              No missing values found across any columns!
            </div>
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={missingChartData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" unit="%" domain={[0, 100]} />
                  <YAxis type="category" dataKey="column" tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(value) => [`${value}%`, 'Missing']} />
                  <Bar dataKey="missing_pct" fill="#f59e0b" radius={[0, 4, 4, 0]}>
                    {missingChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.missing_pct > 30 ? '#ef4444' : '#f59e0b'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Actionable Recommendations */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2 text-brand-600 mb-2">
              <Sparkles className="w-4 h-4" />
              <h3 className="font-bold text-slate-900 text-sm">Actionable Quality Recommendations</h3>
            </div>
            <div className="space-y-2 mt-3">
              {assessment.recommendations?.map((rec, i) => (
                <div key={i} className="p-3 bg-brand-50/50 rounded-xl border border-brand-100 text-xs text-slate-700 flex items-start space-x-2.5">
                  <div className="w-5 h-5 rounded-full bg-brand-200/60 text-brand-800 flex items-center justify-center flex-shrink-0 text-[10px] font-bold mt-0.5">
                    {i + 1}
                  </div>
                  <span className="leading-relaxed">{rec}</span>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={() => navigate('/cleaning')}
            className="w-full flex items-center justify-center space-x-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs py-2.5 rounded-xl transition-colors mt-4"
          >
            <span>Proceed to Data Cleaning Workspace</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Column Quality Indicators Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <h3 className="font-bold text-slate-900 text-sm">Column-Level Quality Indicators</h3>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <th className="p-3">Column Name</th>
                <th className="p-3">Data Type</th>
                <th className="p-3">Missing</th>
                <th className="p-3">Unique</th>
                <th className="p-3">Status</th>
                <th className="p-3">Detected Flags / Issues</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {assessment.column_indicators?.map((col) => (
                <tr key={col.column} className="hover:bg-slate-50">
                  <td className="p-3 font-bold text-slate-900">{col.column}</td>
                  <td className="p-3 font-mono text-[10px] text-slate-600">{col.dtype}</td>
                  <td className="p-3">
                    <span className={col.missing_percentage > 0 ? 'text-amber-600 font-semibold' : 'text-slate-600'}>
                      {col.missing_count} ({col.missing_percentage}%)
                    </span>
                  </td>
                  <td className="p-3 text-slate-600">{col.unique_count}</td>
                  <td className="p-3">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      col.status === 'Good' ? 'bg-emerald-100 text-emerald-800' :
                      (col.status === 'Warning' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800')
                    }`}>
                      {col.status}
                    </span>
                  </td>
                  <td className="p-3">
                    {col.flags?.length === 0 ? (
                      <span className="text-slate-400 italic">None</span>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {col.flags.map((f, fi) => (
                          <span key={fi} className="bg-slate-100 text-slate-700 border border-slate-200 text-[10px] px-2 py-0.5 rounded font-medium">
                            {f}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
