import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import { FaTrain, FaClock, FaUser, FaExclamationTriangle, FaPhone, FaCheckCircle } from 'react-icons/fa';
import dayjs from 'dayjs';
import duration from 'dayjs/plugin/duration';
import useAuthStore from '../../stores/useAuthStore';
import useToastStore from '../../stores/useToastStore';
import api from '../../services/api';

dayjs.extend(duration);

const ActiveShiftsPage = () => {
  const navigate = useNavigate();
  const [currentTime, setCurrentTime]   = useState(dayjs());
  const [shifts, setShifts]             = useState([]);
  const [isLoading, setIsLoading]       = useState(true);
  const [actionLoading, setActionLoading] = useState(null);

  const canEdit = useAuthStore(s => s.canEdit());
  const { success, error: showError, warning } = useToastStore();

  // Live clock
  useEffect(() => {
    const t = setInterval(() => setCurrentTime(dayjs()), 1000);
    return () => clearInterval(t);
  }, []);

  // Calculate duty hours from signOnDateTime
  const calcDutyHours = useCallback((signOnDateTime) => {
    const diff = currentTime.diff(dayjs(signOnDateTime));
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    return { hours: h, minutes: m, formatted: `${h}h ${m}m`, totalHours: h + m / 60 };
  }, [currentTime]);

  // Alert level based on duty hours
  const getAlertLevel = (totalHours) => {
    if (totalHours >= 14) return { label: 'CRITICAL - 14+ Hours', color: 'text-red-700', bg: 'bg-red-100', border: 'border-red-500' };
    if (totalHours >= 11) return { label: 'DANGER - 11+ Hours',   color: 'text-red-600', bg: 'bg-red-50',  border: 'border-red-400' };
    if (totalHours >= 9)  return { label: 'HIGH - 9+ Hours',      color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-400' };
    if (totalHours >= 8)  return { label: 'ALERT - 8+ Hours',     color: 'text-yellow-600', bg: 'bg-yellow-50', border: 'border-yellow-400' };
    return { label: 'Normal', color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-300' };
  };

  // Fetch active shifts
  const fetchShifts = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await api.get('/shifts', { params: { status: 'IN_PROGRESS', limit: 50 } });
      if (res.data.success) setShifts(res.data.data || []);
    } catch (err) {
      showError('Failed to load active shifts');
    } finally {
      setIsLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    fetchShifts();
    // Refresh every 30 seconds
    const t = setInterval(fetchShifts, 30000);
    return () => clearInterval(t);
  }, [fetchShifts]);

  // ✅ FIX: Release shift - sends signOffDateTime correctly
  const handleReleaseShift = async (shift) => {
    const duty = calcDutyHours(shift.signOnDateTime);
    const confirmed = window.confirm(
      `Release shift for Train ${shift.trainNumber}?\n\nLoco Pilot: ${shift.locoPilot?.name}\nDuty Hours: ${duty.formatted}`
    );
    if (!confirmed) return;

    setActionLoading(shift._id + '_release');
    try {
      const signOffDateTime = new Date().toISOString();
      const signOffStation = shift.signOnStation || 'Unknown';

      // ✅ Use /complete endpoint which handles signOffDateTime correctly
      await api.post(`/shifts/${shift._id}/complete`, {
        signOffDateTime,
        signOffStation,
      });

      success(`✅ Shift released for Train ${shift.trainNumber}`);
      fetchShifts(); // refresh list
    } catch (err) {
      console.error('Release shift error:', err);
      showError(err.response?.data?.message || 'Failed to release shift');
    } finally {
      setActionLoading(null);
    }
  };

  // ✅ FIX: Plan Relief - sends correct data
  const handlePlanRelief = async (shift) => {
    setActionLoading(shift._id + '_relief');
    try {
      await api.patch(`/shifts/${shift._id}`, {
        reliefPlanned: true,
        reliefReason: 'Relief planned from active shifts page',
      });
      warning(`⚠️ Relief planned for Train ${shift.trainNumber}`);
      fetchShifts();
    } catch (err) {
      console.error('Plan relief error:', err);
      showError(err.response?.data?.message || 'Failed to plan relief');
    } finally {
      setActionLoading(null);
    }
  };

  // Summary counts
  const alertCount    = shifts.filter(s => calcDutyHours(s.signOnDateTime).totalHours >= 8).length;
  const criticalCount = shifts.filter(s => calcDutyHours(s.signOnDateTime).totalHours >= 12).length;
  const reliefCount   = shifts.filter(s => s.status === 'RELIEF_PLANNED').length;

  return (
    <Layout>
      <div className="max-w-6xl mx-auto px-4 py-6">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <FaClock className="text-blue-600" /> Active Shifts Monitoring
            </h1>
            <p className="text-gray-500 text-sm">Real-time tracking of duty hours for all active shifts</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-gray-800">{currentTime.format('HH:mm:ss')}</div>
            <div className="text-sm text-gray-500">{currentTime.format('DD MMM YYYY')}</div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="text-gray-500 text-sm">Total Active</div>
            <div className="text-3xl font-bold text-gray-800">{shifts.length}</div>
          </div>
          <div className="bg-white rounded-xl border border-yellow-200 p-4">
            <div className="text-gray-500 text-sm">Alerts (8+ hrs)</div>
            <div className="text-3xl font-bold text-yellow-600">{alertCount}</div>
          </div>
          <div className="bg-white rounded-xl border border-red-200 p-4">
            <div className="text-gray-500 text-sm">Critical (12+ hrs)</div>
            <div className="text-3xl font-bold text-red-600">{criticalCount}</div>
          </div>
          <div className="bg-white rounded-xl border border-blue-200 p-4">
            <div className="text-gray-500 text-sm">Relief Planned</div>
            <div className="text-3xl font-bold text-blue-600">{reliefCount}</div>
          </div>
        </div>

        {/* Shifts List */}
        {isLoading ? (
          <div className="text-center py-16 text-gray-400">Loading active shifts...</div>
        ) : shifts.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
            <FaCheckCircle className="mx-auto text-4xl text-green-400 mb-3" />
            <div className="text-gray-500 font-medium">No active shifts right now</div>
          </div>
        ) : (
          <div className="space-y-4">
            {shifts.map(shift => {
              const duty = calcDutyHours(shift.signOnDateTime);
              const alert = getAlertLevel(duty.totalHours);
              const isReleasing = actionLoading === shift._id + '_release';
              const isRelief    = actionLoading === shift._id + '_relief';

              return (
                <div key={shift._id} className={`bg-white rounded-xl border-l-4 ${alert.border} border border-gray-200 p-5`}>
                  <div className="flex flex-wrap gap-4 justify-between">

                    {/* Train Info */}
                    <div className="min-w-0">
                      <button
                        onClick={() => navigate(`/dashboard/shifts/${shift._id}`)}
                        className="font-bold text-blue-700 hover:underline text-lg flex items-center gap-2"
                      >
                        <FaTrain /> Train #{shift.trainNumber}
                      </button>
                      <div className="text-sm text-gray-500">
                        {shift.locomotiveNo || shift.locomotive?.locomotiveNo} • {shift.dutyType} • {shift.section}
                      </div>
                    </div>

                    {/* Duty Hours */}
                    <div className="text-center">
                      <div className="text-xs text-gray-400 mb-1">Duty Hours</div>
                      <div className={`text-3xl font-bold ${alert.color}`}>{duty.formatted}</div>
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${alert.bg} ${alert.color}`}>
                        {alert.label}
                      </span>
                    </div>

                    {/* Crew */}
                    <div className="space-y-2">
                      <div>
                        <div className="text-xs text-gray-400 flex items-center gap-1"><FaUser /> Loco Pilot</div>
                        <div className="font-semibold text-gray-800">{shift.locoPilot?.name}</div>
                        <div className="text-xs text-gray-500">ID: {shift.locoPilot?.employeeId}</div>
                        {shift.locoPilot?.phone && (
                          <a href={`tel:${shift.locoPilot.phone}`} className="text-xs text-blue-600 flex items-center gap-1">
                            <FaPhone className="text-xs" /> {shift.locoPilot.phone}
                          </a>
                        )}
                      </div>
                      <div>
                        <div className="text-xs text-gray-400 flex items-center gap-1"><FaUser /> Train Manager</div>
                        <div className="font-semibold text-gray-800">{shift.trainManager?.name}</div>
                        <div className="text-xs text-gray-500">ID: {shift.trainManager?.employeeId}</div>
                        {shift.trainManager?.phone && (
                          <a href={`tel:${shift.trainManager.phone}`} className="text-xs text-blue-600 flex items-center gap-1">
                            <FaPhone className="text-xs" /> {shift.trainManager.phone}
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Times */}
                    <div className="text-sm space-y-1">
                      <div>
                        <span className="text-gray-400">Sign On: </span>
                        <span className="font-medium">{dayjs(shift.signOnDateTime).format('HH:mm')}</span>
                      </div>
                      {shift.departureDateTime && (
                        <div>
                          <span className="text-gray-400">Departure: </span>
                          <span className="font-medium">{dayjs(shift.departureDateTime).format('HH:mm')}</span>
                        </div>
                      )}
                      <div>
                        <span className="text-gray-400">Station: </span>
                        <span className="font-medium">{shift.signOnStation}</span>
                      </div>
                    </div>

                    {/* Actions */}
                    {canEdit && (
                      <div className="flex flex-col gap-2 justify-center min-w-[140px]">
                        {shift.status !== 'RELIEF_PLANNED' && (
                          <button
                            onClick={() => handlePlanRelief(shift)}
                            disabled={isRelief || isReleasing}
                            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50"
                          >
                            {isRelief ? 'Planning...' : 'Plan Relief'}
                          </button>
                        )}
                        {shift.status === 'RELIEF_PLANNED' && (
                          <span className="px-3 py-1.5 bg-orange-100 text-orange-700 text-xs font-semibold rounded-lg text-center">
                            Relief Planned
                          </span>
                        )}
                        <button
                          onClick={() => handleReleaseShift(shift)}
                          disabled={isReleasing || isRelief}
                          className="px-4 py-2 bg-blue-800 hover:bg-blue-900 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50"
                        >
                          {isReleasing ? 'Releasing...' : 'Release Shift'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default ActiveShiftsPage;
