import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDataset } from '../context/DatasetContext';
import { edaApi } from '../services/api';
import EmptyDatasetState from '../components/common/EmptyDatasetState';
import { AlertTriangle, Wrench } from 'lucide-react';

export default function OutlierAnalysis() {
  const { activeDatasetId, activeDataset } = useDataset();
  const navigate = useNavigate();
  const [outliers, setOutliers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeDatasetId) return;
    setLoading(true);
    edaApi.outliers(activeDatasetId)
      .then((res) => setOutliers(res.data.outliers || []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [activeDatasetId]);

  if (!activeDatasetId || !activeDataset) {
    return <EmptyDatasetState title="No Dataset" message="Upload a dataset first for outlier profiling." />;
  }

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-500">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        Calculating IQR boundaries and Z-score distributions...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Outlier Analysis</h1>
          <p className="text-xs text-slate-500 mt-1">
            Audit potential extreme values using both Interquartile Range (IQR) and Z-Score (standard deviations) methods.
          </p>
        </div>

        <button
          onClick={() => navigate('/cleaning')}
          className="flex items-center space-x-1.5 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-4 py-2 rounded-lg shadow-sm transition-all"
        >
          <Wrench className="w-3.5 h-3.5" />
          <span>Apply Outlier Capping</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <h3 className="font-bold text-slate-900 text-sm">Column Outlier Audit Directory</h3>
        {outliers.length === 0 ? (
          <p className="text-xs text-slate-500 italic">No continuous numeric columns available for outlier evaluation.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <th className="p-3">Attribute</th>
                  <th className="p-3">Total Rows</th>
                  <th className="p-3">IQR Outliers (Count)</th>
                  <th className="p-3">IQR Outliers (%)</th>
                  <th className="p-3">IQR Lower Bound</th>
                  <th className="p-3">IQR Upper Bound</th>
                  <th className="p-3">Z-Score Outliers (&gt; 3σ)</th>
                  <th className="p-3">Z-Score (%)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                {outliers.map((col) => (
                  <tr key={col.column} className="hover:bg-slate-50">
                    <td className="p-3 font-bold font-sans text-slate-900">{col.column}</td>
                    <td className="p-3 text-slate-600">{col.total_count}</td>
                    <td className={`p-3 font-semibold ${col.iqr_outliers > 0 ? 'text-amber-600' : 'text-slate-600'}`}>
                      {col.iqr_outliers}
                    </td>
                    <td className={`p-3 font-semibold ${col.iqr_percentage > 5 ? 'text-rose-600' : 'text-slate-600'}`}>
                      {col.iqr_percentage}%
                    </td>
                    <td className="p-3 text-slate-500">{col.iqr_lower_bound}</td>
                    <td className="p-3 text-slate-500">{col.iqr_upper_bound}</td>
                    <td className="p-3 text-slate-600">{col.zscore_outliers}</td>
                    <td className="p-3 text-slate-600">{col.zscore_percentage}%</td>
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
