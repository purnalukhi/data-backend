import React, { useState, useEffect } from 'react';
import { 
  Wrench, 
  RotateCcw, 
  Undo2, 
  CheckCircle2, 
  AlertCircle, 
  Eye, 
  Download, 
  ArrowRight, 
  Trash2, 
  Filter, 
  Sliders, 
  Type, 
  Sparkles,
  Layers,
  History,
  FileSpreadsheet
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { useWorkflow } from '../context/WorkflowContext';
import { cleaningApi, datasetsApi } from '../services/api';
import EmptyDatasetState from '../components/common/EmptyDatasetState';

export default function DataCleaning() {
  const { activeDatasetId, activeDataset, refreshSummary } = useDataset();
  const { markStage } = useWorkflow();

  const [activeTab, setActiveTab] = useState('imputation'); // 'imputation' | 'duplicates' | 'types' | 'outliers' | 'text' | 'scaling' | 'binning'
  const [historyList, setHistoryList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);

  // Preview Modal State
  const [previewData, setPreviewData] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [pendingOperation, setPendingOperation] = useState(null);

  // Form States
  // 1. Imputation
  const [selectedCols, setSelectedCols] = useState([]);
  const [imputeMethod, setImputeMethod] = useState('median');
  const [constantVal, setConstantVal] = useState('');
  // Missing drop
  const [dropTarget, setDropTarget] = useState('rows');
  const [missingThreshold, setMissingThreshold] = useState(50);

  // 2. Duplicates
  const [dupSubsetCols, setDupSubsetCols] = useState([]);
  const [dupKeep, setDupKeep] = useState('first');

  // 3. Type Conversion
  const [convertCol, setConvertCol] = useState('');
  const [convertTargetType, setConvertTargetType] = useState('float');
  const [datetimeFmt, setDatetimeFmt] = useState('');

  // 4. Outliers
  const [outlierCols, setOutlierCols] = useState([]);
  const [outlierMethod, setOutlierMethod] = useState('iqr');
  const [outlierAction, setOutlierAction] = useState('cap');
  const [outlierThreshold, setOutlierThreshold] = useState(1.5);

  // 5. Text Cleaning
  const [textCols, setTextCols] = useState([]);
  const [textOps, setTextOps] = useState(['trim']);
  const [replaceFrom, setReplaceFrom] = useState('');
  const [replaceTo, setReplaceTo] = useState('');

  // 6. Scaling & Binning
  const [scaleCols, setScaleCols] = useState([]);
  const [scaleMethod, setScaleMethod] = useState('standard');
  const [binCol, setBinCol] = useState('');
  const [binCount, setBinCount] = useState(4);

  const fetchHistory = async () => {
    if (!activeDatasetId) return;
    try {
      const res = await cleaningApi.history(activeDatasetId);
      setHistoryList(res.data.history || []);
      if (res.data.history?.length > 0) {
        markStage('cleaning', 'Completed');
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (activeDatasetId) {
      fetchHistory();
      if (activeDataset) {
        // Pre-select defaults
        if (activeDataset.numerical_columns?.length > 0) {
          setSelectedCols([activeDataset.numerical_columns[0]]);
          setOutlierCols([activeDataset.numerical_columns[0]]);
          setScaleCols([activeDataset.numerical_columns[0]]);
          setBinCol(activeDataset.numerical_columns[0]);
        }
        if (activeDataset.categorical_columns?.length > 0) {
          setTextCols([activeDataset.categorical_columns[0]]);
        }
        if (activeDataset.columns_info?.length > 0) {
          setConvertCol(activeDataset.columns_info[0].name);
        }
      }
    }
  }, [activeDatasetId]);

  const handleRequestPreview = async (opType, config) => {
    setPreviewLoading(true);
    setErrorMessage(null);
    setPendingOperation({ opType, config });
    try {
      const res = await cleaningApi.preview(activeDatasetId, {
        operation_type: opType,
        config: config
      });
      setPreviewData(res.data);
    } catch (err) {
      setErrorMessage(err.message || 'Failed to generate preview');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleApplyPending = async () => {
    if (!pendingOperation) return;
    setLoading(true);
    setErrorMessage(null);
    try {
      await cleaningApi.apply(activeDatasetId, {
        operation_type: pendingOperation.opType,
        config: pendingOperation.config
      });
      setMessage('Transformation applied successfully!');
      setPreviewData(null);
      setPendingOperation(null);
      await refreshSummary(activeDatasetId);
      await fetchHistory();
    } catch (err) {
      setErrorMessage(err.message || 'Failed to apply transformation');
    } finally {
      setLoading(false);
    }
  };

  const handleUndo = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      await cleaningApi.undo(activeDatasetId);
      setMessage('Previous operation undone.');
      await refreshSummary(activeDatasetId);
      await fetchHistory();
    } catch (err) {
      setErrorMessage(err.message || 'Undo failed');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    if (!window.confirm('Reset dataset back to its original uploaded state? This will undo all cleanings.')) return;
    setLoading(true);
    setErrorMessage(null);
    try {
      await cleaningApi.reset(activeDatasetId);
      setMessage('Dataset reset to original baseline.');
      await refreshSummary(activeDatasetId);
      await fetchHistory();
    } catch (err) {
      setErrorMessage(err.message || 'Reset failed');
    } finally {
      setLoading(false);
    }
  };

  if (!activeDatasetId || !activeDataset) {
    return <EmptyDatasetState title="No Dataset Selected" message="Upload a dataset first to begin data cleaning." />;
  }

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Data Cleaning Workspace</h1>
            <span className="text-xs bg-brand-50 text-brand-700 border border-brand-200 px-2.5 py-0.5 rounded-full font-semibold">
              {activeDataset.name}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Visual non-destructive data preprocessing pipelines with real-time preview and full undo stack.
          </p>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center space-x-2">
          <button
            onClick={handleUndo}
            disabled={loading || historyList.length === 0}
            className="flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-3 py-1.5 rounded-lg disabled:opacity-40 transition-colors shadow-sm"
            title="Undo last step"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>Undo Step</span>
          </button>

          <button
            onClick={handleReset}
            disabled={loading || historyList.length === 0}
            className="flex items-center space-x-1.5 bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-700 text-xs font-semibold px-3 py-1.5 rounded-lg disabled:opacity-40 transition-colors shadow-sm"
            title="Reset to Original"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Baseline</span>
          </button>

          <a
            href={datasetsApi.downloadUrl(activeDatasetId, 'csv')}
            target="_blank"
            rel="noreferrer"
            className="flex items-center space-x-1.5 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-sm transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Clean CSV</span>
          </a>
        </div>
      </div>

      {/* Notifications */}
      {message && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{message}</span>
          </div>
          <button onClick={() => setMessage(null)} className="text-emerald-700 font-bold">&times;</button>
        </div>
      )}
      {errorMessage && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-red-600" />
            <span>{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage(null)} className="text-red-700 font-bold">&times;</button>
        </div>
      )}

      {/* Operation Tabs Navigation */}
      <div className="flex border-b border-slate-200 overflow-x-auto space-x-1">
        {[
          { id: 'imputation', label: 'Missing Values' },
          { id: 'duplicates', label: 'Duplicate Removal' },
          { id: 'types', label: 'Data Type Conversion' },
          { id: 'outliers', label: 'Outlier Treatment' },
          { id: 'text', label: 'Text Cleaning' },
          { id: 'scaling', label: 'Feature Scaling' },
          { id: 'binning', label: 'Numeric Binning' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`whitespace-nowrap px-4 py-2.5 text-xs font-bold border-b-2 transition-all ${
              activeTab === tab.id
                ? 'border-brand-600 text-brand-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Operation Panel Body */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
          
          {/* TAB 1: Missing Value Imputation */}
          {activeTab === 'imputation' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Missing Value Treatment</h3>
                <p className="text-xs text-slate-500">
                  Current missing cells: <strong>{activeDataset.missing_cells_total}</strong> ({activeDataset.missing_cells_percentage}%)
                </p>
              </div>

              <div className="space-y-3">
                <label className="block text-xs font-semibold text-slate-700">Target Columns</label>
                <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2 border border-slate-200 rounded-lg bg-slate-50">
                  {activeDataset.columns_info?.map((c) => (
                    <button
                      type="button"
                      key={c.name}
                      onClick={() => {
                        if (selectedCols.includes(c.name)) {
                          setSelectedCols(selectedCols.filter(col => col !== c.name));
                        } else {
                          setSelectedCols([...selectedCols, c.name]);
                        }
                      }}
                      className={`text-xs px-2.5 py-1 rounded-md font-medium border transition-colors ${
                        selectedCols.includes(c.name)
                          ? 'bg-brand-600 text-white border-brand-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {c.name} {c.missing_count > 0 && <span className="text-[10px] opacity-75">({c.missing_count})</span>}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Imputation Strategy</label>
                  <select
                    value={imputeMethod}
                    onChange={(e) => setImputeMethod(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-lg p-2.5 focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  >
                    <option value="median">Median (Recommended for Numeric / Skewed)</option>
                    <option value="mean">Mean (Parametric Numeric)</option>
                    <option value="mode">Mode (Most Frequent / Categorical)</option>
                    <option value="constant">Constant Custom Value</option>
                    <option value="ffill">Forward Fill (Time-Series)</option>
                    <option value="bfill">Backward Fill (Time-Series)</option>
                  </select>
                </div>

                {imputeMethod === 'constant' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Constant Value</label>
                    <input
                      type="text"
                      placeholder="e.g. 0 or Unknown"
                      value={constantVal}
                      onChange={(e) => setConstantVal(e.target.value)}
                      className="w-full text-xs border border-slate-200 rounded-lg p-2.5 focus:ring-2 focus:ring-brand-500 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div className="pt-2 flex justify-between items-center border-t border-slate-100">
                <span className="text-[11px] text-slate-500">
                  Selected: {selectedCols.length} column(s)
                </span>
                <button
                  onClick={() => handleRequestPreview('imputation', {
                    columns: selectedCols,
                    method: imputeMethod,
                    constant_value: constantVal
                  })}
                  disabled={selectedCols.length === 0}
                  className="flex items-center space-x-1.5 bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs px-4 py-2 rounded-lg disabled:opacity-50 transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview Imputation</span>
                </button>
              </div>

              {/* Sub-section: Drop Missing Rows or Columns */}
              <div className="mt-6 pt-6 border-t border-slate-200 space-y-3">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Alternative: Drop Missing Rows or Columns</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Drop Target</label>
                    <select
                      value={dropTarget}
                      onChange={(e) => setDropTarget(e.target.value)}
                      className="w-full text-xs border border-slate-200 rounded-lg p-2 focus:ring-2 focus:ring-brand-500 focus:outline-none"
                    >
                      <option value="rows">Drop Rows Containing Missing Values</option>
                      <option value="columns">Drop Columns Exceeding Missing %</option>
                    </select>
                  </div>
                  {dropTarget === 'columns' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Threshold (%)</label>
                      <input
                        type="number"
                        min="1"
                        max="100"
                        value={missingThreshold}
                        onChange={(e) => setMissingThreshold(e.target.value)}
                        className="w-full text-xs border border-slate-200 rounded-lg p-2 focus:ring-2 focus:ring-brand-500 focus:outline-none"
                      />
                    </div>
                  )}
                </div>
                <div className="flex justify-end">
                  <button
                    onClick={() => handleRequestPreview('missing_removal', {
                      target: dropTarget,
                      columns: selectedCols.length > 0 ? selectedCols : null,
                      threshold_percentage: missingThreshold
                    })}
                    className="flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs px-4 py-2 rounded-lg transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview Drop Missing</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Duplicate Removal */}
          {activeTab === 'duplicates' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Duplicate Record Removal</h3>
                <p className="text-xs text-slate-500">
                  Exact duplicates currently detected: <strong>{activeDataset.duplicate_rows_count}</strong> ({activeDataset.duplicate_rows_percentage}%)
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Keep Occurrence</label>
                  <select
                    value={dupKeep}
                    onChange={(e) => setDupKeep(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-lg p-2.5 focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  >
                    <option value="first">Keep First Occurrence</option>
                    <option value="last">Keep Last Occurrence</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-slate-100">
                <button
                  onClick={() => handleRequestPreview('duplicates', {
                    subset_columns: dupSubsetCols.length > 0 ? dupSubsetCols : null,
                    keep: dupKeep
                  })}
                  className="flex items-center space-x-1.5 bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs px-4 py-2 rounded-lg transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview Duplicate Removal</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: Data Type Conversion */}
          {activeTab === 'types' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Explicit Type Casting</h3>
                <p className="text-xs text-slate-500">Convert column data structures with validation and fallback protection.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Select Column</label>
                  <select
                    value={convertCol}
                    onChange={(e) => setConvertCol(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-lg p-2.5 focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  >
                    {activeDataset.columns_info?.map((c) => (
                      <option key={c.name} value={c.name}>{c.name} ({c.dtype})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Target Type</label>
                  <select
                    value={convertTargetType}
                    onChange={(e) => setConvertTargetType(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-lg p-2.5 focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  >
                    <option value="float">Float (Floating-Point Numeric)</option>
                    <option value="int">Integer (Whole Numbers)</option>
                    <option value="string">String (Text)</option>
                    <option value="datetime">Datetime (Date / Time Stamp)</option>
                    <option value="category">Categorical (Discrete Factor)</option>
                    <option value="boolean">Boolean (True / False)</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-slate-100">
                <button
                  onClick={() => handleRequestPreview('type_conversion', {
                    column: convertCol,
                    target_type: convertTargetType,
                    datetime_format: datetimeFmt || null
                  })}
                  disabled={!convertCol}
                  className="flex items-center space-x-1.5 bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs px-4 py-2 rounded-lg transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview Type Conversion</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: Outlier Treatment */}
          {activeTab === 'outliers' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Outlier Detection & Treatment</h3>
                <p className="text-xs text-slate-500">Apply non-destructive Winsorization capping or removal based on statistical bounds.</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Numeric Columns</label>
                <div className="flex flex-wrap gap-1.5 p-2 border border-slate-200 rounded-lg bg-slate-50">
                  {activeDataset.numerical_columns?.map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => {
                        if (outlierCols.includes(c)) setOutlierCols(outlierCols.filter(col => col !== c));
                        else setOutlierCols([...outlierCols, c]);
                      }}
                      className={`text-xs px-2.5 py-1 rounded-md font-medium border transition-colors ${
                        outlierCols.includes(c)
                          ? 'bg-brand-600 text-white border-brand-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Detection Method</label>
                  <select
                    value={outlierMethod}
                    onChange={(e) => setOutlierMethod(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-lg p-2 focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  >
                    <option value="iqr">Interquartile Range (IQR)</option>
                    <option value="zscore">Z-Score (Standard Deviations)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Action</label>
                  <select
                    value={outlierAction}
                    onChange={(e) => setOutlierAction(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-lg p-2 focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  >
                    <option value="cap">Cap / Winsorize to Bounds</option>
                    <option value="remove">Remove Outlier Records</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Threshold Multiplier</label>
                  <input
                    type="number"
                    step="0.1"
                    value={outlierThreshold}
                    onChange={(e) => setOutlierThreshold(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-lg p-2 focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-slate-100">
                <button
                  onClick={() => handleRequestPreview('outliers', {
                    columns: outlierCols,
                    method: outlierMethod,
                    action: outlierAction,
                    threshold: Number(outlierThreshold)
                  })}
                  disabled={outlierCols.length === 0}
                  className="flex items-center space-x-1.5 bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs px-4 py-2 rounded-lg transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview Outlier Treatment</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 5: Text Cleaning */}
          {activeTab === 'text' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Text & Categorical Standardization</h3>
                <p className="text-xs text-slate-500">Normalize case, strip whitespace, and sanitize categorical strings.</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Categorical Columns</label>
                <div className="flex flex-wrap gap-1.5 p-2 border border-slate-200 rounded-lg bg-slate-50">
                  {activeDataset.categorical_columns?.map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => {
                        if (textCols.includes(c)) setTextCols(textCols.filter(col => col !== c));
                        else setTextCols([...textCols, c]);
                      }}
                      className={`text-xs px-2.5 py-1 rounded-md font-medium border transition-colors ${
                        textCols.includes(c)
                          ? 'bg-brand-600 text-white border-brand-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'trim', label: 'Trim Whitespace' },
                  { id: 'lowercase', label: 'Lowercase' },
                  { id: 'uppercase', label: 'Uppercase' },
                  { id: 'titlecase', label: 'Title Case' },
                  { id: 'remove_special_chars', label: 'Remove Special Chars' },
                ].map((op) => (
                  <button
                    type="button"
                    key={op.id}
                    onClick={() => {
                      if (textOps.includes(op.id)) setTextOps(textOps.filter(o => o !== op.id));
                      else setTextOps([...textOps, op.id]);
                    }}
                    className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition-colors ${
                      textOps.includes(op.id)
                        ? 'bg-brand-50 border-brand-300 text-brand-700 font-semibold'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {op.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Replace Value (Optional)</label>
                  <input
                    type="text"
                    placeholder="Find string..."
                    value={replaceFrom}
                    onChange={(e) => setReplaceFrom(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-lg p-2 focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Replace With</label>
                  <input
                    type="text"
                    placeholder="Replace with..."
                    value={replaceTo}
                    onChange={(e) => setReplaceTo(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-lg p-2 focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-slate-100">
                <button
                  onClick={() => handleRequestPreview('text_cleaning', {
                    columns: textCols,
                    operations: textOps,
                    replace_from: replaceFrom || null,
                    replace_to: replaceTo
                  })}
                  disabled={textCols.length === 0}
                  className="flex items-center space-x-1.5 bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs px-4 py-2 rounded-lg transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview Text Cleaning</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 6: Feature Scaling */}
          {activeTab === 'scaling' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Numerical Feature Scaling</h3>
                <p className="text-xs text-slate-500">Transform scale to ensure zero-mean unit variance or bound within [0, 1].</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Numeric Columns</label>
                <div className="flex flex-wrap gap-1.5 p-2 border border-slate-200 rounded-lg bg-slate-50">
                  {activeDataset.numerical_columns?.map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => {
                        if (scaleCols.includes(c)) setScaleCols(scaleCols.filter(col => col !== c));
                        else setScaleCols([...scaleCols, c]);
                      }}
                      className={`text-xs px-2.5 py-1 rounded-md font-medium border transition-colors ${
                        scaleCols.includes(c)
                          ? 'bg-brand-600 text-white border-brand-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Scaling Strategy</label>
                <select
                  value={scaleMethod}
                  onChange={(e) => setScaleMethod(e.target.value)}
                  className="w-full text-xs border border-slate-200 rounded-lg p-2.5 focus:ring-2 focus:ring-brand-500 focus:outline-none"
                >
                  <option value="standard">Standard Scaling (Z-score: mean=0, std=1)</option>
                  <option value="minmax">Min-Max Normalization (Bounded in [0, 1])</option>
                  <option value="robust">Robust Scaling (Median & IQR for Outliers)</option>
                </select>
              </div>

              <div className="flex justify-end pt-4 border-t border-slate-100">
                <button
                  onClick={() => handleRequestPreview('scaling', {
                    columns: scaleCols,
                    method: scaleMethod
                  })}
                  disabled={scaleCols.length === 0}
                  className="flex items-center space-x-1.5 bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs px-4 py-2 rounded-lg transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview Scaling</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 7: Binning */}
          {activeTab === 'binning' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Numerical Discretization / Binning</h3>
                <p className="text-xs text-slate-500">Group continuous values into quantile bins.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Select Numeric Column</label>
                  <select
                    value={binCol}
                    onChange={(e) => setBinCol(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-lg p-2.5 focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  >
                    {activeDataset.numerical_columns?.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Number of Quantile Bins</label>
                  <input
                    type="number"
                    min="2"
                    max="10"
                    value={binCount}
                    onChange={(e) => setBinCount(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-lg p-2.5 focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-slate-100">
                <button
                  onClick={() => handleRequestPreview('binning', {
                    column: binCol,
                    bins: Number(binCount)
                  })}
                  disabled={!binCol}
                  className="flex items-center space-x-1.5 bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs px-4 py-2 rounded-lg transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview Quantile Binning</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Transformation History Timeline */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <History className="w-4 h-4 text-brand-600" />
              <h3 className="font-bold text-slate-900 text-sm">Transformation History</h3>
            </div>
            <span className="text-[11px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
              {historyList.length} steps
            </span>
          </div>

          {historyList.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400 bg-slate-50 rounded-xl">
              No cleaning transformations applied yet. Dataset is currently in original uploaded condition.
            </div>
          ) : (
            <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
              {historyList.map((step) => (
                <div key={step.step_number} className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 text-[11px]">
                      Step #{step.step_number} &bull; <code className="text-brand-700 bg-brand-50 px-1.5 py-0.5 rounded">{step.action_type}</code>
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(step.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-slate-600 text-[11px] leading-relaxed">{step.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Interactive Transformation Preview Modal */}
      {previewData && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-6 space-y-5 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Transformation Preview</h3>
                <p className="text-xs text-slate-600 mt-0.5">{previewData.explanation}</p>
              </div>
              <button
                onClick={() => setPreviewData(null)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold"
              >
                &times;
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="font-semibold text-slate-500 uppercase text-[10px]">Estimated Affected Rows</span>
                <div className="text-xl font-black text-slate-900 mt-1">{previewData.affected_rows}</div>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="font-semibold text-slate-500 uppercase text-[10px]">Affected Columns</span>
                <div className="text-xs font-bold text-brand-700 mt-1 truncate">
                  {previewData.affected_columns?.join(', ') || 'All'}
                </div>
              </div>
            </div>

            {/* Before vs After Tables */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Before */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-slate-500 uppercase">Original Values (Before)</span>
                <div className="overflow-x-auto rounded-xl border border-slate-200 max-h-56">
                  <table className="w-full text-left text-[11px] border-collapse">
                    <tbody className="divide-y divide-slate-100 font-mono">
                      {previewData.before_preview?.map((r, i) => (
                        <tr key={i} className="hover:bg-slate-50">
                          {Object.values(r).map((v, vi) => (
                            <td key={vi} className="p-2 whitespace-nowrap text-slate-700">
                              {v !== null ? String(v) : <span className="text-amber-500 italic">null</span>}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* After */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-brand-600 uppercase">Transformed Values (After)</span>
                <div className="overflow-x-auto rounded-xl border border-brand-200 bg-brand-50/20 max-h-56">
                  <table className="w-full text-left text-[11px] border-collapse">
                    <tbody className="divide-y divide-brand-100/60 font-mono">
                      {previewData.after_preview?.map((r, i) => (
                        <tr key={i} className="hover:bg-brand-50/50">
                          {Object.values(r).map((v, vi) => (
                            <td key={vi} className="p-2 whitespace-nowrap text-brand-900 font-semibold">
                              {v !== null ? String(v) : <span className="text-amber-500 italic">null</span>}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex justify-end space-x-3 pt-3 border-t border-slate-100">
              <button
                onClick={() => setPreviewData(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleApplyPending}
                disabled={loading}
                className="flex items-center space-x-1.5 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-5 py-2 rounded-lg shadow-sm transition-all"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Apply Transformation</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
