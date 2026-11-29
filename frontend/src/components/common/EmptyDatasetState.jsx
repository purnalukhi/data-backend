import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, Database, ArrowRight, Sparkles } from 'lucide-react';
import { useDataset } from '../../context/DatasetContext';

export default function EmptyDatasetState({ title = "No Dataset Selected", message = "Please upload or select an active dataset project to access this module." }) {
  const navigate = useNavigate();
  const { setActiveDatasetId, allDatasets } = useDataset();

  return (
    <div className="max-w-xl mx-auto my-12 p-8 bg-white border border-slate-200 rounded-2xl shadow-sm text-center">
      <div className="w-14 h-14 bg-brand-50 text-brand-600 rounded-2xl mx-auto flex items-center justify-center mb-4 shadow-inner">
        <Database className="w-7 h-7" />
      </div>
      <h3 className="text-lg font-bold text-slate-900 mb-2">{title}</h3>
      <p className="text-sm text-slate-600 mb-6">{message}</p>
      
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
        <button
          onClick={() => navigate('/')}
          className="w-full sm:w-auto flex items-center justify-center space-x-2 bg-brand-600 hover:bg-brand-700 text-white font-medium text-xs px-5 py-2.5 rounded-lg shadow-sm transition-all"
        >
          <Upload className="w-4 h-4" />
          <span>Upload or Choose Sample</span>
        </button>

        {allDatasets.length > 0 && (
          <button
            onClick={() => setActiveDatasetId(allDatasets[0].id)}
            className="w-full sm:w-auto flex items-center justify-center space-x-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-medium text-xs px-5 py-2.5 rounded-lg transition-colors"
          >
            <span>Open "{allDatasets[0].name}"</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
