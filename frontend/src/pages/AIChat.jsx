import React, { useState, useRef, useEffect } from 'react';
import { 
  Send, 
  Sparkles, 
  Bot, 
  User, 
  Loader2, 
  RefreshCw,
  Lightbulb
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { aiApi } from '../services/api';
import EmptyDatasetState from '../components/common/EmptyDatasetState';

export default function AIChat() {
  const { activeDatasetId, activeDataset } = useDataset();

  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `Hello! I am your **DataInsight AI Data Scientist**.\n\nI am connected directly to your active project **${activeDataset?.name || 'Dataset'}** (${activeDataset?.row_count?.toLocaleString() || 0} records, ${activeDataset?.column_count || 0} features).\n\nAsk me anything about data cleaning, statistical hypothesis testing, model selection, or interpretability diagnostics!`,
    }
  ]);
  const [inputVal, setInputVal] = useState('');
  const [loading, setLoading] = useState(false);
  const [followups, setFollowups] = useState([
    'What should I do next with this dataset?',
    'Which columns have missing values and need cleaning?',
    'Suggest 3 testable hypotheses for this data',
    'Which machine learning model should I select?'
  ]);

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  if (!activeDatasetId || !activeDataset) {
    return <EmptyDatasetState title="No Dataset" message="Upload a dataset first to chat with the AI Data Scientist." />;
  }

  const handleSend = async (textToSend) => {
    const text = textToSend || inputVal;
    if (!text.trim() || loading) return;

    const newMsgs = [...messages, { role: 'user', content: text.trim() }];
    setMessages(newMsgs);
    setInputVal('');
    setLoading(true);

    try {
      const res = await aiApi.chat(activeDatasetId, {
        messages: newMsgs,
        current_module: 'chat',
      });
      setMessages([...newMsgs, { role: 'assistant', content: res.data.response }]);
      if (res.data.suggested_followups?.length > 0) {
        setFollowups(res.data.suggested_followups);
      }
    } catch (err) {
      setMessages([
        ...newMsgs,
        { role: 'assistant', content: `Apologies, I encountered an issue: ${err.message}` }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-6.5rem)] flex flex-col bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Chat Header */}
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white flex items-center justify-center shadow-sm">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">AI Data Science Assistant</h2>
            <p className="text-[11px] text-slate-500">
              Active Context: <strong className="text-slate-700">{activeDataset.name}</strong> ({activeDataset.row_count} rows, {activeDataset.column_count} cols)
            </p>
          </div>
        </div>

        <button
          onClick={() => setMessages([{
            role: 'assistant',
            content: `Chat session reset for **${activeDataset.name}**. What would you like to explore?`
          }])}
          className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          title="Reset Chat"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Messages Stream */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex items-start space-x-3 ${msg.role === 'user' ? 'flex-row-reverse space-x-reverse' : ''}`}
          >
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 text-xs ${
              msg.role === 'user' 
                ? 'bg-brand-600 text-white' 
                : 'bg-indigo-100 text-indigo-700'
            }`}>
              {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
            </div>

            <div className={`max-w-2xl rounded-2xl px-4 py-3 text-xs leading-relaxed ${
              msg.role === 'user'
                ? 'bg-brand-600 text-white font-medium rounded-tr-none'
                : 'bg-slate-50 border border-slate-200 text-slate-800 rounded-tl-none space-y-2'
            }`}>
              <div className="whitespace-pre-wrap">{msg.content}</div>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-center space-x-2 text-xs text-slate-400 pl-10">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-600" />
            <span>AI Data Scientist is formulating response...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Followups */}
      {followups.length > 0 && (
        <div className="px-6 py-2 border-t border-slate-100 bg-slate-50/50 flex flex-wrap gap-1.5">
          {followups.map((f, i) => (
            <button
              key={i}
              onClick={() => handleSend(f)}
              disabled={loading}
              className="text-[11px] bg-white hover:bg-brand-50 hover:text-brand-700 hover:border-brand-300 text-slate-600 border border-slate-200 rounded-full px-3 py-1 transition-colors font-medium truncate max-w-xs"
            >
              {f}
            </button>
          ))}
        </div>
      )}

      {/* Input Form Bar */}
      <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="p-4 border-t border-slate-200 bg-white flex items-center space-x-2">
        <input
          type="text"
          placeholder="Ask a question about your dataset, cleaning, testing, or machine learning..."
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          className="flex-1 text-xs border border-slate-300 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium"
        />
        <button
          type="submit"
          disabled={loading || !inputVal.trim()}
          className="bg-brand-600 hover:bg-brand-700 text-white font-bold p-2.5 rounded-xl disabled:opacity-40 transition-colors shadow-sm"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
