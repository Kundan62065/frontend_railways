import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout.jsx';
import { FaTrain, FaClock, FaUsers, FaExclamationTriangle, FaCheckCircle, FaChartLine, FaBell, FaUserCheck } from 'react-icons/fa';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import useAuthStore from '../../stores/useAuthStore.js';
import useToastStore from '../../stores/useToastStore.js';
import api from '../../services/api.js';

dayjs.extend(relativeTime);

const StatCard = ({ icon, label, value, color = 'text-gray-800', border = 'border-gray-200', onClick }) => (
  <div onClick={onClick} className={`bg-white rounded-xl border ${border} p-5 ${onClick ? 'cursor-pointer hover:shadow-md transition-shadow' : ''}`}>
    <div className="flex items-center justify-between mb-2">
      <span className="text-gray-400 text-sm">{label}</span>
      <span className={`${color} text-lg`}>{icon}</span>
    </div>
    <div className={`text-3xl font-bold ${color}`}>{value ?? '—'}</div>
  </div>
);

const HomeDashboard = () => {
  const navigate = useNavigate();
  const { role, user } = useAuthStore();
  const { error: showError } = useToastStore();

  const [stats, setStats]       = useState(null);
  const [activities, setActivities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const [statsRes, activitiesRes] = await Promise.all([
          api.get('/dashboard/stats'),
          api.get('/dashboard/recent-activities', { params: { limit: 8 } }),
        ]);
        if (statsRes.data.success)      setStats(statsRes.data.data);
        if (activitiesRes.data.success) setActivities(activitiesRes.data.data?.activities || []);
      } catch (err) {
        showError('Failed to load dashboard data');
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();

    // Refresh on shift updates via socket
    const handler = () => fetchData();
    window.addEventListener('shift:updated', handler);
    return () => window.removeEventListener('shift:updated', handler);
  }, [showError]);

  const activityLabels = {
    SIGN_ON:'Signed On', TAKE_OVER:'Took Over', DEPARTURE:'Departed', RELEASE:'Released',
    ALERT_7HR:'7HR Alert', ALERT_8HR:'8HR Alert', ALERT_9HR:'9HR Alert',
    ALERT_10HR:'10HR Alert', ALERT_11HR:'11HR Alert', ALERT_14HR:'14HR Alert',
    RELIEF_PLANNED:'Relief Planned', CREW_RELIEVED:'Crew Relieved',
  };

  const activityColors = {
    SIGN_ON:'text-green-600', RELEASE:'text-blue-600', ALERT_14HR:'text-red-700',
    ALERT_11HR:'text-red-600', ALERT_9HR:'text-orange-500', ALERT_8HR:'text-yellow-600',
    RELIEF_PLANNED:'text-purple-600', CREW_RELIEVED:'text-green-700',
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-64">
          <div className="text-gray-400 text-lg animate-pulse">Loading dashboard...</div>
        </div>
      </Layout>
    );
  }

  const ov = stats?.overview || {};
  const al = stats?.alerts   || {};
  const st = stats?.staff    || {};
  const us = stats?.users    || {};

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">

        {/* Welcome banner */}
        <div className="bg-gradient-to-r from-blue-900 to-blue-700 text-white rounded-xl p-5">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <h1 className="text-2xl font-bold">Welcome back, {user?.name}! 👋</h1>
              <p className="text-blue-200 text-sm mt-1">
                {dayjs().format('dddd, DD MMMM YYYY')} &nbsp;•&nbsp; {role}
              </p>
            </div>
            <div className="flex gap-3">
              {['ADMIN','SUPERADMIN'].includes(role) && (
                <button onClick={() => navigate('/dashboard/create-shift')}
                  className="bg-yellow-400 hover:bg-yellow-300 text-blue-900 font-bold px-4 py-2 rounded-lg text-sm transition-colors">
                  + Create Shift
                </button>
              )}
              <button onClick={() => navigate('/dashboard/active-shifts')}
                className="bg-white/20 hover:bg-white/30 text-white font-semibold px-4 py-2 rounded-lg text-sm transition-colors">
                View Active Shifts
              </button>
            </div>
          </div>
        </div>

        {/* Overview stats */}
        <div>
          <h2 className="text-lg font-bold text-gray-700 mb-3 flex items-center gap-2"><FaChartLine className="text-blue-600" /> Overview</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <StatCard icon={<FaTrain />}             label="Total Shifts"    value={ov.totalShifts}        />
            <StatCard icon={<FaClock />}              label="Active"          value={ov.activeShifts}        color="text-green-600"  border="border-green-200" onClick={() => navigate('/dashboard/active-shifts')} />
            <StatCard icon={<FaCheckCircle />}        label="Completed"       value={ov.completedShifts}     color="text-blue-600"   border="border-blue-200"  onClick={() => navigate('/dashboard/completed-shifts')} />
            <StatCard icon={<FaExclamationTriangle />}label="Relief Planned"  value={ov.reliefPlannedShifts} color="text-orange-500" border="border-orange-200" />
            <StatCard icon={<FaBell />}               label="Total Alerts"    value={al.totalAlerts}         color="text-yellow-600" border="border-yellow-200" />
            <StatCard icon={<FaUsers />}              label="Staff on Duty"   value={st.onDuty}              color="text-purple-600" border="border-purple-200" />
          </div>
        </div>

        {/* Today + This Week */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="font-bold text-gray-700 mb-3">📅 Today</h3>
            <div className="grid grid-cols-3 gap-3 text-center">
              {[
                { label:'Created',  value: stats?.today?.shiftsCreated  ?? 0 },
                { label:'Active',   value: stats?.today?.activeShifts   ?? 0, color:'text-green-600' },
                { label:'Completed',value: stats?.today?.shiftsCompleted ?? 0, color:'text-blue-600'  },
              ].map(item => (
                <div key={item.label} className="bg-gray-50 rounded-lg p-3">
                  <div className={`text-2xl font-bold ${item.color || 'text-gray-800'}`}>{item.value}</div>
                  <div className="text-xs text-gray-500 mt-1">{item.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="font-bold text-gray-700 mb-3">📊 This Week</h3>
            <div className="grid grid-cols-2 gap-3 text-center">
              {[
                { label:'Shifts Created',   value: stats?.thisWeek?.shiftsCreated   ?? 0 },
                { label:'Shifts Completed', value: stats?.thisWeek?.shiftsCompleted  ?? 0, color:'text-blue-600' },
              ].map(item => (
                <div key={item.label} className="bg-gray-50 rounded-lg p-3">
                  <div className={`text-2xl font-bold ${item.color || 'text-gray-800'}`}>{item.value}</div>
                  <div className="text-xs text-gray-500 mt-1">{item.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Staff + User stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="font-bold text-gray-700 mb-3 flex items-center gap-2"><FaUsers className="text-blue-600" /> Staff Status</h3>
            <div className="grid grid-cols-3 gap-3 text-center">
              {[
                { label:'Total',     value: st.total,     color:'text-gray-800'   },
                { label:'Available', value: st.available, color:'text-green-600'  },
                { label:'On Duty',   value: st.onDuty,    color:'text-orange-600' },
              ].map(item => (
                <div key={item.label} className="bg-gray-50 rounded-lg p-3">
                  <div className={`text-2xl font-bold ${item.color}`}>{item.value ?? 0}</div>
                  <div className="text-xs text-gray-500 mt-1">{item.label}</div>
                </div>
              ))}
            </div>
          </div>

          {['ADMIN','SUPERADMIN'].includes(role) && us.total !== undefined && (
            <div className="bg-white rounded-xl border border-gray-200 p-5 cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => navigate('/dashboard/user-management')}>
              <h3 className="font-bold text-gray-700 mb-3 flex items-center gap-2"><FaUserCheck className="text-blue-600" /> System Users</h3>
              <div className="grid grid-cols-3 gap-3 text-center">
                {[
                  { label:'Total',   value: us.total,          color:'text-gray-800'  },
                  { label:'Active',  value: us.active,         color:'text-green-600' },
                  { label:'Pending', value: us.pendingApproval, color:'text-yellow-600' },
                ].map(item => (
                  <div key={item.label} className="bg-gray-50 rounded-lg p-3">
                    <div className={`text-2xl font-bold ${item.color}`}>{item.value ?? 0}</div>
                    <div className="text-xs text-gray-500 mt-1">{item.label}</div>
                  </div>
                ))}
              </div>
              {us.pendingApproval > 0 && (
                <div className="mt-3 bg-yellow-50 border border-yellow-200 rounded-lg p-2 text-xs text-yellow-800 font-medium">
                  ⚠️ {us.pendingApproval} user(s) waiting for approval
                </div>
              )}
            </div>
          )}
        </div>

        {/* Alert breakdown */}
        {al.totalAlerts > 0 && (
          <div className="bg-white rounded-xl border border-yellow-200 p-5">
            <h3 className="font-bold text-gray-700 mb-3 flex items-center gap-2"><FaBell className="text-yellow-600" /> Alert Summary</h3>
            <div className="grid grid-cols-3 md:grid-cols-6 gap-3 text-center">
              {[
                { label:'7HR',  value:al.alert7Hr,  color:'text-blue-600'   },
                { label:'8HR',  value:al.alert8Hr,  color:'text-yellow-600' },
                { label:'9HR',  value:al.alert9Hr,  color:'text-orange-500' },
                { label:'10HR', value:al.alert10Hr, color:'text-red-500'    },
                { label:'11HR', value:al.alert11Hr, color:'text-red-700'    },
                { label:'14HR', value:al.alert14Hr, color:'text-red-900'    },
              ].map(item => (
                <div key={item.label} className="bg-gray-50 rounded-lg p-2">
                  <div className={`text-xl font-bold ${item.color}`}>{item.value ?? 0}</div>
                  <div className="text-xs text-gray-500">{item.label}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Activities */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <h3 className="font-bold text-gray-700">🕐 Recent Activities</h3>
          </div>
          {activities.length === 0 ? (
            <div className="py-12 text-center text-gray-400">No recent activities</div>
          ) : (
            <div className="divide-y divide-gray-50">
              {activities.map((a) => (
                <div key={a.id} className="px-5 py-3 flex items-center gap-3 hover:bg-gray-50 transition-colors">
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${activityColors[a.type] ? 'bg-current' : 'bg-gray-400'} ${activityColors[a.type] || ''}`} />
                  <div className="flex-1 min-w-0">
                    <span className={`text-sm font-medium ${activityColors[a.type] || 'text-gray-700'}`}>
                      {activityLabels[a.type] || a.type}
                    </span>
                    {a.shift && (
                      <span className="text-sm text-gray-500"> — Train #{a.shift.trainNumber}</span>
                    )}
                    {a.staff && (
                      <span className="text-xs text-gray-400 ml-1">by {a.staff.name}</span>
                    )}
                  </div>
                  <div className="text-xs text-gray-400 flex-shrink-0">{dayjs(a.timestamp).fromNow()}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default HomeDashboard;
