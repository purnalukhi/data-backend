import React, { useState, useEffect } from 'react';
import { 
  Database, 
  Search, 
  ArrowUpDown, 
  ChevronLeft, 
  ChevronRight, 
  SlidersHorizontal, 
  Check, 
  Download, 
  RefreshCw,
  Layers,
  FileSpreadsheet
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { overviewApi, datasetsApi } from '../services/api';
import EmptyDatasetState from '../components/common/EmptyDatasetState';

export default function DataOverview() {
  const { activeDatasetId, activeDataset, refreshSummary } = useDataset();

  // Interactive Table State
  const [tableData, setTableData] = useState([]);
  const [columns, setColumns] = useState([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [sortBy, setSortBy] = useState(null);
  const [sortDir, setSortDir] = useState('asc');
  const [searchTerm, setSearchTerm] = useState('');
  const [visibleColumns, setVisibleColumns] = useState({});
  const [showColPicker, setShowColPicker] = useState(false);
  const [tableLoading, setTableLoading] = useState(false);
  const [selectedColumnProfile, setSelectedColumnProfile] = useState(null);

  const fetchTable = async () => {
    if (!activeDatasetId) return;
    setTableLoading(true);
    try {
      const res = await overviewApi.table(activeDatasetId, {
        page,
        page_size: pageSize,
        sort_by: sortBy,
        sort_dir: sortDir,
        search: searchTerm,
      });
      setTableData(res.data.records);
      setColumns(res.data.columns);
      setTotalPages(res.data.total_pages);
      setTotalRecords(res.data.total_records);

      // Initialize visible columns if empty
      if (Object.keys(visibleColumns).length === 0) {
        const vis = {};
        res.data.columns.forEach((c) => { vis[c] = true; });
        setVisibleColumns(vis);
      }
    } catch (err) {
      console.error('Table fetch error:', err);
    } finally {
      setTableLoading(false);
    }
  };

  useEffect(() => {
    if (activeDatasetId) {
      fetchTable();
    }
  }, [activeDatasetId, page, pageSize, sortBy, sortDir]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchTable();
  };

  const handleSort = (col) => {
    if (sortBy === col) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(col);
      setSortDir('asc');
    }
    setPage(1);
  };

  const toggleColumnVisibility = (col) => {
    setVisibleColumns((prev) => ({ ...prev, [col]: !prev[col] }));
  };

  if (!activeDatasetId || !activeDataset) {
    return <EmptyDatasetState title="No Dataset to Inspect" message="Upload a dataset or load a sample dataset first." />;
  }

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Dataset Overview</h1>
            <span className="text-xs bg-brand-50 text-brand-700 border border-brand-200 px-2.5 py-0.5 rounded-full font-semibold">
              {activeDataset.name}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Complete structural statistics, column profiling, and interactive data grid.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <a
            href={datasetsApi.downloadUrl(activeDatasetId, 'csv')}
            target="_blank"
            rel="noreferrer"
            className="flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </a>
          <button
            onClick={() => { refreshSummary(activeDatasetId); fetchTable(); }}
            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Structural Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Rows</span>
          <div className="text-xl font-black text-slate-900 mt-1">{activeDataset.row_count.toLocaleString()}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Columns</span>
          <div className="text-xl font-black text-slate-900 mt-1">{activeDataset.column_count}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Memory Size</span>
          <div className="text-xl font-black text-slate-900 mt-1">{activeDataset.memory_usage_formatted}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Missing Cells</span>
          <div className="text-xl font-black text-amber-600 mt-1">{activeDataset.missing_cells_percentage}%</div>
          <span className="text-[10px] text-slate-400">({activeDataset.missing_cells_total.toLocaleString()} cells)</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Duplicate Rows</span>
          <div className="text-xl font-black text-purple-600 mt-1">{activeDataset.duplicate_rows_count}</div>
          <span className="text-[10px] text-slate-400">({activeDataset.duplicate_rows_percentage}%)</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Data Types</span>
          <div className="text-xs font-semibold text-slate-800 mt-1">
            {activeDataset.numerical_columns?.length || 0} Num &bull; {activeDataset.categorical_columns?.length || 0} Cat
          </div>
        </div>
      </div>

      {/* Interactive Data Table Section */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Table Controls Bar */}
        <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row items-center justify-between gap-3 bg-slate-50/50">
          <form onSubmit={handleSearch} className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search table values..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full text-xs pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium"
            />
          </form>

          <div className="flex items-center space-x-2 w-full md:w-auto justify-end">
            {/* Column Visibility Toggle */}
            <div className="relative">
              <button
                onClick={() => setShowColPicker(!showColPicker)}
                className="flex items-center space-x-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 px-3 py-2 rounded-lg shadow-sm"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Columns</span>
              </button>

              {showColPicker && (
                <div className="absolute right-0 top-10 w-56 bg-white border border-slate-200 rounded-xl shadow-lg p-3 z-20 space-y-2 max-h-60 overflow-y-auto">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider pb-1 border-b">
                    Toggle Column Visibility
                  </div>
                  {columns.map((c) => (
                    <label key={c} className="flex items-center space-x-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={visibleColumns[c] !== false}
                        onChange={() => toggleColumnVisibility(c)}
                        className="rounded text-brand-600 focus:ring-brand-500 w-3.5 h-3.5"
                      />
                      <span className="truncate">{c}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* Page Size Selector */}
            <select
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
              className="text-xs bg-white border border-slate-200 rounded-lg px-2 py-2 text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value={10}>10 rows</option>
              <option value={20}>20 rows</option>
              <option value={50}>50 rows</option>
              <option value={100}>100 rows</option>
            </select>
          </div>
        </div>

        {/* The Grid */}
        <div className="overflow-x-auto max-h-[500px]">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 sticky top-0 z-10 border-b border-slate-200 font-bold select-none">
                <th className="p-3 w-12 text-center text-slate-400">#</th>
                {columns.filter((c) => visibleColumns[c] !== false).map((c) => (
                  <th
                    key={c}
                    onClick={() => handleSort(c)}
                    className="p-3 whitespace-nowrap cursor-pointer hover:bg-slate-200 transition-colors"
                  >
                    <div className="flex items-center space-x-1.5">
                      <span>{c}</span>
                      <ArrowUpDown className={`w-3 h-3 ${sortBy === c ? 'text-brand-600' : 'text-slate-400'}`} />
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tableLoading ? (
                <tr>
                  <td colSpan={columns.length + 1} className="p-8 text-center text-slate-400">
                    Loading records...
                  </td>
                </tr>
              ) : tableData.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + 1} className="p-8 text-center text-slate-500">
                    No matching records found.
                  </td>
                </tr>
              ) : (
                tableData.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 font-mono text-[11px]">
                    <td className="p-3 text-center text-slate-400 select-none">
                      {(page - 1) * pageSize + idx + 1}
                    </td>
                    {columns.filter((c) => visibleColumns[c] !== false).map((col) => (
                      <td key={col} className="p-3 whitespace-nowrap text-slate-800">
                        {row[col] !== null && row[col] !== undefined ? (
                          String(row[col])
                        ) : (
                          <span className="text-amber-500 font-sans italic text-[10px]">null</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="p-3 border-t border-slate-200 flex items-center justify-between bg-slate-50 text-xs text-slate-600">
          <div>
            Showing <strong>{(page - 1) * pageSize + 1}</strong> to{' '}
            <strong>{Math.min(page * pageSize, totalRecords)}</strong> of <strong>{totalRecords.toLocaleString()}</strong> records
          </div>

          <div className="flex items-center space-x-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 font-semibold text-slate-800">
              {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Column Information & Schema Profiling Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">Column Profiling Directory</h3>
          <p className="text-xs text-slate-500">
            Click on any column to inspect distribution parameters and sample exemplars.
          </p>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <th className="p-3">Column Name</th>
                <th className="p-3">Data Type</th>
                <th className="p-3">Non-Null Count</th>
                <th className="p-3">Missing (%)</th>
                <th className="p-3">Unique Values</th>
                <th className="p-3">Sample Values</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activeDataset.columns_info?.map((col) => (
                <tr 
                  key={col.name} 
                  onClick={() => setSelectedColumnProfile(col)}
                  className={`cursor-pointer transition-colors ${
                    selectedColumnProfile?.name === col.name ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="p-3 font-bold text-slate-900">{col.name}</td>
                  <td className="p-3">
                    <span className="font-mono text-[10px] bg-slate-100 px-2 py-0.5 rounded border border-slate-200 text-slate-700">
                      {col.dtype}
                    </span>
                  </td>
                  <td className="p-3 font-medium text-slate-700">{col.non_null_count.toLocaleString()}</td>
                  <td className="p-3">
                    <span className={`font-semibold ${col.missing_percentage > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                      {col.missing_count} ({col.missing_percentage}%)
                    </span>
                  </td>
                  <td className="p-3 text-slate-700">{col.unique_count.toLocaleString()}</td>
                  <td className="p-3 font-mono text-[10px] text-slate-500 max-w-xs truncate">
                    {col.sample_values?.slice(0, 4).join(', ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Detailed Column Profile Drawer / Panel */}
        {selectedColumnProfile && (
          <div className="p-4 bg-brand-50/50 rounded-xl border border-brand-200 space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-brand-900 text-xs uppercase tracking-wider">
                Detailed Inspection: {selectedColumnProfile.name}
              </h4>
              <button 
                onClick={() => setSelectedColumnProfile(null)}
                className="text-xs text-slate-400 hover:text-slate-600"
              >
                &times; Close
              </button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div><strong>Data Type:</strong> {selectedColumnProfile.dtype}</div>
              <div><strong>Unique Categories:</strong> {selectedColumnProfile.unique_count}</div>
              <div><strong>Missing Rows:</strong> {selectedColumnProfile.missing_count} ({selectedColumnProfile.missing_percentage}%)</div>
              <div><strong>Completeness:</strong> {(100 - selectedColumnProfile.missing_percentage).toFixed(1)}%</div>
            </div>
            <div className="text-xs text-slate-600 pt-1">
              <strong>Sample Exemplars:</strong> {selectedColumnProfile.sample_values?.join(' | ') || 'None'}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
