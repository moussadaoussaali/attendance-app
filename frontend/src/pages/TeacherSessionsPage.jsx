import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import {
  Plus,
  Play,
  Square,
  QrCode,
  BarChart2,
  Edit2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

export default function TeacherSessionsPage() {
  const [courses, setCourses] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [filterCourse, setFilterCourse] = useState('all');
  const [loading, setLoading] = useState(true);

  const [courseId, setCourseId] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('08:30');
  const [endTime, setEndTime] = useState('10:30');
  const [editingSession, setEditingSession] = useState(null);

  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const fetchAll = async () => {
    try {
      const [coursesRes, sessionsRes] = await Promise.all([
        api.get('/courses'),
        api.get('/sessions'),
      ]);
      setCourses(coursesRes.data.courses);
      setSessions(sessionsRes.data.sessions);
      if (!courseId && coursesRes.data.courses.length > 0) {
        setCourseId(coursesRes.data.courses[0]._id);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback('');
    setError('');

    try {
      if (editingSession) {
        const res = await api.put(`/sessions/${editingSession._id}`, {
          date,
          startTime,
          endTime,
        });
        setFeedback(res.data.message);
        setEditingSession(null);
      } else {
        const res = await api.post('/sessions', {
          courseId,
          date,
          startTime,
          endTime,
        });
        setFeedback(res.data.message);
      }
      setDate('');
      await fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de l'enregistrement");
    }
  };

  const handleEditClick = (session) => {
    setEditingSession(session);
    setCourseId(session.courseId?._id || '');
    setDate(new Date(session.date).toISOString().split('T')[0]);
    setStartTime(session.startTime);
    setEndTime(session.endTime);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStatusChange = async (sessionId, newStatus) => {
    setFeedback('');
    setError('');
    try {
      const res = await api.patch(`/sessions/${sessionId}/status`, {
        status: newStatus,
      });
      setFeedback(res.data.message);
      await fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors du changement de statut');
    }
  };

  const filteredSessions = sessions.filter((s) =>
    filterCourse === 'all' ? true : s.courseId?._id === filterCourse
  );

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          Gestion des séances
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Programmez vos séances, activez-les pour générer le QR Code et clôturez-les.
        </p>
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

      {/* Formulaire */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900 mb-4">
          {editingSession ? 'Modifier la séance' : 'Programmer une nouvelle séance'}
        </h2>
        {courses.length === 0 ? (
          <p className="text-sm text-slate-500">
            Veuillez d&apos;abord{' '}
            <Link to="/teacher/courses" className="text-blue-600 underline">
              créer un cours
            </Link>
            .
          </p>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
                Cours
              </label>
              <select
                value={courseId}
                disabled={Boolean(editingSession)}
                onChange={(e) => setCourseId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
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
                Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
                Heure début
              </label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
                Heure fin
              </label>
              <input
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{editingSession ? 'Enregistrer' : 'Ajouter'}</span>
              </button>
              {editingSession && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingSession(null);
                    setDate('');
                  }}
                  className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                >
                  Annuler
                </button>
              )}
            </div>
          </form>
        )}
      </div>

      {/* Filtre & Liste */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">
            Séances ({filteredSessions.length})
          </h2>
          <select
            value={filterCourse}
            onChange={(e) => setFilterCourse(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
          >
            <option value="all">Tous les cours</option>
            {courses.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {filteredSessions.length === 0 ? (
          <p className="text-sm text-slate-500 py-8 text-center">
            Aucune séance enregistrée.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-slate-500 bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Cours</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Horaire</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSessions.map((s) => (
                  <tr key={s._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3.5 font-semibold text-slate-900">
                      {s.courseId?.name}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      {new Date(s.date).toLocaleDateString('fr-FR')}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      {s.startTime} - {s.endTime}
                    </td>
                    <td className="px-4 py-3.5">
                      {s.status === 'scheduled' && (
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-700">
                          Programmée
                        </span>
                      )}
                      {s.status === 'active' && (
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                          En cours
                        </span>
                      )}
                      {s.status === 'completed' && (
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-200 text-slate-700">
                          Terminée
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-2 flex-wrap">
                        <button
                          onClick={() => handleEditClick(s)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          Modifier
                        </button>

                        {s.status !== 'active' && (
                          <button
                            onClick={() => handleStatusChange(s._id, 'active')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5" />
                            Activer
                          </button>
                        )}

                        {s.status === 'active' && (
                          <>
                            <Link
                              to={`/teacher/qrcode?sessionId=${s._id}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
                            >
                              <QrCode className="w-3.5 h-3.5" />
                              QR Code
                            </Link>
                            <button
                              onClick={() => handleStatusChange(s._id, 'completed')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
                            >
                              <Square className="w-3.5 h-3.5" />
                              Clôturer
                            </button>
                          </>
                        )}

                        <Link
                          to={`/teacher/statistics?courseId=${s.courseId?._id}&sessionId=${s._id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-blue-200 text-blue-700 text-xs font-semibold hover:bg-blue-50"
                        >
                          <BarChart2 className="w-3.5 h-3.5" />
                          Présences
                        </Link>
                      </div>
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