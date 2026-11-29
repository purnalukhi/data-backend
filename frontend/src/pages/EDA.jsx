import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  BarChart2, 
  PieChart, 
  GitBranch, 
  Layers, 
  Activity, 
  AlertTriangle, 
  ArrowRight, 
  Sparkles,
  FileSpreadsheet
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { useWorkflow } from '../context/WorkflowContext';
import { edaApi } from '../services/api';
import EmptyDatasetState from '../components/common/EmptyDatasetState';

export default function EDA() {
  const { activeDatasetId, activeDataset } = useDataset();
  const { markStage } = useWorkflow();
  const navigate = useNavigate();

  const [edaData, setEdaData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!activeDatasetId) return;
    setLoading(true);
    edaApi.overview(activeDatasetId)
      .then((res) => {
        setEdaData(res.data);
        setError(null);
        markStage('eda', 'Completed');
      })
      .catch((err) => {
        setError(err.message || 'Failed to load EDA overview');
      })
      .finally(() => setLoading(false));
  }, [activeDatasetId]);

  if (!activeDatasetId || !activeDataset) {
    return <EmptyDatasetState title="No Dataset Selected" message="Upload a dataset to begin exploratory data analysis." />;
  }

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-500">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        Computing moments, distributions, and cross-correlations...
      </div>
    );
  }

  const edaModules = [
    {
      title: 'Statistical Summary',
      path: '/statistics',
      desc: 'Count, mean, standard deviation, IQR, skewness, kurtosis, and 5th/95th percentiles for all attributes.',
      icon: FileSpreadsheet,
      color: 'from-blue-600 to-indigo-600'
    },
    {
      title: 'Univariate Analysis',
      path: '/univariate',
      desc: 'Histograms, Kernel Density Estimation (KDE), box plots, and frequency distribution charts per variable.',
      icon: PieChart,
      color: 'from-indigo-600 to-purple-600'
    },
    {
      title: 'Bivariate Analysis',
      path: '/bivariate',
      desc: 'Interactive scatter plots with regression trendlines, grouped box summaries, and 2-way contingency tables.',
      icon: GitBranch,
      color: 'from-purple-600 to-pink-600'
    },
    {
      title: 'Correlation Matrix',
      path: '/correlation',
      desc: 'Pearson, Spearman, and Kendall relationship heatmaps with adjustable significance thresholds.',
      icon: Activity,
      color: 'from-emerald-600 to-teal-600'
    },
    {
      title: 'Outlier Analysis',
      path: '/outliers',
      desc: 'IQR and Z-score outlier detection, boundaries, and severity distribution summaries.',
      icon: AlertTriangle,
      color: 'from-amber-600 to-orange-600'
    },
    {
      title: 'Multivariate Analysis',
      path: '/multivariate',
      desc: 'Pairwise correlation matrices, variance structures, and multivariate relationships.',
      icon: Layers,
      color: 'from-slate-700 to-slate-900'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Exploratory Data Analysis</h1>
            <span className="text-xs bg-brand-50 text-brand-700 border border-brand-200 px-2.5 py-0.5 rounded-full font-semibold">
              {activeDataset.name}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Empirical parametric & non-parametric profiling across univariate, bivariate, and multivariate distributions.
          </p>
        </div>

        <button
          onClick={() => navigate('/hypothesis-generator')}
          className="flex items-center space-x-2 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-4 py-2 rounded-lg shadow-sm transition-all"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Generate AI Hypotheses</span>
        </button>
      </div>

      {/* EDA Modules Navigation Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {edaModules.map((m) => {
          const Icon = m.icon;
          return (
            <div
              key={m.path}
              onClick={() => navigate(m.path)}
              className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-brand-500 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between group"
            >
              <div className="space-y-3">
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-tr ${m.color} text-white flex items-center justify-center shadow-sm`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 text-sm group-hover:text-brand-600 transition-colors">
                  {m.title}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {m.desc}
                </p>
              </div>

              <div className="flex items-center space-x-1 text-xs font-semibold text-brand-600 pt-4 border-t border-slate-100 mt-4 group-hover:translate-x-1 transition-transform">
                <span>Explore Module</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Top Correlations Highlight Card */}
      {edaData?.top_correlations?.length > 0 && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-sm">Key Pairwise Relationships Detected</h3>
            <button
              onClick={() => navigate('/correlation')}
              className="text-xs font-semibold text-brand-600 hover:text-brand-800"
            >
              View Full Matrix &rarr;
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {edaData.top_correlations.slice(0, 3).map((pair, idx) => (
              <div key={idx} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-800 truncate">{pair.col1} &bull; {pair.col2}</span>
                  <span className={`font-mono text-xs font-extrabold ${pair.correlation > 0 ? 'text-indigo-600' : 'text-rose-600'}`}>
                    r = {pair.correlation}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500">
                  Relationship Strength: <strong>{pair.strength}</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
