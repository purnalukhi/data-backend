import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { DatasetProvider } from './context/DatasetContext';
import { WorkflowProvider } from './context/WorkflowContext';
import AppLayout from './components/layout/AppLayout';
import { healthApi } from './services/api';

// Pages
import DataInsertion from './pages/DataInsertion';
import DataOverview from './pages/DataOverview';
import DataQuality from './pages/DataQuality';
import DataCleaning from './pages/DataCleaning';
import EDA from './pages/EDA';
import StatisticalSummary from './pages/StatisticalSummary';
import Univariate from './pages/Univariate';
import Bivariate from './pages/Bivariate';
import Multivariate from './pages/Multivariate';
import Correlation from './pages/Correlation';
import OutlierAnalysis from './pages/OutlierAnalysis';
import HypothesisGenerator from './pages/HypothesisGenerator';
import HypothesisTesting from './pages/HypothesisTesting';
import StatisticalResults from './pages/StatisticalResults';
import FeatureEngineering from './pages/FeatureEngineering';
import FeatureSelection from './pages/FeatureSelection';
import ModelSelection from './pages/ModelSelection';
import ModelTraining from './pages/ModelTraining';
import ModelEvaluation from './pages/ModelEvaluation';
import ModelComparison from './pages/ModelComparison';
import Predictions from './pages/Predictions';
import AIDataScientist from './pages/AIDataScientist';
import AIChat from './pages/AIChat';
import Reports from './pages/Reports';

export default function App() {
  // Pre-warm the Render backend on first page load to reduce cold-start delay
  useEffect(() => {
    healthApi.check().catch(() => {});
  }, []);

  return (
    <Router>
      <DatasetProvider>
        <WorkflowProvider>
          <AppLayout>
            <Routes>
              {/* Data Management */}
              <Route path="/" element={<DataInsertion />} />
              <Route path="/overview" element={<DataOverview />} />
              <Route path="/quality" element={<DataQuality />} />
              <Route path="/cleaning" element={<DataCleaning />} />

              {/* Data Analysis */}
              <Route path="/eda" element={<EDA />} />
              <Route path="/statistics" element={<StatisticalSummary />} />
              <Route path="/univariate" element={<Univariate />} />
              <Route path="/bivariate" element={<Bivariate />} />
              <Route path="/multivariate" element={<Multivariate />} />
              <Route path="/correlation" element={<Correlation />} />
              <Route path="/outliers" element={<OutlierAnalysis />} />

              {/* Statistical Testing */}
              <Route path="/hypothesis-generator" element={<HypothesisGenerator />} />
              <Route path="/hypothesis-testing" element={<HypothesisTesting />} />
              <Route path="/statistical-results" element={<StatisticalResults />} />

              {/* Machine Learning */}
              <Route path="/feature-engineering" element={<FeatureEngineering />} />
              <Route path="/feature-selection" element={<FeatureSelection />} />
              <Route path="/model-selection" element={<ModelSelection />} />
              <Route path="/model-training" element={<ModelTraining />} />
              <Route path="/model-evaluation" element={<ModelEvaluation />} />
              <Route path="/model-comparison" element={<ModelComparison />} />
              <Route path="/predictions" element={<Predictions />} />

              {/* AI & Reporting */}
              <Route path="/ai-scientist" element={<AIDataScientist />} />
              <Route path="/ai-chat" element={<AIChat />} />
              <Route path="/reports" element={<Reports />} />

              {/* Catch-all redirect */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppLayout>
        </WorkflowProvider>
      </DatasetProvider>
    </Router>
  );
}
