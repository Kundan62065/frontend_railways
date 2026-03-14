import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout.jsx';
import { FaCheckCircle, FaTrain, FaUser, FaDownload, FaFilter, FaEye } from 'react-icons/fa';
import dayjs from 'dayjs';
import duration from 'dayjs/plugin/duration';
import useToastStore from '../../stores/useToastStore.js';
import api from '../../services/api.js';

dayjs.extend(duration);

const CompletedShiftsPage = () => {
  const navigate = useNavigate();
  const { error: showError } = useToastStore();

  const [shifts, setShifts]         = useState([]);
  const [isLoading, setIsLoading]   = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [pagination, setPagination] = useState({ total:0, pages:1 });
  const [page, setPage]             = useState(1);
  const [filters, setFilters]       = useState({ trainNumber:'', startDate:'', endDate:'' });

  const fetchShifts = useCallback(async () => {
    try {
      setIsLoading(true);
      const params = { status:'COMPLETED', page, limit:20 };
      if (filters.trainNumber) params.trainNumber = filters.trainNumber;
      if (filters.startDate)   params.startDate   = filters.startDate;
      if (filters.endDate)     params.endDate     = filters.endDate;

      const res = await api.get('/shifts', { params });
      if (res.data.success) {
        setShifts(res.data.data || []);
        setPagination(res.data.pagination || { total:0, pages:1 });
      }
    } catch {
      showError('Failed to load completed shifts');
    } finally {
      setIsLoading(false);
    }
  }, [page, filters, showError]);

  useEffect(() => { fetchShifts(); }, [fetchShifts]);

  const fmtDuty = (hours) => {
    if (!hours) return 'N/A';
    const h = Math.floor(hours), m = Math.round((hours - h) * 60);
    return `${h}h ${m}m`;
  };

  const dutyColor = (hours) => {
    if (!hours) return 'text-gray-500';
    if (hours >= 14) return 'text-red-700 font-bold';
    if (hours >= 12) return 'text-red-500 font-bold';
    if (hours >= 9)  return 'text-orange-500 font-semibold';
    return 'text-gray-700';
  };

  // Summary stats
  const totalHours   = shifts.reduce((s, sh) => s + (sh.dutyHours || 0), 0);
  const avgHours     = shifts.length ? totalHours / shifts.length : 0;
  const over12Count  = shifts.filter(s => (s.dutyHours || 0) >= 12).length;
  const over14Count  = shifts.filter(s => (s.dutyHours || 0) >= 14).length;

  return (
    <Layout>
      <div className="max-w-6xl mx-auto px-4 py-6">

        {/* Header */}
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <FaCheckCircle className="text-green-600" /> Completed Shifts
            </h1>
            <p className="text-sm text-gray-500">View all completed shifts with duty hours and sign-off details</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50 transition-colors">
              <FaFilter /> {showFilters ? 'Hide' : 'Show'} Filters
            </button>
          </div>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            { label:'Total Completed', value: pagination.total,          color:'text-gray-800' },
            { label:'Average Duty Hours', value: `${avgHours.toFixed(1)}h`, color:'text-blue-600' },
            { label:'Over 12 Hours',   value: over12Count,               color:'text-orange-600' },
            { label:'Over 14 Hours',   value: over14Count,               color:'text-red-600'    },
          ].map(item => (
            <div key={item.label} className="bg-white rounded-xl border border-gray-200 p-4">
              <div className="text-gray-500 text-xs">{item.label}</div>
              <div className={`text-3xl font-bold mt-1 ${item.color}`}>{item.value}</div>
            </div>
          ))}
        </div>

        {/* Filters */}
        {showFilters && (
          <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4 grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-600 block mb-1">Train Number</label>
              <input value={filters.trainNumber} onChange={(e) => setFilters(p => ({ ...p, trainNumber: e.target.value }))}
                placeholder="Search train..." className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 block mb-1">From Date</label>
              <input type="date" value={filters.startDate} onChange={(e) => setFilters(p => ({ ...p, startDate: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 block mb-1">To Date</label>
              <input type="date" value={filters.endDate} onChange={(e) => setFilters(p => ({ ...p, endDate: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
            </div>
          </div>
        )}

        {/* Table */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          {isLoading ? (
            <div className="py-16 text-center text-gray-400 animate-pulse">Loading completed shifts...</div>
          ) : shifts.length === 0 ? (
            <div className="py-16 text-center">
              <FaCheckCircle className="mx-auto text-4xl text-gray-300 mb-3" />
              <div className="text-gray-500">No completed shifts found</div>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      {['Train Details','Crew','Section','Sign On','Sign Off','Duty Hours','Actions'].map(h => (
                        <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wide">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {shifts.map((shift) => (
                      <tr key={shift._id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <FaTrain className="text-blue-600 flex-shrink-0" />
                            <div>
                              <div className="font-semibold text-gray-800">#{shift.trainNumber}</div>
                              <div className="text-xs text-gray-500">{shift.trainName || '—'}</div>
                              <div className="text-xs text-gray-400">{shift.locomotiveNo || shift.locomotive?.locomotiveNo} {shift.dutyType}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1 text-xs text-gray-700"><FaUser className="text-gray-400" />{shift.locoPilot?.name}</div>
                          <div className="flex items-center gap-1 text-xs text-gray-500 mt-1"><FaUser className="text-gray-300" />{shift.trainManager?.name}</div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-700">{shift.section}</td>
                        <td className="px-4 py-3">
                          <div className="text-sm font-medium text-gray-800">{dayjs(shift.signOnDateTime).format('DD MMM YYYY')}</div>
                          <div className="text-xs text-green-600">{dayjs(shift.signOnDateTime).format('HH:mm')}</div>
                          <div className="text-xs text-gray-400">{shift.signOnStation}</div>
                        </td>
                        <td className="px-4 py-3">
                          {shift.signOffDateTime ? (
                            <>
                              <div className="text-sm font-medium text-gray-800">{dayjs(shift.signOffDateTime).format('DD MMM YYYY')}</div>
                              <div className="text-xs text-red-500">{dayjs(shift.signOffDateTime).format('HH:mm')}</div>
                              <div className="text-xs text-gray-400">{shift.signOffStation || '—'}</div>
                            </>
                          ) : (
                            <span className="text-xs text-red-400">⚠️ N/A</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`text-lg font-bold ${dutyColor(shift.dutyHours)}`}>
                            {fmtDuty(shift.dutyHours)}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <button onClick={() => navigate(`/dashboard/shifts/${shift._id}`)}
                            className="flex items-center gap-1 px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg transition-colors">
                            <FaEye /> View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {pagination.pages > 1 && (
                <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between">
                  <div className="text-sm text-gray-500">Total: {pagination.total} shifts</div>
                  <div className="flex gap-2">
                    <button disabled={page === 1} onClick={() => setPage(p => p - 1)}
                      className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm disabled:opacity-40 hover:bg-gray-50">
                      Previous
                    </button>
                    <span className="px-3 py-1.5 text-sm text-gray-600">Page {page} of {pagination.pages}</span>
                    <button disabled={page === pagination.pages} onClick={() => setPage(p => p + 1)}
                      className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm disabled:opacity-40 hover:bg-gray-50">
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default CompletedShiftsPage;
