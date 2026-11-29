import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Upload,
  Table,
  ShieldCheck,
  Wrench,
  BarChart2,
  FileSpreadsheet,
  PieChart,
  GitCommit,
  GitBranch,
  Activity,
  AlertTriangle,
  Lightbulb,
  CheckCircle2,
  Sliders,
  Filter,
  Layers,
  Cpu,
  Target,
  Trophy,
  PlayCircle,
  Sparkles,
  MessageSquare,
  FileText
} from 'lucide-react';
import { useDataset } from '../../context/DatasetContext';
import { useWorkflow } from '../../context/WorkflowContext';

export default function Sidebar({ isOpen }) {
  const { activeDataset } = useDataset();
  const { stageStatus } = useWorkflow();

  const navigationSections = [
    {
      title: 'DATA MANAGEMENT',
      items: [
        { name: 'Data Insertion', path: '/', icon: Upload, stageKey: 'insertion' },
        { name: 'Data Overview', path: '/overview', icon: Table, stageKey: 'understanding' },
        { name: 'Data Quality', path: '/quality', icon: ShieldCheck, stageKey: 'quality' },
        { name: 'Data Cleaning', path: '/cleaning', icon: Wrench, stageKey: 'cleaning' },
      ],
    },
    {
      title: 'DATA ANALYSIS',
      items: [
        { name: 'Exploratory EDA', path: '/eda', icon: BarChart2, stageKey: 'eda' },
        { name: 'Statistical Summary', path: '/statistics', icon: FileSpreadsheet },
        { name: 'Univariate Analysis', path: '/univariate', icon: PieChart },
        { name: 'Bivariate Analysis', path: '/bivariate', icon: GitBranch },
        { name: 'Multivariate Analysis', path: '/multivariate', icon: Layers },
        { name: 'Correlation Analysis', path: '/correlation', icon: Activity },
        { name: 'Outlier Analysis', path: '/outliers', icon: AlertTriangle },
      ],
    },
    {
      title: 'STATISTICAL TESTING',
      items: [
        { name: 'Hypothesis Generator', path: '/hypothesis-generator', icon: Lightbulb, stageKey: 'hypo_gen' },
        { name: 'Hypothesis Testing', path: '/hypothesis-testing', icon: CheckCircle2, stageKey: 'hypo_test' },
        { name: 'Statistical Results', path: '/statistical-results', icon: Target },
      ],
    },
    {
      title: 'MACHINE LEARNING',
      items: [
        { name: 'Feature Engineering', path: '/feature-engineering', icon: Sliders, stageKey: 'feature_eng' },
        { name: 'Feature Selection', path: '/feature-selection', icon: Filter, stageKey: 'feature_sel' },
        { name: 'Model Selection', path: '/model-selection', icon: Layers, stageKey: 'model_sel' },
        { name: 'Model Training', path: '/model-training', icon: Cpu, stageKey: 'model_train' },
        { name: 'Model Evaluation', path: '/model-evaluation', icon: Target, stageKey: 'model_eval' },
        { name: 'Model Comparison', path: '/model-comparison', icon: Trophy },
        { name: 'Predictions', path: '/predictions', icon: PlayCircle },
      ],
    },
    {
      title: 'AI AND REPORTING',
      items: [
        { name: 'AI Data Scientist', path: '/ai-scientist', icon: Sparkles },
        { name: 'AI Chat Assistant', path: '/ai-chat', icon: MessageSquare },
        { name: 'Automated Reports', path: '/reports', icon: FileText, stageKey: 'reporting' },
      ],
    },
  ];

  if (!isOpen) return null;

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 h-[calc(100vh-4rem)] sticky top-16 overflow-y-auto flex-shrink-0 border-r border-slate-800 select-none">
      <div className="py-4 space-y-6">
        {navigationSections.map((section, idx) => (
          <div key={idx} className="px-3">
            <h3 className="px-3 text-[10px] font-bold text-slate-400 tracking-wider uppercase mb-2">
              {section.title}
            </h3>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const status = item.stageKey ? stageStatus[item.stageKey] : null;

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={({ isActive }) => `
                      flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all
                      ${isActive 
                        ? 'bg-brand-600 text-white font-semibold shadow-sm' 
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'}
                    `}
                  >
                    <div className="flex items-center space-x-2.5 truncate">
                      <Icon className="w-4 h-4 flex-shrink-0" />
                      <span className="truncate">{item.name}</span>
                    </div>

                    {status === 'Completed' && (
                      <span className="w-2 h-2 rounded-full bg-emerald-400 flex-shrink-0" title="Completed" />
                    )}
                    {status === 'In Progress' && (
                      <span className="w-2 h-2 rounded-full bg-amber-400 flex-shrink-0 animate-pulse" title="In Progress" />
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}
