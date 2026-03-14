import { useState } from 'react';
import { FaTrain, FaUser, FaClock, FaTimes, FaCheckCircle, FaPhoneAlt } from 'react-icons/fa';
import dayjs from 'dayjs';
import api from '../services/api.js';
import useToastStore from '../stores/useToastStore.js';

const CONFIGS = {
  '7HR':  { headerBg:'bg-blue-600',  border:'border-blue-400',  levelColor:'text-blue-600',  icon:'🔵', level:'INFO',         requiresAction:false },
  '8HR':  { headerBg:'bg-yellow-500',border:'border-yellow-400',levelColor:'text-yellow-600',icon:'⚠️', level:'WARNING',      requiresAction:true, options:[{id:'PLAN_RELIEF',label:'📋 Plan Relief',style:'bg-orange-500 hover:bg-orange-600 text-white'},{id:'RELIEF_NOT_REQUIRED',label:'✓ Not Required',style:'bg-green-600 hover:bg-green-700 text-white'}] },
  '9HR':  { headerBg:'bg-orange-500',border:'border-orange-400',levelColor:'text-orange-600',icon:'🟠', level:'HIGH',         requiresAction:true, options:[{id:'CREW_RELIEVED',label:'👥 Crew Relieved',style:'bg-green-600 hover:bg-green-700 text-white'},{id:'CREW_NOT_BOOKED',label:'⚠️ Not Booked',style:'bg-red-500 hover:bg-red-600 text-white'}] },
  '10HR': { headerBg:'bg-red-600',   border:'border-red-500',   levelColor:'text-red-600',   icon:'🔴', level:'CRITICAL',     requiresAction:true, options:[{id:'RELIEF_ARRANGED',label:'✓ Relief Arranged',style:'bg-green-600 hover:bg-green-700 text-white'},{id:'CONTINUE_DUTY',label:'📞 Continue Duty',style:'bg-orange-500 hover:bg-orange-600 text-white'}] },
  '11HR': { headerBg:'bg-red-700',   border:'border-red-600',   levelColor:'text-red-700',   icon:'🚨', level:'DANGER',       requiresAction:true, options:[{id:'KEEP_ON',label:'🚨 Keep On (Emergency)',style:'bg-red-600 hover:bg-red-700 text-white'},{id:'CREW_ALREADY_RELIEVED',label:'✓ Already Relieved',style:'bg-green-600 hover:bg-green-700 text-white'}] },
  '14HR': { headerBg:'bg-red-900',   border:'border-red-700',   levelColor:'text-red-800',   icon:'‼️', level:'MAX LIMIT',    requiresAction:true, options:[{id:'EMERGENCY_RELIEF',label:'🚨 Emergency Relief',style:'bg-red-700 hover:bg-red-800 text-white'},{id:'SHIFT_ENDING',label:'✓ Shift Ending Now',style:'bg-green-600 hover:bg-green-700 text-white'}] },
};

const DutyAlertModal = ({ alert, onClose, onResponded }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [remarks, setRemarks] = useState('');
  const { success, error: showError } = useToastStore();

  if (!alert) return null;
  const cfg = CONFIGS[alert.alertType];
  if (!cfg) return null;

  const elapsed = dayjs().diff(dayjs(alert.signOnDateTime));
  const hours   = Math.floor(elapsed / 3600000);
  const minutes = Math.floor((elapsed % 3600000) / 60000);

  const handleResponse = async (option) => {
    setIsSubmitting(true);
    try {
      await api.post(`/shifts/${alert.shiftId}/alert-response`, {
        alertType: alert.alertType, response: option.id,
        remarks: remarks || `Selected: ${option.label}`,
      });
      success(`✅ Response recorded: ${option.label}`);
      onResponded?.({ alertId: alert.id, optionId: option.id });
      onClose();
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to submit response');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(0,0,0,0.75)' }}>
      <div className={`w-full max-w-lg rounded-xl shadow-2xl border-2 ${cfg.border} bg-white overflow-hidden`}>
        {/* Header */}
        <div className={`${cfg.headerBg} text-white px-5 py-4 flex items-center justify-between`}>
          <div className="flex items-center gap-3">
            <span className="text-2xl">{cfg.icon}</span>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider opacity-80">{cfg.level} ALERT</div>
              <div className="text-xl font-bold">{alert.alertType} Duty Hour Alert</div>
            </div>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white"><FaTimes className="text-lg" /></button>
        </div>

        <div className="p-4 space-y-3">
          {/* Duty timer */}
          <div className={`rounded-lg p-4 text-center border ${cfg.border} bg-gray-50`}>
            <div className="text-xs text-gray-500 flex items-center justify-center gap-1 mb-1"><FaClock /> Duty Time Elapsed</div>
            <div className={`text-4xl font-bold ${cfg.levelColor}`}>{hours}h {minutes}m</div>
            <div className="text-xs text-gray-400 mt-1">Sign-on: {dayjs(alert.signOnDateTime).format('DD MMM YYYY, HH:mm')}</div>
          </div>

          {/* Train */}
          <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
            <div className="flex items-center gap-2 font-semibold text-gray-800">
              <FaTrain className="text-blue-600" /> Train #{alert.trainNumber}
              {alert.trainName && <span className="text-gray-500 text-sm font-normal">({alert.trainName})</span>}
            </div>
            <div className="text-sm text-gray-500 mt-1">Loco: {alert.locomotiveNo} • Section: {alert.section}</div>
          </div>

          {/* Crew */}
          <div className="grid grid-cols-2 gap-2">
            {[{ label:'Loco Pilot', data:alert.locoPilot }, { label:'Train Manager', data:alert.trainManager }].map(({ label, data }) => (
              <div key={label} className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                <div className="text-xs text-gray-400 flex items-center gap-1 mb-1"><FaUser />{label}</div>
                <div className="font-semibold text-sm text-gray-800">{data?.name}</div>
                <div className="text-xs text-gray-500">{data?.employeeId}</div>
                {data?.phone && <a href={`tel:${data.phone}`} className="flex items-center gap-1 text-blue-600 text-xs mt-1"><FaPhoneAlt />{data.phone}</a>}
              </div>
            ))}
          </div>

          {/* Alert message */}
          <div className={`rounded-lg p-3 border ${cfg.border} bg-opacity-10`}>
            <p className={`text-sm font-medium ${cfg.levelColor}`}>{alert.options?.message}</p>
          </div>

          {/* Remarks */}
          {cfg.requiresAction && (
            <textarea value={remarks} onChange={(e) => setRemarks(e.target.value)}
              placeholder="Add remarks (optional)..." rows={2}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none" />
          )}

          {/* Actions */}
          <div className="space-y-2">
            {cfg.requiresAction && cfg.options ? (
              cfg.options.map((opt) => (
                <button key={opt.id} onClick={() => handleResponse(opt)} disabled={isSubmitting}
                  className={`w-full py-3 px-4 rounded-lg font-semibold text-sm transition-colors ${opt.style} disabled:opacity-50`}>
                  {isSubmitting ? 'Submitting...' : opt.label}
                </button>
              ))
            ) : (
              <button onClick={() => { onResponded?.({ alertId: alert.id, acknowledged: true }); onClose(); }}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-sm">
                <FaCheckCircle className="inline mr-2" />Acknowledge
              </button>
            )}
          </div>
          <p className="text-xs text-gray-400 text-center">Received at {dayjs(alert.timestamp).format('HH:mm:ss')}</p>
        </div>
      </div>
    </div>
  );
};

export default DutyAlertModal;
