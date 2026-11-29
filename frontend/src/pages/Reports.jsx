import React, { useState } from 'react';
import { 
  FileText, 
  Download, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Sparkles,
  Eye,
  FileCode
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { useWorkflow } from '../context/WorkflowContext';
import { reportsApi } from '../services/api';
import EmptyDatasetState from '../components/common/EmptyDatasetState';

export default function Reports() {
  const { activeDatasetId, activeDataset } = useDataset();
  const { markStage } = useWorkflow();

  const [reportFormat, setReportFormat] = useState('html'); // 'html' or 'pdf'
  const [reportTitle, setReportTitle] = useState('DataInsight Scientific Analytics Report');
  
  const [sections, setSections] = useState({
    overview: true,
    quality: true,
    cleaning: true,
    statistics: true,
    hypotheses: true,
    ml_models: true,
    ai_insights: true,
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedReport, setGeneratedReport] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  if (!activeDatasetId || !activeDataset) {
    return <EmptyDatasetState title="No Dataset" message="Upload a dataset first to generate a scientific report." />;
  }

  const handleGenerateReport = async (e) => {
    e.preventDefault();
    setIsGenerating(true);
    setErrorMsg(null);

    try {
      const res = await reportsApi.generate(activeDatasetId, {
        format: reportFormat,
        title: reportTitle,
      });
      setGeneratedReport(res.data);
      markStage('reporting', 'Completed');
    } catch (err) {
      setErrorMsg(err.message || 'Report generation failed');
    } finally {
      setIsGenerating(false);
    }
  };

  const toggleSection = (key) => {
    setSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Automated Report Generator</h1>
            <span className="text-xs bg-brand-50 text-brand-700 border border-brand-200 px-2.5 py-0.5 rounded-full font-semibold">
              {activeDataset.name}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Compile complete end-to-end data science lifecycle findings into publication-ready HTML or PDF documents.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Report Generation Configuration Card */}
      <form onSubmit={handleGenerateReport} className="bg-white p-6 md:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Report Document Title</label>
            <input
              type="text"
              value={reportTitle}
              onChange={(e) => setReportTitle(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-xl p-2.5 focus:ring-2 focus:ring-brand-500 focus:outline-none font-semibold"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Export Format</label>
            <div className="flex gap-3">
              {[
                { id: 'html', label: 'Interactive HTML Report', icon: FileCode },
                { id: 'pdf', label: 'Printable PDF (ReportLab)', icon: FileText }
              ].map((fmt) => {
                const Icon = fmt.icon;
                return (
                  <button
                    type="button"
                    key={fmt.id}
                    onClick={() => setReportFormat(fmt.id)}
                    className={`flex-1 flex items-center justify-center space-x-2 py-2.5 rounded-xl text-xs font-bold border transition-colors ${
                      reportFormat === fmt.id
                        ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{fmt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Section Inclusion Checkboxes */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-700">Sections to Include in Report</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
            {[
              { id: 'overview', label: 'Dataset Architecture & Schema' },
              { id: 'quality', label: 'Data Quality & Health Audit' },
              { id: 'cleaning', label: 'Data Cleaning Audit Trail' },
              { id: 'statistics', label: 'Statistical Moments & Summary' },
              { id: 'hypotheses', label: 'Hypothesis Tests & P-Values' },
              { id: 'ml_models', label: 'Machine Learning Leaderboard' },
              { id: 'ai_insights', label: 'AI Synthesis & Next Steps' },
            ].map((s) => (
              <label
                key={s.id}
                className={`flex items-center space-x-2 p-2.5 rounded-lg border text-xs cursor-pointer ${
                  sections[s.id] ? 'bg-indigo-50/50 border-indigo-200 text-indigo-900 font-semibold' : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                <input
                  type="checkbox"
                  checked={sections[s.id]}
                  onChange={() => toggleSection(s.id)}
                  className="rounded text-brand-600 focus:ring-brand-500 w-3.5 h-3.5"
                />
                <span className="truncate">{s.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-slate-100">
          <button
            type="submit"
            disabled={isGenerating}
            className="flex items-center space-x-2 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-sm transition-all disabled:opacity-50"
          >
            {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>{isGenerating ? 'Compiling Analytical Report...' : `Generate ${reportFormat.toUpperCase()} Report`}</span>
          </button>
        </div>
      </form>

      {/* Generated Report Card */}
      {generatedReport && (
        <div className="bg-emerald-50/60 border border-emerald-200 p-6 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fadeIn">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-emerald-950 text-sm">
                {generatedReport.format} Report Successfully Compiled!
              </h3>
              <p className="text-xs text-emerald-800 mt-0.5">
                Report ID: <code className="font-mono">{generatedReport.report_id}</code> &bull; All calculations certified.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 w-full sm:w-auto">
            <a
              href={reportsApi.downloadUrl(generatedReport.report_id)}
              target="_blank"
              rel="noreferrer"
              className="flex-1 sm:flex-none flex items-center justify-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-sm transition-all"
            >
              <Download className="w-4 h-4" />
              <span>Download {generatedReport.format}</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
