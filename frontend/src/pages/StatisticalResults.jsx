import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Target, CheckCircle2, XCircle, ArrowRight, Download } from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { hypothesisApi } from '../services/api';
import EmptyDatasetState from '../components/common/EmptyDatasetState';

export default function StatisticalResults() {
  const { activeDatasetId, activeDataset } = useDataset();
  const navigate = useNavigate();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeDatasetId) return;
    setLoading(true);
    hypothesisApi.history(activeDatasetId)
      .then((res) => setHistory(res.data.history || []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [activeDatasetId]);

  if (!activeDatasetId || !activeDataset) {
    return <EmptyDatasetState title="No Dataset" message="Upload a dataset first to review statistical test history." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Statistical Test Results</h1>
          <p className="text-xs text-slate-500 mt-1">
            Historical log of all inferential tests, test statistics, p-values, and decisions executed in this project.
          </p>
        </div>

        <button
          onClick={() => navigate('/hypothesis-testing')}
          className="flex items-center space-x-2 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-4 py-2 rounded-lg shadow-sm transition-all"
        >
          <span>Run Another Test</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <h3 className="font-bold text-slate-900 text-sm">Executed Statistical Tests Directory</h3>

        {loading ? (
          <div className="p-12 text-center text-slate-500">Loading test history...</div>
        ) : history.length === 0 ? (
          <div className="p-8 text-center text-slate-400 bg-slate-50 rounded-xl text-xs">
            No hypothesis tests run yet. Visit the <button onClick={() => navigate('/hypothesis-testing')} className="text-brand-600 font-bold underline">Hypothesis Testing</button> page to run your first test.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <th className="p-3">Test Name</th>
                  <th className="p-3">Statistic</th>
                  <th className="p-3">p-value</th>
                  <th className="p-3">Alpha</th>
                  <th className="p-3">Decision</th>
                  <th className="p-3">Conclusion</th>
                  <th className="p-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((t) => {
                  const isReject = t.decision?.includes('Reject H0');
                  return (
                    <tr key={t.id} className="hover:bg-slate-50">
                      <td className="p-3 font-bold text-slate-900">{t.test_name}</td>
                      <td className="p-3 font-mono">{t.test_statistic}</td>
                      <td className={`p-3 font-mono font-bold ${isReject ? 'text-rose-600' : 'text-slate-800'}`}>
                        {t.p_value < 0.0001 ? t.p_value.toExponential(4) : t.p_value.toFixed(5)}
                      </td>
                      <td className="p-3 font-mono">{t.alpha}</td>
                      <td className="p-3">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isReject ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {t.decision}
                        </span>
                      </td>
                      <td className="p-3 text-slate-600 max-w-xs truncate">{t.conclusion}</td>
                      <td className="p-3 text-slate-400 font-mono text-[10px]">
                        {new Date(t.created_at).toLocaleDateString()}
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
