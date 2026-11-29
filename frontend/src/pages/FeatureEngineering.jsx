import React, { useState } from 'react';
import { 
  Sliders, 
  Plus, 
  Calendar, 
  Tags, 
  Trash2, 
  Edit3, 
  CheckCircle2, 
  AlertCircle, 
  Loader2,
  HelpCircle
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { useWorkflow } from '../context/WorkflowContext';
import { featuresApi } from '../services/api';
import EmptyDatasetState from '../components/common/EmptyDatasetState';

export default function FeatureEngineering() {
  const { activeDatasetId, activeDataset, refreshSummary } = useDataset();
  const { markStage } = useWorkflow();

  const [activeTab, setActiveTab] = useState('math'); // 'math' | 'date' | 'encode' | 'columns'
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  // Form states
  // 1. Math Derived
  const [newColName, setNewColName] = useState('total_score');
  const [mathExpr, setMathExpr] = useState('');

  // 2. Date Extraction
  const [dateCol, setDateCol] = useState('');
  const [dateParts, setDateParts] = useState(['year', 'month', 'day']);

  // 3. Categorical Encoding
  const [encodeCol, setEncodeCol] = useState('');
  const [encodeMethod, setEncodeMethod] = useState('one_hot');

  // 4. Drop / Rename
  const [dropCols, setDropCols] = useState([]);
  const [renameTarget, setRenameTarget] = useState('');
  const [renameNew, setRenameNew] = useState('');

  if (!activeDatasetId || !activeDataset) {
    return <EmptyDatasetState title="No Dataset" message="Upload a dataset first to engineer features." />;
  }

  const handleCreateDerived = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await featuresApi.create(activeDatasetId, {
        new_column_name: newColName,
        expression: mathExpr,
      });
      setSuccessMsg(res.data.message);
      await refreshSummary(activeDatasetId);
      markStage('feature_eng', 'Completed');
      setMathExpr('');
    } catch (err) {
      setErrorMsg(err.message || 'Feature derivation failed');
    } finally {
      setLoading(false);
    }
  };

  const handleExtractDate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await featuresApi.extractDate(activeDatasetId, {
        column: dateCol,
        features: dateParts,
      });
      setSuccessMsg(res.data.message);
      await refreshSummary(activeDatasetId);
      markStage('feature_eng', 'Completed');
    } catch (err) {
      setErrorMsg(err.message || 'Date feature extraction failed');
    } finally {
      setLoading(false);
    }
  };

  const handleEncode = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await featuresApi.encode(activeDatasetId, {
        column: encodeCol,
        method: encodeMethod,
      });
      setSuccessMsg(res.data.message);
      await refreshSummary(activeDatasetId);
      markStage('feature_eng', 'Completed');
    } catch (err) {
      setErrorMsg(err.message || 'Encoding failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDropColumns = async () => {
    if (dropCols.length === 0) return;
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await featuresApi.columns(activeDatasetId, {
        operation: 'drop',
        columns: dropCols,
      });
      setSuccessMsg(res.data.message);
      setDropCols([]);
      await refreshSummary(activeDatasetId);
      markStage('feature_eng', 'Completed');
    } catch (err) {
      setErrorMsg(err.message || 'Drop columns failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRenameColumn = async (e) => {
    e.preventDefault();
    if (!renameTarget || !renameNew) return;
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await featuresApi.columns(activeDatasetId, {
        operation: 'rename',
        rename_mapping: { [renameTarget]: renameNew },
      });
      setSuccessMsg(res.data.message);
      setRenameNew('');
      await refreshSummary(activeDatasetId);
      markStage('feature_eng', 'Completed');
    } catch (err) {
      setErrorMsg(err.message || 'Rename failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Feature Engineering Workspace</h1>
            <span className="text-xs bg-brand-50 text-brand-700 border border-brand-200 px-2.5 py-0.5 rounded-full font-semibold">
              {activeDataset.name}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Generate derived mathematical features with safe AST parsing, extract temporal dimensions, and encode factors.
          </p>
        </div>
      </div>

      {/* Notifications */}
      {successMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="font-bold">&times;</button>
        </div>
      )}
      {errorMsg && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-red-600" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg(null)} className="font-bold">&times;</button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-200 space-x-2">
        <button
          onClick={() => setActiveTab('math')}
          className={`flex items-center space-x-1.5 pb-2.5 px-4 font-bold text-xs border-b-2 transition-all ${
            activeTab === 'math' ? 'border-brand-600 text-brand-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Mathematical Derived Features</span>
        </button>

        <button
          onClick={() => setActiveTab('date')}
          className={`flex items-center space-x-1.5 pb-2.5 px-4 font-bold text-xs border-b-2 transition-all ${
            activeTab === 'date' ? 'border-brand-600 text-brand-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>Datetime Decomposition</span>
        </button>

        <button
          onClick={() => setActiveTab('encode')}
          className={`flex items-center space-x-1.5 pb-2.5 px-4 font-bold text-xs border-b-2 transition-all ${
            activeTab === 'encode' ? 'border-brand-600 text-brand-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Tags className="w-3.5 h-3.5" />
          <span>Categorical Encoding</span>
        </button>

        <button
          onClick={() => setActiveTab('columns')}
          className={`flex items-center space-x-1.5 pb-2.5 px-4 font-bold text-xs border-b-2 transition-all ${
            activeTab === 'columns' ? 'border-brand-600 text-brand-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Drop & Rename Columns</span>
        </button>
      </div>

      {/* TAB 1: Math Formula Derived Features */}
      {activeTab === 'math' && (
        <form onSubmit={handleCreateDerived} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Safe Mathematical Expression Formula</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Build derived features using column names and safe math functions (e.g. <code>log(x)</code>, <code>sqrt(x)</code>, <code>abs(x)</code>, <code>col_a + col_b</code>).
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">New Feature Name</label>
              <input
                type="text"
                value={newColName}
                onChange={(e) => setNewColName(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-brand-500 focus:outline-none font-medium"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mathematical Formula Expression</label>
              <input
                type="text"
                placeholder="e.g. col_a + col_b * 2 or log(col_c)"
                value={mathExpr}
                onChange={(e) => setMathExpr(e.target.value)}
                className="w-full text-xs font-mono border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-brand-500 focus:outline-none"
                required
              />
            </div>
          </div>

          {/* Quick variable helper buttons */}
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
              Available Columns (Click to insert):
            </span>
            <div className="flex flex-wrap gap-1.5">
              {activeDataset.columns_info?.map((c) => (
                <button
                  type="button"
                  key={c.name}
                  onClick={() => setMathExpr(prev => prev ? `${prev} + ${c.name}` : c.name)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono text-[11px] px-2 py-0.5 rounded border border-slate-200 transition-colors"
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-slate-100">
            <button
              type="submit"
              disabled={loading || !mathExpr}
              className="flex items-center space-x-1.5 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-5 py-2.5 rounded-lg shadow-sm transition-all disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>Create Derived Feature</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: Datetime Extraction */}
      {activeTab === 'date' && (
        <form onSubmit={handleExtractDate} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Temporal Feature Decomposition</h3>
            <p className="text-xs text-slate-500">Extract date components (Year, Month, Day, Day of Week, Weekend Flag).</p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Select Date Column</label>
            <select
              value={dateCol}
              onChange={(e) => setDateCol(e.target.value)}
              className="w-full md:w-96 text-xs border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-brand-500 focus:outline-none"
              required
            >
              <option value="">-- Choose Column --</option>
              {activeDataset.columns_info?.map((c) => (
                <option key={c.name} value={c.name}>{c.name} ({c.dtype})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Features to Extract</label>
            <div className="flex flex-wrap gap-2">
              {['year', 'month', 'day', 'dayofweek', 'is_weekend', 'quarter'].map((part) => (
                <button
                  type="button"
                  key={part}
                  onClick={() => {
                    if (dateParts.includes(part)) setDateParts(dateParts.filter(p => p !== part));
                    else setDateParts([...dateParts, part]);
                  }}
                  className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition-colors ${
                    dateParts.includes(part)
                      ? 'bg-brand-50 border-brand-400 text-brand-700 font-bold'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {part}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-slate-100">
            <button
              type="submit"
              disabled={loading || !dateCol || dateParts.length === 0}
              className="flex items-center space-x-1.5 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-5 py-2.5 rounded-lg shadow-sm transition-all disabled:opacity-50"
            >
              <Calendar className="w-4 h-4" />
              <span>Extract Date Features</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 3: Categorical Encoding */}
      {activeTab === 'encode' && (
        <form onSubmit={handleEncode} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Categorical Feature Encoding</h3>
            <p className="text-xs text-slate-500">Transform non-numeric string labels into numeric matrices.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Categorical Column</label>
              <select
                value={encodeCol}
                onChange={(e) => setEncodeCol(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-brand-500 focus:outline-none"
                required
              >
                <option value="">-- Choose Column --</option>
                {activeDataset.categorical_columns?.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Encoding Method</label>
              <select
                value={encodeMethod}
                onChange={(e) => setEncodeMethod(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-brand-500 focus:outline-none"
              >
                <option value="one_hot">One-Hot Encoding (Dummy Variables)</option>
                <option value="label">Label Encoding (Ordinal Integers)</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-slate-100">
            <button
              type="submit"
              disabled={loading || !encodeCol}
              className="flex items-center space-x-1.5 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-5 py-2.5 rounded-lg shadow-sm transition-all disabled:opacity-50"
            >
              <Tags className="w-4 h-4" />
              <span>Apply Encoding</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 4: Drop & Rename Columns */}
      {activeTab === 'columns' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Drop Column Section */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Drop Columns</h3>
              <p className="text-xs text-slate-500">Remove redundant, constant, or uninformative attributes.</p>
            </div>

            <div className="flex flex-wrap gap-1.5 p-2 border border-slate-200 rounded-lg bg-slate-50 max-h-48 overflow-y-auto">
              {activeDataset.columns_info?.map((c) => (
                <button
                  type="button"
                  key={c.name}
                  onClick={() => {
                    if (dropCols.includes(c.name)) setDropCols(dropCols.filter(col => col !== c.name));
                    else setDropCols([...dropCols, c.name]);
                  }}
                  className={`text-xs px-2.5 py-1 rounded-md font-medium border transition-colors ${
                    dropCols.includes(c.name)
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleDropColumns}
                disabled={loading || dropCols.length === 0}
                className="flex items-center space-x-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs px-4 py-2 rounded-lg transition-colors disabled:opacity-50 shadow-sm"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Drop ({dropCols.length}) Columns</span>
              </button>
            </div>
          </div>

          {/* Rename Column Section */}
          <form onSubmit={handleRenameColumn} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Rename Column</h3>
              <p className="text-xs text-slate-500">Provide an informative, clean column label.</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target Column</label>
              <select
                value={renameTarget}
                onChange={(e) => setRenameTarget(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-brand-500 focus:outline-none"
                required
              >
                <option value="">-- Choose Column to Rename --</option>
                {activeDataset.columns_info?.map((c) => (
                  <option key={c.name} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">New Column Name</label>
              <input
                type="text"
                placeholder="new_clean_name"
                value={renameNew}
                onChange={(e) => setRenameNew(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-brand-500 focus:outline-none"
                required
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={loading || !renameTarget || !renameNew}
                className="flex items-center space-x-1.5 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-4 py-2 rounded-lg transition-colors disabled:opacity-50 shadow-sm"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Rename Column</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
