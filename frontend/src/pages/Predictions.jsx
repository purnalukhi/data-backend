import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { 
  PlayCircle, 
  Upload, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Download,
  FileSpreadsheet
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { modelsApi } from '../services/api';
import EmptyDatasetState from '../components/common/EmptyDatasetState';

export default function Predictions() {
  const { activeDatasetId, activeDataset } = useDataset();
  const location = useLocation();

  const [models, setModels] = useState([]);
  const [selectedModelId, setSelectedModelId] = useState(location.state?.preselectedModelId || '');
  const [modelDetails, setModelDetails] = useState(null);

  // Manual Input Form State: feature_name -> value
  const [manualInputs, setManualInputs] = useState({});
  const [predictionResults, setPredictionResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  // Load models list
  useEffect(() => {
    if (!activeDatasetId) return;
    modelsApi.compare(activeDatasetId)
      .then((res) => {
        const mList = res.data.models || [];
        setModels(mList);
        if (!selectedModelId && mList.length > 0) {
          setSelectedModelId(mList[0].id);
        }
      })
      .catch((err) => console.error(err));
  }, [activeDatasetId]);

  // Load model details when selected
  useEffect(() => {
    if (!selectedModelId) return;
    modelsApi.details(selectedModelId)
      .then((res) => {
        setModelDetails(res.data);
        // Pre-fill default inputs from dataset sample
        const initial = {};
        res.data.feature_columns?.forEach((feat) => {
          const colInfo = activeDataset?.columns_info?.find(c => c.name === feat);
          initial[feat] = colInfo?.sample_values?.[0] ?? '';
        });
        setManualInputs(initial);
      })
      .catch((err) => console.error(err));
  }, [selectedModelId]);

  if (!activeDatasetId || !activeDataset) {
    return <EmptyDatasetState title="No Dataset" message="Upload a dataset and train models to make predictions." />;
  }

  const handleManualPredict = async (e) => {
    e.preventDefault();
    if (!selectedModelId) return;
    setLoading(true);
    setErrorMsg(null);

    try {
      // Cast inputs
      const formatted = {};
      Object.entries(manualInputs).forEach(([k, v]) => {
        const num = parseFloat(v);
        formatted[k] = !isNaN(num) && String(num) === String(v).trim() ? num : v;
      });

      const res = await modelsApi.predict(activeDatasetId, {
        model_id: selectedModelId,
        input_records: [formatted],
      });
      setPredictionResults(res.data);
    } catch (err) {
      setErrorMsg(err.message || 'Prediction failed');
    } finally {
      setLoading(false);
    }
  };

  const handleBatchCsvUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !selectedModelId) return;
    setLoading(true);
    setErrorMsg(null);

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target.result;
        const lines = text.trim().split('\n');
        if (lines.length < 2) throw new Error('CSV must have header and at least one data row.');
        const headers = lines[0].split(',').map(h => h.trim());
        const records = [];

        for (let i = 1; i < lines.length; i++) {
          const vals = lines[i].split(',').map(v => v.trim());
          const obj = {};
          headers.forEach((h, idx) => {
            const rawVal = vals[idx];
            const num = parseFloat(rawVal);
            obj[h] = !isNaN(num) && String(num) === String(rawVal) ? num : rawVal;
          });
          records.push(obj);
        }

        const res = await modelsApi.predict(activeDatasetId, {
          model_id: selectedModelId,
          input_records: records,
        });
        setPredictionResults(res.data);
      } catch (err) {
        setErrorMsg(err.message || 'Batch prediction parse error');
      } finally {
        setLoading(false);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Interactive Predictions</h1>
          <p className="text-xs text-slate-500 mt-1">
            Execute single-record or batch CSV inference using fully fitted Scikit-learn pipelines.
          </p>
        </div>

        {models.length > 0 && (
          <div className="flex items-center space-x-2">
            <label className="text-xs font-bold text-slate-700">Trained Pipeline:</label>
            <select
              value={selectedModelId}
              onChange={(e) => setSelectedModelId(e.target.value)}
              className="text-xs font-bold bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:ring-2 focus:ring-brand-500"
            >
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.model_name} ({m.task_type})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {models.length === 0 ? (
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm text-center max-w-xl mx-auto space-y-3">
          <PlayCircle className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No Model Available for Inference</h3>
          <p className="text-xs text-slate-500">Train at least one model in Model Training to make live predictions.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Manual Input Form */}
          <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Single Record Inference</h3>
                <p className="text-xs text-slate-500">Enter feature values corresponding to the trained schema.</p>
              </div>

              {/* Batch Upload Shortcut */}
              <div>
                <label className="cursor-pointer flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-3 py-1.5 rounded-lg transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Batch CSV</span>
                  <input type="file" accept=".csv" onChange={handleBatchCsvUpload} className="hidden" />
                </label>
              </div>
            </div>

            <form onSubmit={handleManualPredict} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {modelDetails?.feature_columns?.map((feat) => (
                  <div key={feat}>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1 truncate" title={feat}>
                      {feat}
                    </label>
                    <input
                      type="text"
                      value={manualInputs[feat] ?? ''}
                      onChange={(e) => setManualInputs({ ...manualInputs, [feat]: e.target.value })}
                      className="w-full text-xs border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-brand-500 focus:outline-none font-medium"
                      required
                    />
                  </div>
                ))}
              </div>

              <div className="flex justify-end pt-3 border-t border-slate-100">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex items-center space-x-2 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-sm transition-all disabled:opacity-50"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlayCircle className="w-4 h-4" />}
                  <span>Generate Prediction</span>
                </button>
              </div>
            </form>
          </div>

          {/* Prediction Result Display Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 text-sm border-b border-slate-100 pb-3">Prediction Output</h3>

            {!predictionResults ? (
              <div className="p-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl">
                Submit feature values on the left to view predicted classification classes or regression outputs.
              </div>
            ) : (
              <div className="space-y-4 animate-fadeIn">
                <div className="p-4 bg-brand-50 border border-brand-200 rounded-xl text-center space-y-1">
                  <span className="text-[10px] font-bold text-brand-600 uppercase tracking-wider">
                    Model Predicted Output
                  </span>
                  <div className="text-3xl font-black text-brand-900">
                    {String(predictionResults.predictions[0])}
                  </div>
                </div>

                {/* Class Probabilities if available */}
                {predictionResults.probabilities?.[0] && (
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Class Probabilities
                    </span>
                    <div className="space-y-1.5">
                      {Object.entries(predictionResults.probabilities[0]).map(([cls, prob]) => (
                        <div key={cls} className="space-y-0.5">
                          <div className="flex justify-between text-xs font-semibold text-slate-700">
                            <span>{cls}</span>
                            <span>{(prob * 100).toFixed(1)}%</span>
                          </div>
                          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                            <div
                              className="bg-brand-600 h-full rounded-full transition-all"
                              style={{ width: `${prob * 100}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Batch Predictions Table */}
                {predictionResults.predictions.length > 1 && (
                  <div className="space-y-2 pt-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Batch Output ({predictionResults.predictions.length} records)
                    </span>
                    <div className="overflow-x-auto rounded-lg border border-slate-200 max-h-48">
                      <table className="w-full text-left text-xs border-collapse font-mono">
                        <tbody className="divide-y divide-slate-100">
                          {predictionResults.predictions.map((p, idx) => (
                            <tr key={idx} className="hover:bg-slate-50">
                              <td className="p-2 text-slate-400 font-sans text-[10px]">{idx + 1}</td>
                              <td className="p-2 font-bold text-slate-800">{String(p)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
