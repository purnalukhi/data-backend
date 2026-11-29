import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Upload, 
  FileSpreadsheet, 
  Clipboard, 
  Database, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  Eye, 
  Loader2, 
  Sparkles,
  FileText
} from 'lucide-react';
import { datasetsApi } from '../services/api';
import { useDataset } from '../context/DatasetContext';

export default function DataInsertion() {
  const navigate = useNavigate();
  const { setActiveDatasetId, refreshSummary, activeDataset, preview } = useDataset();

  const [activeTab, setActiveTab] = useState('upload'); // 'upload' | 'paste' | 'sample'
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Paste Data tab state
  const [pasteName, setPasteName] = useState('Customer Analytics Cohort');
  const [pasteData, setPasteData] = useState(`customer_id,age,gender,annual_income,spending_score,loyalty_years\n101,28,Female,64000,78,3\n102,42,Male,82000,45,6\n103,35,Female,95000,88,4\n104,54,Male,48000,22,8\n105,23,Female,31000,65,1\n106,31,Male,71000,55,2\n107,46,Female,112000,90,7\n108,60,Male,52000,34,12\n109,29,Female,78000,82,3\n110,38,Male,88000,60,5`);
  const [pasteDelimiter, setPasteDelimiter] = useState(',');

  // Sample Dataset tab cards
  const sampleDatasets = [
    {
      id: 'iris',
      name: 'Iris Flower Dataset',
      task: 'Classification (Multi-Class)',
      rows: 150,
      cols: 5,
      desc: 'Classic botanical benchmark measuring sepal/petal dimensions across setosa, versicolor, and virginica species.'
    },
    {
      id: 'titanic',
      name: 'Titanic Passenger Survival',
      task: 'Classification (Imbalanced)',
      rows: 300,
      cols: 9,
      desc: 'Authentic passenger manifest with age, class, sex, fare, and survival indicators for demographic modeling.'
    },
    {
      id: 'wine',
      name: 'Wine Quality & Chemistry',
      task: 'Classification (3 Cultivars)',
      rows: 178,
      cols: 13,
      desc: 'Chemical profile of Italian wines including alcohol, flavonoids, color intensity, and proline content.'
    },
    {
      id: 'diabetes',
      name: 'Diabetes Disease Progression',
      task: 'Regression',
      rows: 442,
      cols: 11,
      desc: 'Patient diagnostic metrics (age, sex, BMI, blood serum measurements) predicting quantitative disease progression.'
    },
    {
      id: 'housing',
      name: 'California House Prices',
      task: 'Regression (Spatial/Economic)',
      rows: 1000,
      cols: 9,
      desc: 'Economic census blocks examining median income, rooms, population, and house values.'
    },
    {
      id: 'student_performance',
      name: 'Student Exam Performance',
      task: 'Multi-Factor Academic Analysis',
      rows: 250,
      cols: 9,
      desc: 'Demographic and study habit data examining math, reading, and writing scores with test prep impact.'
    }
  ];

  const fileInputRef = useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelected(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelected(e.target.files[0]);
    }
  };

  const handleFileSelected = async (file) => {
    setSelectedFile(file);
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await datasetsApi.upload(formData);
      setActiveDatasetId(res.data.dataset_id);
      await refreshSummary(res.data.dataset_id);
      setSuccessMsg(`Successfully ingested "${file.name}"!`);
    } catch (err) {
      setErrorMsg(err.message || 'File upload failed');
    } finally {
      setIsUploading(false);
    }
  };

  const handlePasteSubmit = async (e) => {
    e.preventDefault();
    if (!pasteData.trim()) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsUploading(true);

    try {
      const res = await datasetsApi.paste({
        name: pasteName,
        data: pasteData,
        delimiter: pasteDelimiter,
        has_header: true
      });
      setActiveDatasetId(res.data.dataset_id);
      await refreshSummary(res.data.dataset_id);
      setSuccessMsg(`Successfully created dataset "${pasteName}"!`);
    } catch (err) {
      setErrorMsg(err.message || 'Pasted data processing failed');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSelectSample = async (sampleId, sampleName) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsUploading(true);

    try {
      const res = await datasetsApi.sample(sampleId);
      setActiveDatasetId(res.data.dataset_id);
      await refreshSummary(res.data.dataset_id);
      setSuccessMsg(`Loaded sample project "${sampleName}"!`);
    } catch (err) {
      setErrorMsg(err.message || 'Sample dataset load failed');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Title & Subtitle banner */}
      <div className="bg-gradient-to-r from-brand-900 via-indigo-950 to-slate-900 rounded-3xl p-8 md:p-10 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-brand-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="max-w-2xl relative z-10 space-y-3">
          <div className="inline-flex items-center space-x-2 bg-brand-500/20 text-brand-300 border border-brand-500/30 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI-Powered Data Science Lifecycle</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-black tracking-tight text-white">
            Start Your Data Science Project
          </h1>
          <p className="text-slate-300 text-sm md:text-base leading-relaxed">
            Upload your dataset to begin exploring, cleaning, analyzing, testing hypotheses, and building machine learning models.
          </p>
        </div>
      </div>

      {/* Insertion Tab Navigation */}
      <div className="flex border-b border-slate-200 space-x-2">
        <button
          onClick={() => setActiveTab('upload')}
          className={`flex items-center space-x-2 pb-3 px-4 font-semibold text-sm border-b-2 transition-all ${
            activeTab === 'upload'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Upload className="w-4 h-4" />
          <span>Upload File</span>
        </button>

        <button
          onClick={() => setActiveTab('paste')}
          className={`flex items-center space-x-2 pb-3 px-4 font-semibold text-sm border-b-2 transition-all ${
            activeTab === 'paste'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Clipboard className="w-4 h-4" />
          <span>Paste Data</span>
        </button>

        <button
          onClick={() => setActiveTab('sample')}
          className={`flex items-center space-x-2 pb-3 px-4 font-semibold text-sm border-b-2 transition-all ${
            activeTab === 'sample'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>Sample Datasets</span>
        </button>
      </div>

      {/* Notification alerts */}
      {errorMsg && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center space-x-3 text-sm animate-shake">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl flex items-center justify-between text-sm">
          <div className="flex items-center space-x-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button
            onClick={() => navigate('/overview')}
            className="flex items-center space-x-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs px-3.5 py-1.5 rounded-lg transition-colors shadow-sm"
          >
            <span>Start Analysis</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* TAB 1: File Upload */}
      {activeTab === 'upload' && (
        <div className="space-y-4">
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-3xl p-12 text-center cursor-pointer transition-all ${
              dragActive 
                ? 'border-brand-500 bg-brand-50/50 scale-[1.005]' 
                : 'border-slate-300 hover:border-brand-400 bg-white hover:bg-slate-50/60'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls,.json,.jsonl,.tsv,.parquet,.txt"
              onChange={handleFileChange}
              className="hidden"
            />
            
            <div className="w-16 h-16 rounded-2xl bg-brand-50 text-brand-600 mx-auto flex items-center justify-center mb-4 shadow-inner">
              {isUploading ? (
                <Loader2 className="w-8 h-8 animate-spin" />
              ) : (
                <Upload className="w-8 h-8" />
              )}
            </div>

            <h3 className="text-lg font-bold text-slate-800 mb-1">
              {isUploading ? 'Ingesting and profiling dataset...' : 'Drag and drop your dataset file here'}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              or click to browse your local computer
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2 max-w-lg mx-auto">
              {['CSV (.csv)', 'Excel (.xlsx, .xls)', 'JSON (.json, .jsonl)', 'TSV (.tsv)', 'Parquet (.parquet)', 'Delimited TXT (.txt)'].map((fmt) => (
                <span key={fmt} className="bg-slate-100 text-slate-700 text-[11px] font-medium px-2.5 py-1 rounded-md border border-slate-200">
                  {fmt}
                </span>
              ))}
            </div>
            <p className="text-[11px] text-slate-400 mt-4">Up to 100 MB per file</p>
          </div>
        </div>
      )}

      {/* TAB 2: Paste Data */}
      {activeTab === 'paste' && (
        <form onSubmit={handlePasteSubmit} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Project / Dataset Name</label>
              <input
                type="text"
                value={pasteName}
                onChange={(e) => setPasteName(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-500 focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Delimiter</label>
              <select
                value={pasteDelimiter}
                onChange={(e) => setPasteDelimiter(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-500 focus:outline-none"
              >
                <option value=",">Comma (,)</option>
                <option value="&#9;">Tab (\t)</option>
                <option value=";">Semicolon (;)</option>
                <option value="|">Pipe (|)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Paste CSV / Tabular Text Content</label>
            <textarea
              rows={8}
              value={pasteData}
              onChange={(e) => setPasteData(e.target.value)}
              className="w-full font-mono text-xs border border-slate-300 rounded-lg p-3 focus:ring-2 focus:ring-brand-500 focus:outline-none leading-relaxed"
              placeholder="col1,col2,col3&#10;val1,val2,val3"
              required
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isUploading}
              className="flex items-center space-x-2 bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs px-5 py-2.5 rounded-lg shadow-sm transition-colors disabled:opacity-50"
            >
              {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Clipboard className="w-4 h-4" />}
              <span>Create Dataset from Paste</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 3: Sample Datasets */}
      {activeTab === 'sample' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sampleDatasets.map((sample) => (
            <div
              key={sample.id}
              className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-brand-500 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-brand-600 bg-brand-50 px-2 py-0.5 rounded-full border border-brand-100 uppercase">
                    {sample.task}
                  </span>
                  <span className="text-[11px] text-slate-400 font-medium">
                    {sample.rows} rows &bull; {sample.cols} cols
                  </span>
                </div>
                <h4 className="font-bold text-slate-900 text-sm">{sample.name}</h4>
                <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                  {sample.desc}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 mt-4">
                <button
                  onClick={() => handleSelectSample(sample.id, sample.name)}
                  disabled={isUploading}
                  className="w-full flex items-center justify-center space-x-2 bg-slate-100 hover:bg-brand-600 hover:text-white text-slate-700 font-semibold text-xs py-2 rounded-lg transition-all disabled:opacity-50"
                >
                  <span>Load This Dataset</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* After Upload / Active Dataset Preview Section */}
      {activeDataset && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-lg font-bold text-slate-900">{activeDataset.name}</h2>
                <span className="bg-emerald-100 text-emerald-800 text-[11px] font-semibold px-2 py-0.5 rounded-full">
                  Active Project
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Ingested as {activeDataset.source_type} &bull; Memory Footprint: {activeDataset.memory_usage_formatted}
              </p>
            </div>

            {/* Primary Actions */}
            <div className="flex items-center space-x-3 w-full sm:w-auto">
              <button
                onClick={() => {
                  const elem = document.getElementById('preview-table-section');
                  elem?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="flex-1 sm:flex-none flex items-center justify-center space-x-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-4 py-2 rounded-lg transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>View Dataset</span>
              </button>

              <button
                onClick={() => navigate('/overview')}
                className="flex-1 sm:flex-none flex items-center justify-center space-x-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold px-5 py-2 rounded-lg shadow-sm transition-all"
              >
                <span>Start Analysis</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Total Rows</div>
              <div className="text-2xl font-black text-slate-900 mt-1">{activeDataset.row_count.toLocaleString()}</div>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Total Columns</div>
              <div className="text-2xl font-black text-slate-900 mt-1">{activeDataset.column_count}</div>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Numerical Cols</div>
              <div className="text-2xl font-black text-indigo-600 mt-1">{activeDataset.numerical_columns?.length || 0}</div>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Categorical Cols</div>
              <div className="text-2xl font-black text-purple-600 mt-1">{activeDataset.categorical_columns?.length || 0}</div>
            </div>
          </div>

          {/* Column Dtypes Bar */}
          <div>
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Detected Column Types</h4>
            <div className="flex flex-wrap gap-2">
              {activeDataset.columns_info?.map((col) => (
                <div key={col.name} className="flex items-center space-x-1.5 bg-slate-100 border border-slate-200 text-slate-800 text-xs px-2.5 py-1 rounded-lg">
                  <span className="font-semibold">{col.name}</span>
                  <span className="text-[10px] text-slate-500 bg-white px-1.5 py-0.5 rounded border border-slate-200 font-mono">
                    {col.dtype}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 10 Records Preview Table */}
          <div id="preview-table-section" className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Preview (First 10 Records)</h4>
              <span className="text-xs text-slate-400">Total: {activeDataset.row_count} records</span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 max-h-80">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-semibold sticky top-0 border-b border-slate-200">
                    <th className="p-2.5 w-12 text-center text-slate-400">#</th>
                    {preview?.summary?.columns_info?.map((col) => (
                      <th key={col.name} className="p-2.5 whitespace-nowrap">
                        {col.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {preview?.head?.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 font-mono text-[11px]">
                      <td className="p-2.5 text-center text-slate-400 select-none">{idx + 1}</td>
                      {preview.summary.columns_info.map((col) => (
                        <td key={col.name} className="p-2.5 whitespace-nowrap text-slate-800">
                          {row[col.name] !== null && row[col.name] !== undefined ? String(row[col.name]) : (
                            <span className="text-amber-500 font-sans italic text-[10px]">null</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
