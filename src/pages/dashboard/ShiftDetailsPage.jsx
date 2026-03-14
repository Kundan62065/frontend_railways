import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import { FaTrain, FaClock, FaUser, FaArrowLeft, FaExclamationTriangle } from 'react-icons/fa';
import dayjs from 'dayjs';
import useToastStore from '../../stores/useToastStore';
import api from '../../services/api';

const ShiftDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { error: showError } = useToastStore();

  const [shift, setShift]     = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound]   = useState(false);

  useEffect(() => {
    // ✅ FIX: Guard against undefined id
    if (!id || id === 'undefined') {
      setNotFound(true);
      setIsLoading(false);
      return;
    }

    const fetchShift = async () => {
      try {
        setIsLoading(true);
        const res = await api.get(`/shifts/${id}`);
        if (res.data.success) {
          setShift(res.data.data);
        } else {
          setNotFound(true);
        }
      } catch (err) {
        if (err.response?.status === 404) {
          setNotFound(true);
        } else {
          showError('Failed to load shift details');
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchShift();
  }, [id, showError]);

  if (isLoading) {
    return (
      <Layout>
        <div className="flex justify-center items-center min-h-64">
          <div className="text-gray-400 text-lg">Loading shift details...</div>
        </div>
      </Layout>
    );
  }

  if (notFound || !shift) {
    return (
      <Layout>
        <div className="max-w-lg mx-auto px-4 py-16 text-center">
          <FaExclamationTriangle className="mx-auto text-5xl text-yellow-400 mb-4" />
          <h2 className="text-2xl font-bold text-gray-700 mb-2">Shift Not Found</h2>
          <p className="text-gray-500 mb-6">The shift you're looking for doesn't exist.</p>
          <button
            onClick={() => navigate('/dashboard/active-shifts')}
            className="px-6 py-3 bg-blue-700 text-white rounded-xl font-semibold hover:bg-blue-800 transition-colors"
          >
            Back to Active Shifts
          </button>
        </div>
      </Layout>
    );
  }

  const calcDutyHours = (signOn, signOff = null) => {
    const end = signOff ? dayjs(signOff) : dayjs();
    const diff = end.diff(dayjs(signOn));
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    return `${h}h ${m}m`;
  };

  const alertHistory = [];
  if (shift.alert7HrSent)  alertHistory.push({ type: '7HR',  sentAt: shift.alert7HrSentAt,  response: null });
  if (shift.alert8HrSent)  alertHistory.push({ type: '8HR',  sentAt: shift.alert8HrSentAt,  response: shift.alert8HrResponse });
  if (shift.alert9HrSent)  alertHistory.push({ type: '9HR',  sentAt: shift.alert9HrSentAt,  response: shift.alert9HrResponse });
  if (shift.alert10HrSent) alertHistory.push({ type: '10HR', sentAt: shift.alert10HrSentAt, response: shift.alert10HrResponse });
  if (shift.alert11HrSent) alertHistory.push({ type: '11HR', sentAt: shift.alert11HrSentAt, response: shift.alert11HrResponse });
  if (shift.alert14HrSent) alertHistory.push({ type: '14HR', sentAt: shift.alert14HrSentAt, response: shift.alert14HrResponse });

  return (
    <Layout>
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">

        {/* Back button */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-blue-700 hover:text-blue-900 font-medium"
        >
          <FaArrowLeft /> Back
        </button>

        {/* Header Card */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                <FaTrain className="text-blue-600" /> Train #{shift.trainNumber}
                {shift.trainName && <span className="text-gray-500 font-normal text-lg">— {shift.trainName}</span>}
              </h1>
              <div className="text-sm text-gray-500 mt-1">
                Loco: {shift.locomotive?.locomotiveNo || shift.locomotiveNo} •
                Type: {shift.dutyType} •
                Section: {shift.section}
              </div>
            </div>
            <span className={`px-4 py-2 rounded-full text-sm font-bold ${
              shift.status === 'IN_PROGRESS'   ? 'bg-green-100 text-green-700' :
              shift.status === 'COMPLETED'     ? 'bg-gray-100 text-gray-700' :
              shift.status === 'RELIEF_PLANNED'? 'bg-orange-100 text-orange-700' :
              'bg-blue-100 text-blue-700'
            }`}>
              {shift.status?.replace('_', ' ')}
            </span>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Crew Info */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2"><FaUser /> Crew Details</h3>
            <div className="space-y-4">
              <div>
                <div className="text-xs text-gray-400 uppercase tracking-wide mb-1">Loco Pilot</div>
                <div className="font-semibold">{shift.locoPilot?.name}</div>
                <div className="text-sm text-gray-500">ID: {shift.locoPilot?.employeeId}</div>
                {shift.locoPilot?.phone && <div className="text-sm text-blue-600">{shift.locoPilot.phone}</div>}
              </div>
              <div>
                <div className="text-xs text-gray-400 uppercase tracking-wide mb-1">Train Manager</div>
                <div className="font-semibold">{shift.trainManager?.name}</div>
                <div className="text-sm text-gray-500">ID: {shift.trainManager?.employeeId}</div>
                {shift.trainManager?.phone && <div className="text-sm text-blue-600">{shift.trainManager.phone}</div>}
              </div>
            </div>
          </div>

          {/* Time Info */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2"><FaClock /> Time Details</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Train Arrival</span>
                <span className="font-medium">{dayjs(shift.trainArrivalDateTime).format('DD MMM, HH:mm')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Sign On</span>
                <span className="font-medium">{dayjs(shift.signOnDateTime).format('DD MMM, HH:mm')}</span>
              </div>
              {shift.departureDateTime && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Departure</span>
                  <span className="font-medium">{dayjs(shift.departureDateTime).format('DD MMM, HH:mm')}</span>
                </div>
              )}
              {shift.signOffDateTime && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Sign Off</span>
                  <span className="font-medium">{dayjs(shift.signOffDateTime).format('DD MMM, HH:mm')}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-gray-100">
                <span className="text-gray-500 font-medium">Total Duty Hours</span>
                <span className="font-bold text-blue-700">
                  {calcDutyHours(shift.signOnDateTime, shift.signOffDateTime)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Sign On Station</span>
                <span className="font-medium">{shift.signOnStation}</span>
              </div>
              {shift.signOffStation && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Sign Off Station</span>
                  <span className="font-medium">{shift.signOffStation}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Alert History */}
        {alertHistory.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="font-bold text-gray-700 mb-4">Alert History</h3>
            <div className="space-y-2">
              {alertHistory.map((a, i) => (
                <div key={i} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold px-2 py-1 rounded bg-orange-100 text-orange-700">{a.type}</span>
                    <span className="text-sm text-gray-600">{dayjs(a.sentAt).format('DD MMM, HH:mm')}</span>
                  </div>
                  {a.response && (
                    <span className="text-xs px-2 py-1 rounded bg-green-100 text-green-700 font-medium">{a.response}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Duty Logs */}
        {shift.dutyLogs?.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="font-bold text-gray-700 mb-4">Activity Log</h3>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {shift.dutyLogs.map((log) => (
                <div key={log._id} className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0 text-sm">
                  <span className="text-xs font-mono text-gray-400 w-36 flex-shrink-0">
                    {dayjs(log.logTime).format('DD MMM HH:mm')}
                  </span>
                  <span className="px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700">{log.logType}</span>
                  <span className="text-gray-600 truncate">{log.remarks}</span>
                  {log.staff && <span className="text-xs text-gray-400 ml-auto">{log.staff.name}</span>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default ShiftDetailsPage;
