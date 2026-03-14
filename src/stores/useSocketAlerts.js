import { useEffect, useState, useCallback } from 'react';
import socketService from '../services/socketService.js';
import useAuthStore from './useAuthStore.js';
import useToastStore from './useToastStore.js';

const useSocketAlerts = () => {
  const token = useAuthStore((s) => s.token || localStorage.getItem('accessToken'));
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { warning } = useToastStore();

  const [pendingAlerts, setPendingAlerts] = useState([]);
  const [currentModal,  setCurrentModal]  = useState(null);
  const [socketConnected, setSocketConnected] = useState(false);

  const playAlertSound = useCallback((alertType) => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const isCritical = ['11HR','14HR'].includes(alertType);
      const isHigh     = ['9HR','10HR'].includes(alertType);
      const play = (freq, start, dur) => {
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.connect(gain); gain.connect(ctx.destination);
        osc.frequency.value = freq; osc.type = 'sine';
        gain.gain.setValueAtTime(0, ctx.currentTime + start);
        gain.gain.linearRampToValueAtTime(0.3, ctx.currentTime + start + 0.01);
        gain.gain.linearRampToValueAtTime(0, ctx.currentTime + start + dur);
        osc.start(ctx.currentTime + start);
        osc.stop(ctx.currentTime + start + dur + 0.01);
      };
      if (isCritical)    { play(880,0,0.15); play(880,0.2,0.15); play(880,0.4,0.3); }
      else if (isHigh)   { play(660,0,0.2);  play(660,0.3,0.2); }
      else               { play(520,0,0.3); }
    } catch {}
  }, []);

  const handleDutyAlert = useCallback((alertData) => {
    const alert = { ...alertData, id: `${alertData.shiftId}_${alertData.alertType}_${Date.now()}`, receivedAt: new Date().toISOString() };
    setPendingAlerts((prev) => {
      const exists = prev.some((a) => a.shiftId === alert.shiftId && a.alertType === alert.alertType);
      if (exists) return prev;
      return [alert, ...prev];
    });
    playAlertSound(alertData.alertType);
    warning(`🚨 ${alertData.alertType} Alert: Train ${alertData.trainNumber} — ${alertData.locoPilot?.name}`);
    if (['11HR','14HR'].includes(alertData.alertType))
      setCurrentModal((prev) => prev || alert);
  }, [playAlertSound, warning]);

  const handleShiftUpdate = useCallback((data) => {
    window.dispatchEvent(new CustomEvent('shift:updated', { detail: data }));
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !token) return;
    const socket = socketService.initSocket(token);
    socket.on('connect',    () => setSocketConnected(true));
    socket.on('disconnect', () => setSocketConnected(false));
    const cleanupAlerts = socketService.subscribeToDutyAlerts(handleDutyAlert);
    const cleanupShifts = socketService.subscribeToShiftUpdates(handleShiftUpdate);
    return () => { cleanupAlerts(); cleanupShifts(); socketService.disconnectSocket(); setSocketConnected(false); };
  }, [isAuthenticated, token, handleDutyAlert, handleShiftUpdate]);

  const openAlert       = useCallback((alert) => setCurrentModal(alert), []);
  const closeModal      = useCallback(() => setCurrentModal(null), []);
  const onAlertResponded = useCallback(({ alertId }) => setPendingAlerts((p) => p.filter((a) => a.id !== alertId)), []);
  const dismissAlert    = useCallback((alertId) => setPendingAlerts((p) => p.filter((a) => a.id !== alertId)), []);

  return { pendingAlerts, currentModal, socketConnected, openAlert, closeModal, onAlertResponded, dismissAlert };
};

export default useSocketAlerts;
