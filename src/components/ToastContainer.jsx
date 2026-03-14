import { FaCheckCircle, FaExclamationCircle, FaExclamationTriangle, FaInfoCircle, FaTimes } from 'react-icons/fa';
import useToastStore from '../stores/useToastStore.js';

const STYLES = {
  success: { bg: 'bg-green-600',  icon: <FaCheckCircle /> },
  error:   { bg: 'bg-red-600',    icon: <FaExclamationCircle /> },
  warning: { bg: 'bg-yellow-500', icon: <FaExclamationTriangle /> },
  info:    { bg: 'bg-blue-600',   icon: <FaInfoCircle /> },
};

const ToastContainer = () => {
  const { toasts, removeToast } = useToastStore();
  if (!toasts.length) return null;

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2 max-w-sm w-full">
      {toasts.map((t) => {
        const s = STYLES[t.type] || STYLES.info;
        return (
          <div key={t.id} className={`${s.bg} text-white px-4 py-3 rounded-lg shadow-lg flex items-start gap-3 animate-slide-in`}>
            <span className="flex-shrink-0 mt-0.5">{s.icon}</span>
            <span className="flex-1 text-sm font-medium">{t.message}</span>
            <button onClick={() => removeToast(t.id)} className="flex-shrink-0 opacity-80 hover:opacity-100">
              <FaTimes />
            </button>
          </div>
        );
      })}
    </div>
  );
};

export default ToastContainer;
