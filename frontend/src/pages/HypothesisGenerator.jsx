import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Lightbulb, 
  Sparkles, 
  ArrowRight, 
  CheckCircle2, 
  HelpCircle, 
  FileQuestion, 
  Loader2,
  AlertCircle
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { useWorkflow } from '../context/WorkflowContext';
import { hypothesisApi } from '../services/api';
import EmptyDatasetState from '../components/common/EmptyDatasetState';

export default function HypothesisGenerator() {
  const { activeDatasetId, activeDataset } = useDataset();
  const { markStage } = useWorkflow();
  const navigate = useNavigate();

  const [userGoal, setUserGoal] = useState('');
  const [hypotheses, setHypotheses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleGenerate = async (goalText = '') => {
    if (!activeDatasetId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await hypothesisApi.generate(activeDatasetId, goalText || null);
      setHypotheses(res.data.hypotheses || []);
      markStage('hypo_gen', 'Completed');
    } catch (err) {
      setError(err.message || 'Failed to generate hypotheses');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeDatasetId && hypotheses.length === 0) {
      handleGenerate();
    }
  }, [activeDatasetId]);

  if (!activeDatasetId || !activeDataset) {
    return <EmptyDatasetState title="No Dataset" message="Upload a dataset first to generate testable statistical hypotheses." />;
  }

  const handleSelectHypothesis = (hypo) => {
    // Navigate to hypothesis testing with prefilled state in query or state
    navigate('/hypothesis-testing', { state: { prefilledHypothesis: hypo } });
  };

  return (
    <div className="space-y-6">
      {/* Title & Description banner */}
      <div className="bg-white p-6 md:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center space-x-2 text-brand-600">
          <Sparkles className="w-5 h-5" />
          <span className="text-xs font-bold tracking-wider uppercase">Statistical Inference AI</span>
        </div>
        <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
          AI Hypothesis Generator
        </h1>
        <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">
          Discover potential relationships and automatically generate statistically testable hypotheses from your dataset.
          Formulated strictly using empirical variables and standard scientific testing methodology.
        </p>

        {/* User Investigation Goal Input */}
        <div className="pt-2 space-y-2">
          <label className="block text-xs font-bold text-slate-700">What would you like to investigate?</label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              placeholder="e.g. Does customer age affect purchasing behavior? Is exam score different across genders?"
              value={userGoal}
              onChange={(e) => setUserGoal(e.target.value)}
              className="flex-1 text-xs border border-slate-300 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium"
            />
            <button
              onClick={() => handleGenerate(userGoal)}
              disabled={loading}
              className="flex items-center justify-center space-x-2 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-sm transition-all disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>Generate Hypotheses</span>
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Hypotheses Cards Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
            Generated Hypotheses ({hypotheses.length})
          </h2>
          <span className="text-xs text-slate-400">Click "Test This Hypothesis" to calculate exact p-values</span>
        </div>

        {loading ? (
          <div className="p-16 text-center text-slate-500 bg-white rounded-2xl border border-slate-200">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-brand-600 mb-3" />
            Inspecting variable schemas, group distributions, and generating formal hypotheses...
          </div>
        ) : hypotheses.length === 0 ? (
          <div className="p-8 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
            No hypotheses generated yet. Click "Generate Hypotheses" above.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {hypotheses.map((h, i) => (
              <div
                key={h.id || i}
                className="bg-white p-6 rounded-2xl border border-slate-200 hover:border-brand-500 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4 group"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-full uppercase">
                      Suggested: {h.suggested_test?.replace(/_/g, ' ').toUpperCase()}
                    </span>
                    <span className="text-xs text-slate-400 font-bold">#{i + 1}</span>
                  </div>

                  <h3 className="font-bold text-slate-900 text-base group-hover:text-brand-600 transition-colors">
                    {h.title}
                  </h3>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs space-y-1">
                    <div className="text-slate-500 font-semibold text-[10px] uppercase">Research Question</div>
                    <div className="text-slate-800 font-medium italic">"{h.research_question}"</div>
                  </div>

                  {/* H0 and H1 */}
                  <div className="space-y-1.5 text-xs">
                    <div className="p-2 bg-slate-50 rounded-lg font-mono text-[11px] text-slate-700">
                      <strong className="text-slate-900 font-sans">Null (H0):</strong> {h.null_hypothesis}
                    </div>
                    <div className="p-2 bg-indigo-50/60 rounded-lg font-mono text-[11px] text-indigo-900 border border-indigo-100/60">
                      <strong className="text-indigo-950 font-sans">Alt (H1):</strong> {h.alt_hypothesis}
                    </div>
                  </div>

                  {/* Variables & Rationale */}
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 pt-1">
                    <div>
                      <span className="font-semibold text-slate-400 uppercase text-[9px] block">Independent (X)</span>
                      <strong className="text-slate-800 font-mono">{h.independent_variable}</strong>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-400 uppercase text-[9px] block">Dependent (Y)</span>
                      <strong className="text-slate-800 font-mono">{h.dependent_variable}</strong>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
                    <strong>Test Rationale:</strong> {h.test_rationale}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <button
                    onClick={() => handleSelectHypothesis(h)}
                    className="w-full flex items-center justify-center space-x-2 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs py-2.5 rounded-xl transition-all shadow-sm"
                  >
                    <span>Test This Hypothesis</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
