import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import { QrCode, RefreshCw, Clock, AlertCircle, Play } from 'lucide-react';

export default function TeacherQRCodePage() {
  const [searchParams] = useSearchParams();
  const initialSessionId = searchParams.get('sessionId') || '';

  const [sessions, setSessions] = useState([]);
  const [selectedSessionId, setSelectedSessionId] = useState(initialSessionId);
  const [durationMinutes, setDurationMinutes] = useState(5);

  const [qrData, setQrData] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const fetchSessions = async () => {
    try {
      const res = await api.get('/sessions');
      const all = res.data.sessions;
      setSessions(all);
      if (!selectedSessionId) {
        const firstActive = all.find((s) => s.status === 'active');
        if (firstActive) setSelectedSessionId(firstActive._id);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors du chargement des séances');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  // Compte à rebours jusqu'à expiration
  useEffect(() => {
    if (!qrData?.qrExpiresAt) {
      setSecondsLeft(0);
      return;
    }

    const updateTimer = () => {
      const diff = Math.max(
        0,
        Math.floor((new Date(qrData.qrExpiresAt).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(diff);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [qrData]);

  const handleGenerate = async () => {
    if (!selectedSessionId) {
      setError('Veuillez sélectionner une séance active.');
      return;
    }
    setError('');
    setGenerating(true);

    try {
      const res = await api.post(`/sessions/${selectedSessionId}/qrcode`, {
        durationMinutes: Number(durationMinutes),
      });
      setQrData(res.data);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Erreur lors de la génération du QR Code'
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleActivateAndGenerate = async (sessionId) => {
    setError('');
    setGenerating(true);
    try {
      const res = await api.patch(`/sessions/${sessionId}/status`, {
        status: 'active',
        durationMinutes: Number(durationMinutes),
      });
      setSelectedSessionId(sessionId);
      if (res.data.qr) {
        setQrData(res.data.qr);
      }
      await fetchSessions();
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de l'activation");
    } finally {
      setGenerating(false);
    }
  };

  const activeSessions = sessions.filter((s) => s.status === 'active');
  const scheduledSessions = sessions.filter((s) => s.status === 'scheduled');
  const isExpired = qrData && secondsLeft === 0;

  const formatCountdown = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <div className="text-center">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          Génération des QR Codes temporaires
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Affichez le QR Code aux étudiants. Il se désactive automatiquement à la fin du
          compte à rebours.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
        {activeSessions.length === 0 ? (
          <div className="text-center space-y-4 py-4">
            <p className="text-slate-600 text-sm">
              Aucune séance n&apos;est actuellement active (&laquo; En cours &raquo;).
            </p>
            {scheduledSessions.length > 0 ? (
              <div className="space-y-2 max-w-md mx-auto">
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Activer rapidement une séance programmée :
                </p>
                {scheduledSessions.slice(0, 3).map((s) => (
                  <button
                    key={s._id}
                    onClick={() => handleActivateAndGenerate(s._id)}
                    className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:bg-emerald-50 hover:border-emerald-300 text-sm transition cursor-pointer"
                  >
                    <span className="font-medium text-slate-800">
                      {s.courseId?.name} — {new Date(s.date).toLocaleDateString('fr-FR')} (
                      {s.startTime})
                    </span>
                    <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold">
                      <Play className="w-4 h-4" /> Activer
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <Link
                to="/teacher/sessions"
                className="inline-block px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
              >
                Créer une séance
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
                  Séance active
                </label>
                <select
                  value={selectedSessionId}
                  onChange={(e) => {
                    setSelectedSessionId(e.target.value);
                    setQrData(null);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                >
                  <option value="">-- Sélectionner une séance --</option>
                  {activeSessions.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.courseId?.name} — {new Date(s.date).toLocaleDateString('fr-FR')} (
                      {s.startTime} - {s.endTime})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
                  Durée de validité
                </label>
                <select
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                >
                  <option value={0.5}>30 secondes (test)</option>
                  <option value={1}>1 minute</option>
                  <option value={2}>2 minutes</option>
                  <option value={5}>5 minutes</option>
                  <option value={10}>10 minutes</option>
                  <option value={15}>15 minutes</option>
                </select>
              </div>
            </div>

            <button
              onClick={handleGenerate}
              disabled={generating || !selectedSessionId}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-60 transition cursor-pointer"
            >
              {qrData ? (
                <RefreshCw className="w-5 h-5" />
              ) : (
                <QrCode className="w-5 h-5" />
              )}
              <span>
                {generating
                  ? 'Génération...'
                  : qrData
                  ? 'Générer un nouveau QR Code'
                  : 'Générer le QR Code'}
              </span>
            </button>
          </>
        )}

        {/* Affichage du QR Code */}
        {qrData && (
          <div className="pt-6 border-t border-slate-200 flex flex-col items-center">
            <div className="relative p-4 bg-white rounded-2xl border-2 border-slate-200 shadow-inner">
              <img
                src={qrData.qrCodeDataUrl}
                alt="QR Code de présence"
                className={`w-64 h-64 sm:w-72 sm:h-72 transition ${
                  isExpired ? 'opacity-20 grayscale' : ''
                }`}
              />
              {isExpired && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/75 rounded-2xl p-4 text-center">
                  <span className="px-4 py-1.5 rounded-full bg-red-600 text-white font-bold text-sm mb-2">
                    QR CODE EXPIRÉ
                  </span>
                  <p className="text-xs text-slate-700">
                    Générez un nouveau QR Code pour autoriser de nouveaux pointages.
                  </p>
                </div>
              )}
            </div>

            <div className="mt-4 flex items-center gap-2 text-base font-bold">
              <Clock
                className={`w-5 h-5 ${
                  isExpired ? 'text-red-600' : 'text-emerald-600'
                }`}
              />
              {isExpired ? (
                <span className="text-red-600">Expiré (00:00)</span>
              ) : (
                <span className="text-emerald-700">
                  Valide pendant encore : {formatCountdown(secondsLeft)}
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}