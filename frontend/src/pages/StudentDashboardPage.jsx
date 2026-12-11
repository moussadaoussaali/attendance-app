import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import {
  BookOpen,
  CheckCircle2,
  XCircle,
  Percent,
  QrCode,
  Clock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from 'recharts';

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await api.get('/attendance/me');
        setData(res.data);
      } catch (err) {
        setError(
          err.response?.data?.message || 'Erreur lors du chargement du tableau de bord'
        );
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700">
          {error}
        </div>
      </div>
    );
  }

  const { stats, courses, history } = data;
  const activeSessions = history.filter((h) => h.sessionStatus === 'active');

  const chartData = [
    { name: 'Présences', value: stats.attendedCount },
    { name: 'Absences', value: stats.missedCount },
  ];
  const COLORS = ['#10b981', '#ef4444'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Bonjour, {user?.name}
          </h1>
          <p className="text-slate-600 text-sm mt-1">
            Suivez vos cours, votre taux d&apos;assiduité et pointez vos présences.
          </p>
        </div>
        <Link
          to="/student/scan"
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 shadow-sm transition"
        >
          <QrCode className="w-5 h-5" />
          <span>Scanner un QR Code</span>
        </Link>
      </div>

      {/* Alerte séance en cours */}
      {activeSessions.length > 0 && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Clock className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-bold text-emerald-900">
                {activeSessions.length} séance(s) actuellement en cours
              </h2>
              <p className="text-sm text-emerald-700">
                {activeSessions.map((s) => s.courseName).join(', ')} — Pensez à
                scanner le QR Code affiché par votre enseignant.
              </p>
            </div>
          </div>
          <Link
            to="/student/scan"
            className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 text-center shrink-0"
          >
            Pointer maintenant
          </Link>
        </div>
      )}

      {/* Cartes KPI */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-500 font-medium">Cours suivis</span>
            <BookOpen className="w-5 h-5 text-blue-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900">{stats.coursesCount}</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-500 font-medium">Présences</span>
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          </div>
          <p className="text-3xl font-bold text-emerald-600">{stats.attendedCount}</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-500 font-medium">Absences</span>
            <XCircle className="w-5 h-5 text-red-500" />
          </div>
          <p className="text-3xl font-bold text-red-500">{stats.missedCount}</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-500 font-medium">Assiduité</span>
            <Percent className="w-5 h-5 text-violet-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900">{stats.attendanceRate}%</p>
        </div>
      </div>

      {/* Graphique + Cours */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 mb-4">
            Répartition Présences / Absences
          </h2>
          {stats.attendedCount + stats.missedCount === 0 ? (
            <p className="text-sm text-slate-500 py-12 text-center">
              Aucune séance terminée ou pointée pour le moment.
            </p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {chartData.map((entry, idx) => (
                      <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900">Mes cours inscrits</h2>
            <Link
              to="/student/courses"
              className="text-sm text-blue-600 font-semibold hover:underline"
            >
              Voir tout
            </Link>
          </div>
          {courses.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              Vous n&apos;êtes inscrit à aucun cours pour le moment.
            </p>
          ) : (
            <div className="space-y-3">
              {courses.slice(0, 5).map((course) => (
                <div
                  key={course._id}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{course.name}</p>
                    <p className="text-xs text-slate-500">
                      Enseignant : {course.teacherId?.name}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Historique récent */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900">Dernières séances</h2>
          <Link
            to="/student/attendance"
            className="text-sm text-blue-600 font-semibold hover:underline"
          >
            Historique complet
          </Link>
        </div>
        {history.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">
            Aucune séance programmée pour vos cours.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-slate-500 bg-slate-50">
                <tr>
                  <th className="px-4 py-3">Cours</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Horaire</th>
                  <th className="px-4 py-3">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.slice(0, 5).map((item) => (
                  <tr key={item.sessionId}>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {item.courseName}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {new Date(item.date).toLocaleDateString('fr-FR')}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {item.startTime} - {item.endTime}
                    </td>
                    <td className="px-4 py-3">
                      {item.attendanceStatus === 'present' && (
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                          Présent
                        </span>
                      )}
                      {item.attendanceStatus === 'absent' && (
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">
                          Absent
                        </span>
                      )}
                      {item.attendanceStatus === 'pending' && (
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700">
                          En cours
                        </span>
                      )}
                      {item.attendanceStatus === 'upcoming' && (
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                          Programmée
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}