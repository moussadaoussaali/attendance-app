import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { BookOpen, Calendar, User, QrCode } from 'lucide-react';

export default function StudentCoursesPage() {
  const [courses, setCourses] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [coursesRes, sessionsRes] = await Promise.all([
          api.get('/courses'),
          api.get('/sessions'),
        ]);
        setCourses(coursesRes.data.courses);
        setSessions(sessionsRes.data.sessions);
      } catch (err) {
        setError(err.response?.data?.message || 'Erreur lors du chargement des cours');
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Mes cours</h1>
        <p className="text-sm text-slate-600 mt-1">
          Liste des cours auxquels vous êtes inscrit(e) et leurs séances.
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700">
          {error}
        </div>
      )}

      {courses.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <BookOpen className="w-12 h-12 text-slate-400 mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-slate-800">Aucun cours inscrit</h2>
          <p className="text-sm text-slate-500 mt-1">
            Demandez à votre enseignant de vous inscrire à ses cours.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {courses.map((course) => {
            const courseSessions = sessions.filter(
              (s) => s.courseId?._id === course._id
            );

            return (
              <div
                key={course._id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h2 className="text-xl font-bold text-slate-900">{course.name}</h2>
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 shrink-0">
                      Actif
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 mb-4">
                    {course.description || 'Aucune description'}
                  </p>
                  <div className="flex items-center gap-2 text-sm text-slate-700 mb-4">
                    <User className="w-4 h-4 text-slate-400" />
                    <span>Enseignant : {course.teacherId?.name}</span>
                  </div>

                  <div className="border-t border-slate-100 pt-4">
                    <h3 className="text-xs font-semibold uppercase text-slate-500 mb-2 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Séances ({courseSessions.length})</span>
                    </h3>
                    {courseSessions.length === 0 ? (
                      <p className="text-xs text-slate-400">Aucune séance programmée.</p>
                    ) : (
                      <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                        {courseSessions.map((s) => (
                          <div
                            key={s._id}
                            className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-slate-50"
                          >
                            <span className="font-medium text-slate-700">
                              {new Date(s.date).toLocaleDateString('fr-FR')} •{' '}
                              {s.startTime} - {s.endTime}
                            </span>
                            {s.status === 'active' ? (
                              <Link
                                to="/student/scan"
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600 text-white font-semibold"
                              >
                                <QrCode className="w-3 h-3" />
                                En cours
                              </Link>
                            ) : s.status === 'completed' ? (
                              <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 font-medium">
                                Terminée
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-medium">
                                Programmée
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}