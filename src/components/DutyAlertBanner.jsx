import { useState } from 'react';
import { FaBell, FaChevronDown, FaChevronUp, FaTrain } from 'react-icons/fa';
import dayjs from 'dayjs';

const COLORS = {
  '7HR':'bg-blue-500','8HR':'bg-yellow-500','9HR':'bg-orange-500',
  '10HR':'bg-red-500','11HR':'bg-red-700','14HR':'bg-red-900',
};
const ICONS = { '7HR':'🔵','8HR':'⚠️','9HR':'🟠','10HR':'🔴','11HR':'🚨','14HR':'‼️' };

const DutyAlertBanner = ({ alerts, onOpenAlert }) => {
  const [expanded, setExpanded] = useState(false);
  if (!alerts?.length) return null;

  const latest = alerts[0];
  const bg = COLORS[latest.alertType] || 'bg-red-600';

  return (
    <div className={`w-full rounded-lg overflow-hidden shadow-lg ${bg}`}>
      <div className="flex items-center px-4 py-3 gap-3">
        <FaBell className="text-white animate-pulse flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="font-bold text-sm text-white">
            {ICONS[latest.alertType]} {alerts.length} Duty Alert{alerts.length > 1 ? 's' : ''} Require Attention
          </div>
          <div className="text-xs text-white/80 truncate">
            Latest: Train {latest.trainNumber} — {latest.alertType} for {latest.locoPilot?.name}
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button onClick={() => onOpenAlert(latest)} className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white transition-colors">
            View
          </button>
          {alerts.length > 1 && (
            <button onClick={() => setExpanded(!expanded)} className="text-white/80 hover:text-white">
              {expanded ? <FaChevronUp /> : <FaChevronDown />}
            </button>
          )}
        </div>
      </div>

      {expanded && alerts.length > 1 && (
        <div className="border-t border-white/20 bg-black/10">
          {alerts.map((a, i) => (
            <div key={a.id || i} onClick={() => onOpenAlert(a)}
              className="flex items-center px-4 py-2 gap-3 border-b border-white/10 last:border-0 hover:bg-black/10 cursor-pointer">
              <span>{ICONS[a.alertType] || '⚠️'}</span>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-white">Train {a.trainNumber} — {a.alertType}</div>
                <div className="text-xs text-white/70">{a.locoPilot?.name} • {dayjs().diff(dayjs(a.signOnDateTime), 'hour')}h on duty</div>
              </div>
              <span className="text-xs px-2 py-0.5 rounded-full bg-white/20 text-white font-medium">{a.alertType}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DutyAlertBanner;
