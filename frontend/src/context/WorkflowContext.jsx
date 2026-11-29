import React, { createContext, useContext, useState, useEffect } from 'react';
import { useDataset } from './DatasetContext';

const WorkflowContext = createContext(null);

export const STAGES = [
  { id: 'insertion', name: 'Data Insertion', route: '/', order: 1 },
  { id: 'understanding', name: 'Data Understanding', route: '/overview', order: 2 },
  { id: 'quality', name: 'Data Quality', route: '/quality', order: 3 },
  { id: 'cleaning', name: 'Data Cleaning', route: '/cleaning', order: 4 },
  { id: 'eda', name: 'EDA & Statistics', route: '/eda', order: 5 },
  { id: 'hypo_gen', name: 'Hypothesis Generation', route: '/hypothesis-generator', order: 6 },
  { id: 'hypo_test', name: 'Hypothesis Testing', route: '/hypothesis-testing', order: 7 },
  { id: 'feature_eng', name: 'Feature Engineering', route: '/feature-engineering', order: 8 },
  { id: 'feature_sel', name: 'Feature Selection', route: '/feature-selection', order: 9 },
  { id: 'model_sel', name: 'Model Selection', route: '/model-selection', order: 10 },
  { id: 'model_train', name: 'Model Training', route: '/model-training', order: 11 },
  { id: 'model_eval', name: 'Model Evaluation', route: '/model-evaluation', order: 12 },
  { id: 'reporting', name: 'Automated Reporting', route: '/reports', order: 13 },
];

export const WorkflowProvider = ({ children }) => {
  const { activeDatasetId, activeDataset } = useDataset();
  
  // stage states: 'Not Started' | 'In Progress' | 'Completed' | 'Needs Attention'
  const [stageStatus, setStageStatus] = useState(() => {
    const initial = {};
    STAGES.forEach(s => { initial[s.id] = 'Not Started'; });
    return initial;
  });

  // Track operations performed
  const markStage = (stageId, status) => {
    setStageStatus(prev => ({ ...prev, [stageId]: status }));
  };

  useEffect(() => {
    if (activeDatasetId) {
      setStageStatus(prev => ({
        ...prev,
        insertion: 'Completed',
        understanding: prev.understanding === 'Not Started' ? 'In Progress' : prev.understanding,
      }));
    } else {
      const reset = {};
      STAGES.forEach(s => { reset[s.id] = 'Not Started'; });
      setStageStatus(reset);
    }
  }, [activeDatasetId]);

  // Contextual Next Step Recommendation
  const getNextRecommendedStage = () => {
    if (!activeDatasetId) {
      return { stage: STAGES[0], reason: 'Upload or insert a dataset to begin your project.' };
    }
    if (stageStatus.cleaning === 'Not Started' && (activeDataset?.missing_cells_total > 0 || activeDataset?.duplicate_rows_count > 0)) {
      return { stage: STAGES.find(s => s.id === 'cleaning'), reason: 'Dataset has missing values or duplicates that require cleaning.' };
    }
    if (stageStatus.eda === 'Not Started') {
      return { stage: STAGES.find(s => s.id === 'eda'), reason: 'Examine univariate and bivariate distributions across variables.' };
    }
    if (stageStatus.hypo_gen === 'Not Started') {
      return { stage: STAGES.find(s => s.id === 'hypo_gen'), reason: 'Formulate statistically testable hypotheses with AI guidance.' };
    }
    if (stageStatus.model_sel === 'Not Started') {
      return { stage: STAGES.find(s => s.id === 'model_sel'), reason: 'Configure your machine learning task and review model recommendations.' };
    }
    if (stageStatus.reporting === 'Not Started') {
      return { stage: STAGES.find(s => s.id === 'reporting'), reason: 'Compile your analytical findings and trained models into an exportable report.' };
    }
    return { stage: STAGES.find(s => s.id === 'understanding'), reason: 'Review dataset overview.' };
  };

  return (
    <WorkflowContext.Provider
      value={{
        stages: STAGES,
        stageStatus,
        markStage,
        getNextRecommendedStage,
      }}
    >
      {children}
    </WorkflowContext.Provider>
  );
};

export const useWorkflow = () => {
  const context = useContext(WorkflowContext);
  if (!context) {
    throw new Error('useWorkflow must be used within a WorkflowProvider');
  }
  return context;
};
