import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Database, 
  Upload, 
  Sparkles, 
  FileText, 
  ChevronRight, 
  AlertCircle, 
  Layers, 
  Download,
  Menu
} from 'lucide-react';
import { useDataset } from '../../context/DatasetContext';
import { useWorkflow } from '../../context/WorkflowContext';

export default function Navbar({ onToggleSidebar }) {
  const { activeDataset, activeDatasetId, setActiveDatasetId, allDatasets } = useDataset();
  const { getNextRecommendedStage } = useWorkflow();
  const navigate = useNavigate();

  const nextStep = getNextRecommendedStage();

  return (
    <header className="h-16 bg-white border-b border-slate-200 sticky top-0 z-30 px-4 md:px-6 flex items-center justify-between">
      {/* Left section: toggle + brand + active dataset dropdown */}
      <div className="flex items-center space-x-4">
        <button 
          onClick={onToggleSidebar}
          className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
          title="Toggle Navigation Menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <Link to="/" className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-brand-600 to-indigo-500 flex items-center justify-center text-white shadow-sm">
            <Layers className="w-5 h-5" />
          </div>
          <span className="font-bold text-lg text-slate-900 tracking-tight hidden sm:inline">
            DataInsight <span className="text-brand-600 font-extrabold">AI</span>
          </span>
        </Link>

        {/* Dataset Switcher Dropdown */}
        <div className="relative">
          <select
            value={activeDatasetId || ''}
            onChange={(e) => {
              if (e.target.value === '__upload__') {
                navigate('/');
              } else {
                setActiveDatasetId(e.target.value);
              }
            }}
            className="text-xs md:text-sm font-medium bg-slate-100 border border-slate-200 text-slate-800 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-brand-500 pr-8 cursor-pointer max-w-[200px] md:max-w-[280px] truncate"
          >
            {allDatasets.length === 0 && <option value="">No Active Dataset</option>}
            {allDatasets.map((ds) => (
              <option key={ds.id} value={ds.id}>
                {ds.name} ({ds.row_count} rows)
              </option>
            ))}
            <option value="__upload__">+ Upload / Insert New Dataset</option>
          </select>
        </div>
      </div>

      {/* Center: Recommended Next Step Pill */}
      {activeDataset && nextStep?.stage && (
        <div className="hidden lg:flex items-center space-x-2 bg-indigo-50/80 border border-indigo-100 text-indigo-900 px-3 py-1 rounded-full text-xs font-medium">
          <span className="text-brand-600 font-semibold uppercase tracking-wider text-[10px]">Next Step:</span>
          <span>{nextStep.stage.name}</span>
          <button 
            onClick={() => navigate(nextStep.stage.route)}
            className="flex items-center text-brand-700 hover:text-brand-900 underline font-semibold ml-1"
          >
            Go <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Right action area */}
      <div className="flex items-center space-x-2 sm:space-x-3">
        {activeDataset ? (
          <>
            <div className="hidden md:flex items-center space-x-3 text-xs text-slate-500 border-r border-slate-200 pr-3">
              <span><strong>{activeDataset.row_count.toLocaleString()}</strong> rows</span>
              <span>&bull;</span>
              <span><strong>{activeDataset.column_count}</strong> cols</span>
              <span>&bull;</span>
              <span><strong>{activeDataset.missing_cells_percentage}%</strong> missing</span>
            </div>

            <Link
              to="/ai-chat"
              className="flex items-center space-x-1.5 bg-gradient-to-r from-purple-500 to-indigo-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-sm hover:from-purple-600 hover:to-indigo-700 transition-all"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">AI Assistant</span>
            </Link>

            <Link
              to="/reports"
              className="flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors"
            >
              <FileText className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">Reports</span>
            </Link>
          </>
        ) : (
          <button
            onClick={() => navigate('/')}
            className="flex items-center space-x-1.5 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-sm transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Insert Dataset</span>
          </button>
        )}
      </div>
    </header>
  );
}
