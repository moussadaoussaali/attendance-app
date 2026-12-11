import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import api from '../api/axios';
import {
  Camera,
  CameraOff,
  CheckCircle2,
  AlertCircle,
  Upload,
  RefreshCw,
} from 'lucide-react';

export default function StudentScanPage() {
  const scannerRef = useRef(null);
  const isProcessingRef = useRef(false);

  const [scanning, setScanning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        scannerRef.current.clear();
      } catch {
        // Ignorer si déjà arrêté
      }
    }
    setScanning(false);
  };

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

  const submitQrCode = async (decodedText) => {
    if (isProcessingRef.current) return;
    isProcessingRef.current = true;
    setSubmitting(true);
    setError('');
    setResult(null);

    try {
      await stopScanner();
      const res = await api.post('/attendance/checkin', { qrData: decodedText });
      setResult(res.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Impossible de valider ce QR Code. Veuillez réessayer.'
      );
    } finally {
      setSubmitting(false);
      isProcessingRef.current = false;
    }
  };

  const startCameraScan = async () => {
    setError('');
    setResult(null);

    try {
      const cameras = await Html5Qrcode.getCameras();
      if (!cameras || cameras.length === 0) {
        setError('Aucune caméra détectée sur cet appareil.');
        return;
      }

      // Privilégier la caméra arrière sur smartphone, sinon la caméra du PC
      const backCam = cameras.find((c) =>
        /back|rear|environment|arrière/i.test(c.label)
      );
      const cameraId = backCam ? backCam.id : cameras[0].id;

      if (!scannerRef.current) {
        scannerRef.current = new Html5Qrcode('qr-reader');
      }

      setScanning(true);
      await scannerRef.current.start(
        cameraId,
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => {
          submitQrCode(decodedText);
        },
        () => {
          // Erreurs de lecture image par image ignorées
        }
      );
    } catch (err) {
      setScanning(false);
      setError(
        "Impossible d'accéder à la caméra. Vérifiez les permissions du navigateur (et qu'aucune autre application n'utilise la caméra)."
      );
      console.error('Erreur caméra:', err);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setResult(null);

    try {
      await stopScanner();
      const fileScanner = new Html5Qrcode('qr-file-reader');
      const decodedText = await fileScanner.scanFile(file, false);
      fileScanner.clear();
      await submitQrCode(decodedText);
    } catch {
      setError("Aucun QR Code valide n'a été détecté dans cette image.");
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-8">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-slate-900">
            Pointer ma présence
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Scannez le QR Code temporaire affiché par votre enseignant.
          </p>
        </div>

        {/* Zone caméra (conteneur #qr-reader vide pour éviter tout conflit React) */}
        <div className="relative mb-6 overflow-hidden rounded-xl border border-slate-200 bg-slate-900 min-h-[280px]">
          <div id="qr-reader" className="w-full" />
          {!scanning && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 p-6 text-center">
              <Camera className="w-12 h-12 mx-auto mb-2 opacity-60" />
              <p className="text-sm">La caméra est actuellement arrêtée</p>
            </div>
          )}
        </div>
        <div id="qr-file-reader" className="hidden" />

        {/* Boutons d'action */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          {!scanning ? (
            <button
              onClick={startCameraScan}
              disabled={submitting}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 transition cursor-pointer"
            >
              <Camera className="w-5 h-5" />
              <span>Démarrer la caméra</span>
            </button>
          ) : (
            <button
              onClick={stopScanner}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 transition cursor-pointer"
            >
              <CameraOff className="w-5 h-5" />
              <span>Arrêter la caméra</span>
            </button>
          )}

          <label className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 transition cursor-pointer">
            <Upload className="w-5 h-5" />
            <span>Image QR</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>

        {submitting && (
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 text-sm flex items-center gap-2">
            <RefreshCw className="w-5 h-5 animate-spin shrink-0" />
            <span>Vérification du QR Code et enregistrement en cours...</span>
          </div>
        )}

        {result && (
          <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-2">
            <div className="flex items-center gap-2 font-bold text-emerald-700">
              <CheckCircle2 className="w-6 h-6 shrink-0" />
              <span>{result.message}</span>
            </div>
            {result.attendance && (
              <div className="text-sm text-emerald-800 space-y-1 pl-8">
                <p>
                  <strong>Cours :</strong> {result.attendance.courseName}
                </p>
                <p>
                  <strong>Séance :</strong>{' '}
                  {new Date(result.attendance.sessionDate).toLocaleDateString('fr-FR')}{' '}
                  ({result.attendance.startTime} - {result.attendance.endTime})
                </p>
                <p>
                  <strong>Pointé à :</strong>{' '}
                  {new Date(result.attendance.checkInTime).toLocaleTimeString('fr-FR')}
                </p>
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
      </div>
    </div>
  );
}