import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import {
  CheckCircle2,
  XCircle,
  RefreshCw,
  UserCheck,
  UserX,
  AlertCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

export default function TeacherAttendanceStatsPage() {
  const [searchParams] = useSearchParams();
  const [courses, setCourses] = useState([]);
  const [sessions, setSessions] = useState([]);

  const [selectedCourseId, setSelectedCourseId] = useState(
    searchParams.get('courseId') || ''
  );
  const [selectedSessionId, setSelectedSessionId] = useState(
    searchParams.get('sessionId') || ''
  );

  const [courseStats, setCourseStats] = useState(null);
  const [sessionAttendance, setSessionAttendance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const loadCourses = async () => {
      try {
        const res = await api.get('/courses');
        const list = res.data.courses;
        setCourses(list);
        if (!selectedCourseId && list.length > 0) {
          setSelectedCourseId(list[0]._id);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Erreur chargement cours');
      } finally {
        setLoading(false);
      }
    };
    loadCourses();
  }, []);

  const loadCourseDetails = async (cId) => {
    if (!cId) return;
    try {
      const [statsRes, sessionsRes] = await Promise.all([
        api.get(`/statistics/courses/${cId}`),
        api.get(`/sessions?courseId=${cId}`),
      ]);
      setCourseStats(statsRes.data);
      const sessList = sessionsRes.data.sessions;
      setSessions(sessList);

      if (
        sessList.length > 0 &&
        (!selectedSessionId || !sessList.some((s) => s._id === selectedSessionId))
      ) {
        setSelectedSessionId(sessList[0]._id);
      } else if (sessList.length === 0) {
        setSelectedSessionId('');
        setSessionAttendance(null);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur chargement statistiques');
    }
  };

  useEffect(() => {
    if (selectedCourseId) {
      loadCourseDetails(selectedCourseId);
    }
  }, [selectedCourseId]);

  const loadSessionAttendance = async (sId) => {
    if (!sId) return;
    try {
      const res = await api.get(`/sessions/${sId}/attendance`);
      setSessionAttendance(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur chargement présences');
    }
  };

  useEffect(() => {
    if (selectedSessionId) {
      loadSessionAttendance(selectedSessionId);
    }
  }, [selectedSessionId]);

  const handleManualCorrection = async (studentId, present) => {
    setFeedback('');
    setError('');
    try {
      const res = await api.patch('/attendance/manual', {
        sessionId: selectedSessionId,
        studentId,
        present,
      });
      setFeedback(res.data.message);
      await Promise.all([
        loadSessionAttendance(selectedSessionId),
        loadCourseDetails(selectedCourseId),
      ]);
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur correction manuelle');
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Présences & Statistiques
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Consultez les présents/absents par séance, corrigez manuellement et
            analysez l&apos;assiduité du cours.
          </p>
        </div>

        <button
          onClick={() => {
            if (selectedCourseId) loadCourseDetails(selectedCourseId);
            if (selectedSessionId) loadSessionAttendance(selectedSessionId);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Actualiser</span>
        </button>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Sélecteurs */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
            Cours
          </label>
          <select
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          >
            {courses.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
            Séance à consulter
          </label>
          <select
            value={selectedSessionId}
            onChange={(e) => setSelectedSessionId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          >
            {sessions.length === 0 ? (
              <option value="">Aucune séance pour ce cours</option>
            ) : (
              sessions.map((s) => (
                <option key={s._id} value={s._id}>
                  {new Date(s.date).toLocaleDateString('fr-FR')} ({s.startTime} -{' '}
                  {s.endTime}) — {s.status === 'active' ? 'En cours' : s.status === 'completed' ? 'Terminée' : 'Programmée'}
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      {/* Présences de la séance sélectionnée */}
      {sessionAttendance && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <h2 className="text-lg font-bold text-slate-900">
              Feuille de présence de la séance
            </h2>
            <div className="flex flex-wrap gap-3 text-sm font-semibold">
              <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700">
                Inscrits : {sessionAttendance.summary.totalEnrolled}
              </span>
              <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700">
                Présents : {sessionAttendance.summary.presentCount}
              </span>
              <span className="px-3 py-1 rounded-full bg-red-100 text-red-700">
                Absents : {sessionAttendance.summary.absentCount}
              </span>
              <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-700">
                Taux : {sessionAttendance.summary.attendanceRate}%
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Présents */}
            <div>
              <h3 className="text-sm font-bold text-emerald-700 uppercase mb-3 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Étudiants présents ({sessionAttendance.presentStudents.length})
              </h3>
              {sessionAttendance.presentStudents.length === 0 ? (
                <p className="text-sm text-slate-400">Aucun pointage enregistré.</p>
              ) : (
                <div className="space-y-2">
                  {sessionAttendance.presentStudents.map((st) => (
                    <div
                      key={st._id}
                      className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200 flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="font-semibold text-sm text-slate-900">
                          {st.name}
                        </p>
                        <p className="text-xs text-slate-600">
                          {st.email} •{' '}
                          {new Date(st.checkInTime).toLocaleTimeString('fr-FR')} (
                          {st.method === 'QR' ? 'QR' : 'Manuel'})
                        </p>
                      </div>
                      <button
                        onClick={() => handleManualCorrection(st._id, false)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50 cursor-pointer shrink-0"
                      >
                        <UserX className="w-3.5 h-3.5" />
                        Marquer absent
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Absents */}
            <div>
              <h3 className="text-sm font-bold text-red-700 uppercase mb-3 flex items-center gap-1.5">
                <XCircle className="w-4 h-4" />
                Étudiants absents ({sessionAttendance.absentStudents.length})
              </h3>
              {sessionAttendance.absentStudents.length === 0 ? (
                <p className="text-sm text-slate-400">
                  Tous les étudiants inscrits sont présents.
                </p>
              ) : (
                <div className="space-y-2">
                  {sessionAttendance.absentStudents.map((st) => (
                    <div
                      key={st._id}
                      className="p-3 rounded-xl bg-red-50/60 border border-red-200 flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="font-semibold text-sm text-slate-900">
                          {st.name}
                        </p>
                        <p className="text-xs text-slate-600">{st.email}</p>
                      </div>
                      <button
                        onClick={() => handleManualCorrection(st._id, true)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer shrink-0"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        Marquer présent
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Statistiques globales du cours + Graphique Recharts */}
      {courseStats && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                Évolution des présences — {courseStats.course.name}
              </h2>
              <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-sm font-bold">
                Taux moyen du cours : {courseStats.summary.averageAttendanceRate}%
              </span>
            </div>

            {courseStats.sessionStats.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                Aucune séance pour tracer la courbe d&apos;évolution.
              </p>
            ) : (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={courseStats.sessionStats}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(v) => [`${v}%`, 'Taux de présence']} />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="attendanceRate"
                      name="Taux de présence (%)"
                      stroke="#2563eb"
                      strokeWidth={3}
                      dot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Tableau d'assiduité par étudiant */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">
                Assiduité par étudiant ({courseStats.studentStats.length})
              </h2>
            </div>
            {courseStats.studentStats.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">
                Aucun étudiant inscrit à ce cours.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs uppercase text-slate-500 bg-slate-50">
                    <tr>
                      <th className="px-5 py-3">Étudiant</th>
                      <th className="px-5 py-3">Email</th>
                      <th className="px-5 py-3">Présences</th>
                      <th className="px-5 py-3">Absences</th>
                      <th className="px-5 py-3">Taux d&apos;assiduité</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {courseStats.studentStats.map((st) => (
                      <tr key={st.studentId}>
                        <td className="px-5 py-3.5 font-semibold text-slate-900">
                          {st.name}
                        </td>
                        <td className="px-5 py-3.5 text-slate-600">{st.email}</td>
                        <td className="px-5 py-3.5 text-emerald-600 font-semibold">
                          {st.presentCount}
                        </td>
                        <td className="px-5 py-3.5 text-red-600 font-semibold">
                          {st.absentCount}
                        </td>
                        <td className="px-5 py-3.5 font-bold text-slate-900">
                          {st.attendanceRate}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}