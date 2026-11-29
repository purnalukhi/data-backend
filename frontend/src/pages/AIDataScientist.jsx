import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Sparkles, 
  MessageSquare, 
  ShieldCheck, 
  Wrench, 
  BarChart2, 
  CheckCircle2, 
  Cpu, 
  ArrowRight,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { aiApi, qualityApi, edaApi } from '../services/api';
import EmptyDatasetState from '../components/common/EmptyDatasetState';

export default function AIDataScientist() {
  const { activeDatasetId, activeDataset } = useDataset();
  const navigate = useNavigate();

  const [activeTopic, setActiveTopic] = useState('dataset_overview');
  const [interpretation, setInterpretation] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchInterpretation = async (topic) => {
    if (!activeDatasetId) return;
    setLoading(true);
    try {
      let contextData = activeDataset;
      if (topic === 'data_quality') {
        const qRes = await qualityApi.get(activeDatasetId);
        contextData = qRes.data;
      } else if (topic === 'eda') {
        const edaRes = await edaApi.overview(activeDatasetId);
        contextData = edaRes.data;
      }

      const res = await aiApi.interpret({
        topic: topic,
        context_data: contextData,
      });
      setInterpretation(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeDatasetId) {
      fetchInterpretation(activeTopic);
    }
  }, [activeDatasetId, activeTopic]);

  if (!activeDatasetId || !activeDataset) {
    return <EmptyDatasetState title="No Dataset" message="Upload a dataset first for AI Data Scientist interpretations." />;
  }

  const topics = [
    { id: 'dataset_overview', label: 'Dataset Architecture', icon: Sparkles },
    { id: 'data_quality', label: 'Data Quality & Cleanliness', icon: ShieldCheck },
    { id: 'eda', label: 'Exploratory Distribution Insights', icon: BarChart2 },
    { id: 'ml_results', label: 'Machine Learning Strategy', icon: Cpu },
  ];

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">AI Data Scientist</h1>
            <span className="text-xs bg-brand-50 text-brand-700 border border-brand-200 px-2.5 py-0.5 rounded-full font-semibold">
              Gemini & Empirical Reasoning Engine
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Comprehensive domain interpretation, bias and risk auditing, and scientifically grounded recommendations.
          </p>
        </div>

        <button
          onClick={() => navigate('/ai-chat')}
          className="flex items-center space-x-2 bg-gradient-to-r from-purple-500 to-indigo-600 text-white font-bold text-xs px-4 py-2 rounded-lg shadow-sm transition-all"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Open Conversational Chat</span>
        </button>
      </div>

      {/* Topic Selection Tabs */}
      <div className="flex border-b border-slate-200 space-x-2 overflow-x-auto">
        {topics.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTopic(t.id)}
              className={`flex items-center space-x-1.5 pb-2.5 px-4 font-bold text-xs border-b-2 transition-all whitespace-nowrap ${
                activeTopic === t.id
                  ? 'border-brand-600 text-brand-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main AI Explanation Content */}
      {loading ? (
        <div className="p-16 text-center text-slate-500 bg-white rounded-2xl border border-slate-200">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-brand-600 mb-3" />
          Synthesizing statistical context and generating scientific explanations...
        </div>
      ) : interpretation ? (
        <div className="space-y-6">
          {/* Executive Summary Card */}
          <div className="bg-gradient-to-r from-indigo-900 via-brand-900 to-slate-900 text-white p-6 md:p-8 rounded-2xl shadow-md space-y-3">
            <span className="text-[10px] font-bold text-brand-300 uppercase tracking-wider">
              Executive AI Synthesis
            </span>
            <p className="text-base md:text-lg font-medium leading-relaxed">
              {interpretation.summary}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Key Empirical Insights */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="font-bold text-slate-900 text-sm">Key Empirical Insights</h3>
              <div className="space-y-2.5">
                {interpretation.insights?.map((item, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 rounded-xl text-xs text-slate-700 leading-relaxed border border-slate-100 flex items-start space-x-2.5">
                    <div className="w-5 h-5 rounded-full bg-brand-100 text-brand-700 font-bold flex items-center justify-center flex-shrink-0 text-[10px] mt-0.5">
                      {idx + 1}
                    </div>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Warnings, Risks & Biases */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="font-bold text-slate-900 text-sm">Caveats, Biases & Risk Warnings</h3>
              <div className="space-y-2.5">
                {interpretation.warnings_or_risks?.map((warn, idx) => (
                  <div key={idx} className="p-3 bg-amber-50/60 border border-amber-200/80 rounded-xl text-xs text-amber-900 leading-relaxed flex items-start space-x-2.5">
                    <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                    <span>{warn}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Actionable Next Steps */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 text-sm">Recommended Next Actions</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {interpretation.suggested_actions?.map((act, idx) => (
                <div key={idx} className="p-3.5 bg-brand-50/50 border border-brand-100 rounded-xl text-xs text-slate-800 space-y-1">
                  <div className="font-bold text-brand-700 text-[11px]">Recommended Step #{idx + 1}</div>
                  <p className="text-[11px] leading-relaxed">{act}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
