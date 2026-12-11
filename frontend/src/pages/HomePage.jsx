import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { QrCode, ShieldCheck, BarChart3, Smartphone, ArrowRight } from 'lucide-react';

export default function HomePage() {
  const { user } = useAuth();

  const dashboardPath =
    user?.role === 'teacher' ? '/teacher/dashboard' : '/student/dashboard';

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-b from-blue-50 via-white to-slate-50">
      <div className="max-w-6xl mx-auto px-4 py-16 sm:py-24">
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-100 text-blue-700 text-sm font-semibold mb-6">
            <QrCode className="w-4 h-4" />
            <span>Gestion intelligente des présences</span>
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight mb-6">
            Suivi des présences par{' '}
            <span className="text-blue-600">QR Code temporaire</span>
          </h1>

          <p className="text-lg text-slate-600 mb-10">
            Remplacez les feuilles d&apos;appel papier par un système moderne, rapide et
            sécurisé. Générez un QR Code à durée limitée en classe et suivez
            l&apos;assiduité en temps réel.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            {user ? (
              <Link
                to={dashboardPath}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 shadow-md transition"
              >
                <span>Accéder à mon tableau de bord</span>
                <ArrowRight className="w-5 h-5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 shadow-md transition"
                >
                  <span>Se connecter</span>
                  <ArrowRight className="w-5 h-5" />
                </Link>
                <Link
                  to="/register"
                  className="w-full sm:w-auto inline-flex items-center justify-center px-7 py-3.5 rounded-xl bg-white border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 transition"
                >
                  Créer un compte étudiant
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Cartes fonctionnalités */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-16">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center mb-4">
              <Smartphone className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">
              Scan depuis smartphone
            </h3>
            <p className="text-slate-600 text-sm">
              Les étudiants scannent le QR Code affiché par l&apos;enseignant directement
              depuis la caméra de leur navigateur mobile.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center mb-4">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">
              Sécurité & Anti-fraude
            </h3>
            <p className="text-slate-600 text-sm">
              Jetons temporaires hachés, expiration vérifiée côté serveur, contrôle
              d&apos;inscription au cours et blocage des pointages multiples.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="w-12 h-12 rounded-xl bg-violet-100 text-violet-600 flex items-center justify-center mb-4">
              <BarChart3 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">
              Statistiques & Suivi
            </h3>
            <p className="text-slate-600 text-sm">
              Tableaux de bord interactifs avec taux de présence par cours, par séance
              et par étudiant visualisés avec Recharts.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}