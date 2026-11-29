import React, { createContext, useContext, useState, useEffect } from 'react';
import { datasetsApi } from '../services/api';

const DatasetContext = createContext(null);

export const DatasetProvider = ({ children }) => {
  const [activeDatasetId, setActiveDatasetIdState] = useState(() => {
    return localStorage.getItem('datainsight_active_id') || null;
  });
  const [activeDataset, setActiveDataset] = useState(null);
  const [preview, setPreview] = useState(null);
  const [allDatasets, setAllDatasets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const setActiveDatasetId = (id) => {
    setActiveDatasetIdState(id);
    if (id) {
      localStorage.setItem('datainsight_active_id', id);
    } else {
      localStorage.removeItem('datainsight_active_id');
      setActiveDataset(null);
      setPreview(null);
    }
  };

  const loadDatasetList = async () => {
    try {
      const res = await datasetsApi.list();
      setAllDatasets(res.data.datasets || []);
      return res.data.datasets;
    } catch (err) {
      console.error('Failed to load datasets list:', err);
      return [];
    }
  };

  const refreshSummary = async (id = activeDatasetId) => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [sumRes, prevRes] = await Promise.all([
        datasetsApi.get(id),
        datasetsApi.preview(id, 10)
      ]);
      setActiveDataset(sumRes.data);
      setPreview(prevRes.data);
      loadDatasetList();
    } catch (err) {
      setError(err.message || 'Failed to fetch dataset');
      console.error('Dataset fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDatasetList();
  }, []);

  useEffect(() => {
    if (activeDatasetId) {
      refreshSummary(activeDatasetId);
    }
  }, [activeDatasetId]);

  return (
    <DatasetContext.Provider
      value={{
        activeDatasetId,
        setActiveDatasetId,
        activeDataset,
        setActiveDataset,
        preview,
        setPreview,
        allDatasets,
        loadDatasetList,
        refreshSummary,
        loading,
        setLoading,
        error,
        setError,
      }}
    >
      {children}
    </DatasetContext.Provider>
  );
};

export const useDataset = () => {
  const context = useContext(DatasetContext);
  if (!context) {
    throw new Error('useDataset must be used within a DatasetProvider');
  }
  return context;
};
