import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Play, 
  Sparkles, 
  History, 
  Info, 
  Sliders, 
  ShieldAlert,
  ArrowRight
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { useWorkflow } from '../context/WorkflowContext';
import { hypothesisApi } from '../services/api';
import EmptyDatasetState from '../components/common/EmptyDatasetState';

export default function HypothesisTesting() {
  const { activeDatasetId, activeDataset } = useDataset();
  const { markStage } = useWorkflow();
  const location = useLocation();

  const prefilled = location.state?.prefilledHypothesis;

  // Wizard Configuration State
  const [testType, setTestType] = useState('welch_t_test');
  const [var1, setVar1] = useState('');
  const [var2, setVar2] = useState('');
  const [groupCol, setGroupCol] = useState('');
  const [groupVal1, setGroupVal1] = useState('');
  const [groupVal2, setGroupVal2] = useState('');
  const [alpha, setAlpha] = useState(0.05);
  const [alternative, setAlternative] = useState('two-sided');

  // Execution & Results State
  const [testResult, setTestResult] = useState(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [testHistory, setTestHistory] = useState([]);

  // Multiple testing correction tab state
  const [correctionMethod, setCorrectionMethod] = useState('benjamini_hochberg');
  const [correctedResults, setCorrectedResults] = useState(null);

  // Group unique values lookup
  const groupUniqueValues = groupCol && activeDataset ? 
    activeDataset.columns_info?.find(c => c.name === groupCol)?.sample_values || [] : [];

  const fetchHistory = async () => {
    if (!activeDatasetId) return;
    try {
      const res = await hypothesisApi.history(activeDatasetId);
      setTestHistory(res.data.history || []);
      if (res.data.history?.length > 0) {
        markStage('hypo_test', 'Completed');
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (activeDatasetId) {
      fetchHistory();
    }
  }, [activeDatasetId]);

  // Handle prefilled state from Hypothesis Generator
  useEffect(() => {
    if (prefilled) {
      if (prefilled.suggested_test) setTestType(prefilled.suggested_test);
      if (prefilled.dependent_variable) setVar1(prefilled.dependent_variable);
      if (prefilled.independent_variable) {
        // If categorical, set as group_col; if numeric, set as var2
        const isCat = activeDataset?.categorical_columns?.includes(prefilled.independent_variable);
        if (isCat) {
          setGroupCol(prefilled.independent_variable);
        } else {
          setVar2(prefilled.independent_variable);
        }
      }
    } else if (activeDataset) {
      if (activeDataset.numerical_columns?.length > 0) setVar1(activeDataset.numerical_columns[0]);
      if (activeDataset.numerical_columns?.length > 1) setVar2(activeDataset.numerical_columns[1]);
      if (activeDataset.categorical_columns?.length > 0) setGroupCol(activeDataset.categorical_columns[0]);
    }
  }, [prefilled, activeDataset]);

  if (!activeDatasetId || !activeDataset) {
    return <EmptyDatasetState title="No Dataset" message="Upload a dataset first to perform statistical hypothesis testing." />;
  }

  const handleRunTest = async (e) => {
    e.preventDefault();
    setIsExecuting(true);
    setErrorMessage(null);

    try {
      const payload = {
        test_type: testType,
        var_1: var1,
        var_2: var2 || null,
        group_col: groupCol || null,
        group_val_1: groupVal1 || null,
        group_val_2: groupVal2 || null,
        alpha: Number(alpha),
        alternative: alternative,
      };

      const res = await hypothesisApi.test(activeDatasetId, payload);
      setTestResult(res.data);
      markStage('hypo_test', 'Completed');
      await fetchHistory();
    } catch (err) {
      setErrorMessage(err.message || 'Statistical calculation failed');
    } finally {
      setIsExecuting(false);
    }
  };

  const handleApplyCorrection = async () => {
    if (testHistory.length === 0) return;
    const pVals = testHistory.map(t => t.p_value);
    try {
      const res = await hypothesisApi.correction(pVals, correctionMethod);
      setCorrectedResults(res.data.adjusted_results);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Statistical Hypothesis Testing</h1>
            <span className="text-xs bg-brand-50 text-brand-700 border border-brand-200 px-2.5 py-0.5 rounded-full font-semibold">
              SciPy & Statsmodels Engine
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Conduct rigorous parametric and non-parametric hypothesis tests with assumption verification and effect size analysis.
          </p>
        </div>
      </div>

      {errorMessage && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Guided Testing Wizard Form */}
      <form onSubmit={handleRunTest} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
        <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-sm">Step-by-Step Test Configuration</h3>
          <span className="text-[11px] text-slate-400">Strict Scientific Standard: p &lt; α to reject H0</span>
        </div>

        {/* Test Type Selector */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">1. Select Statistical Test</label>
          <select
            value={testType}
            onChange={(e) => setTestType(e.target.value)}
            className="w-full text-xs font-semibold bg-slate-50 border border-slate-300 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <optgroup label="Two-Group Mean / Median Comparisons">
              <option value="welch_t_test">Welch's t-test (Two-Sample, Unequal Variances - Recommended)</option>
              <option value="independent_t_test">Independent Student's t-test (Equal Variances)</option>
              <option value="mann_whitney">Mann-Whitney U Test (Non-Parametric Median Comparison)</option>
              <option value="paired_t_test">Paired Samples t-test (Repeated Measures)</option>
              <option value="wilcoxon">Wilcoxon Signed-Rank Test (Non-Parametric Paired)</option>
            </optgroup>
            <optgroup label="Multi-Group Comparisons (3+ Groups)">
              <option value="one_way_anova">One-Way Analysis of Variance (ANOVA)</option>
              <option value="kruskal_wallis">Kruskal-Wallis H-Test (Non-Parametric Multi-Group)</option>
            </optgroup>
            <optgroup label="Categorical Association">
              <option value="chi_square">Chi-Square Test of Independence</option>
            </optgroup>
            <optgroup label="Correlation & Regression">
              <option value="pearson_corr">Pearson Correlation Significance Test</option>
              <option value="spearman_corr">Spearman Rank Correlation Significance Test</option>
              <option value="linear_regression">Linear Regression Coefficient Significance (OLS F-test)</option>
            </optgroup>
          </select>
        </div>

        {/* Variable Selection Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Primary Variable (Var 1 / Metric / Dependent Y)
            </label>
            <select
              value={var1}
              onChange={(e) => setVar1(e.target.value)}
              className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-brand-500 focus:outline-none"
              required
            >
              <option value="">-- Select Variable --</option>
              {activeDataset.columns_info?.map((c) => (
                <option key={c.name} value={c.name}>{c.name} ({c.dtype})</option>
              ))}
            </select>
          </div>

          {/* Group Column for t-test / ANOVA */}
          {['welch_t_test', 'independent_t_test', 'mann_whitney', 'one_way_anova', 'kruskal_wallis'].includes(testType) ? (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Grouping Categorical Column (Factor X)
              </label>
              <select
                value={groupCol}
                onChange={(e) => setGroupCol(e.target.value)}
                className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-brand-500 focus:outline-none"
              >
                <option value="">-- Select Grouping Column --</option>
                {activeDataset.categorical_columns?.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Secondary Variable (Var 2 / Predictor X)
              </label>
              <select
                value={var2}
                onChange={(e) => setVar2(e.target.value)}
                className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-brand-500 focus:outline-none"
              >
                <option value="">-- Select Variable --</option>
                {activeDataset.columns_info?.map((c) => (
                  <option key={c.name} value={c.name}>{c.name} ({c.dtype})</option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Parameters: Significance Level alpha and Alternative */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Significance Level (α)</label>
            <div className="flex gap-3">
              {[0.01, 0.05, 0.10].map((a) => (
                <button
                  type="button"
                  key={a}
                  onClick={() => setAlpha(a)}
                  className={`flex-1 text-xs py-2 rounded-lg font-bold border transition-colors ${
                    alpha === a
                      ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  α = {a} ({(100 - a * 100)}% Conf)
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Alternative Hypothesis Direction</label>
            <select
              value={alternative}
              onChange={(e) => setAlternative(e.target.value)}
              className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-brand-500 focus:outline-none"
            >
              <option value="two-sided">Two-Sided (μ1 ≠ μ2 or ρ ≠ 0)</option>
              <option value="greater">Greater (One-Tailed: μ1 &gt; μ2)</option>
              <option value="less">Less (One-Tailed: μ1 &lt; μ2)</option>
            </select>
          </div>
        </div>

        {/* Submit Execution Button */}
        <div className="flex justify-end pt-3 border-t border-slate-100">
          <button
            type="submit"
            disabled={isExecuting || !var1}
            className="flex items-center space-x-2 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-sm transition-all disabled:opacity-50"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{isExecuting ? 'Computing SciPy Statistics...' : 'Run Statistical Hypothesis Test'}</span>
          </button>
        </div>
      </form>

      {/* Results Display Panel */}
      {testResult && (
        <div className="bg-white p-6 md:p-8 rounded-2xl border border-slate-200 shadow-md space-y-6 animate-fadeIn">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Inferential Statistical Output
              </span>
              <h2 className="text-xl font-black text-slate-900">{testResult.test_name}</h2>
            </div>

            {/* Decision Badge */}
            <div className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center space-x-2 ${
              testResult.decision.includes('Reject H0')
                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                : 'bg-slate-100 text-slate-700 border border-slate-200'
            }`}>
              {testResult.decision.includes('Reject H0') ? (
                <XCircle className="w-4 h-4 text-rose-600" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-slate-500" />
              )}
              <span>{testResult.decision}</span>
            </div>
          </div>

          {/* Test Metrics Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Test Statistic</span>
              <div className="text-2xl font-black text-slate-900 mt-1">{testResult.test_statistic}</div>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[10px] font-bold text-slate-400 uppercase">p-value</span>
              <div className={`text-2xl font-black mt-1 ${testResult.p_value < testResult.alpha ? 'text-rose-600' : 'text-slate-800'}`}>
                {testResult.p_value < 0.0001 ? testResult.p_value.toExponential(4) : testResult.p_value.toFixed(5)}
              </div>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Significance Threshold (α)</span>
              <div className="text-2xl font-black text-slate-900 mt-1">{testResult.alpha}</div>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Effect Size</span>
              <div className="text-lg font-black text-indigo-600 mt-1 truncate">
                {testResult.effect_size ? `${testResult.effect_size.metric}: ${testResult.effect_size.value}` : 'N/A'}
              </div>
            </div>
          </div>

          {/* Plain Language Scientific Conclusion */}
          <div className="p-4 bg-indigo-50/70 border border-indigo-100 rounded-xl text-xs text-indigo-950 leading-relaxed space-y-1">
            <div className="font-bold text-indigo-900 text-xs uppercase tracking-wider flex items-center space-x-1.5">
              <Info className="w-3.5 h-3.5" />
              <span>Plain-Language Inferential Conclusion</span>
            </div>
            <p>{testResult.conclusion}</p>
          </div>

          {/* Assumption Checks */}
          {testResult.assumption_checks?.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Assumption Verifications</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {testResult.assumption_checks.map((a, i) => (
                  <div key={i} className={`p-3 rounded-xl border text-xs flex items-start space-x-2.5 ${
                    a.passed ? 'bg-emerald-50/50 border-emerald-200 text-emerald-900' : 'bg-amber-50/50 border-amber-200 text-amber-900'
                  }`}>
                    {a.passed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                    )}
                    <div>
                      <span className="font-bold">{a.test}</span>
                      <p className="text-[11px] opacity-80 mt-0.5">{a.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Multiple Testing Correction Section */}
      {testHistory.length > 1 && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Multiple Hypothesis Testing Correction</h3>
              <p className="text-xs text-slate-500">
                Adjust raw p-values across {testHistory.length} performed tests to control Family-Wise Error Rate (Bonferroni) or False Discovery Rate (Benjamini-Hochberg).
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <select
                value={correctionMethod}
                onChange={(e) => setCorrectionMethod(e.target.value)}
                className="text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none"
              >
                <option value="benjamini_hochberg">Benjamini-Hochberg (FDR)</option>
                <option value="bonferroni">Bonferroni (Conservative)</option>
              </select>

              <button
                onClick={handleApplyCorrection}
                className="bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-3.5 py-1.5 rounded-lg transition-colors"
              >
                Apply Correction
              </button>
            </div>
          </div>

          {correctedResults && (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                    <th className="p-2.5">Test #</th>
                    <th className="p-2.5">Raw p-value</th>
                    <th className="p-2.5">Adjusted p-value ({correctionMethod})</th>
                    <th className="p-2.5">Significant at α=0.05</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                  {correctedResults.map((r, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      <td className="p-2.5 font-sans font-bold">Test #{i + 1}</td>
                      <td className="p-2.5">{r.original_p?.toExponential(4)}</td>
                      <td className="p-2.5 font-bold text-brand-700">{r.adjusted_p?.toExponential(4)}</td>
                      <td className="p-2.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-sans ${
                          r.adjusted_p < 0.05 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                        }`}>
                          {r.adjusted_p < 0.05 ? 'Yes' : 'No'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
