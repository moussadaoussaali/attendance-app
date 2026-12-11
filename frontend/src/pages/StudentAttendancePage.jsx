import { useEffect, useState } from 'react';
import api from '../api/axios';
import { CheckCircle2, XCircle, Clock, Calendar } from 'lucide-react';

export default function StudentAttendancePage() {
  const [history, setHistory] = useState([]);
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchMyAttendance = async () => {
      try {
        const res = await api.get('/attendance/me');
        setHistory(res.data.history);
        setCourses(res.data.courses);
      } catch (err) {
        setError(
          err.response?.data?.message || 'Erreur lors du chargement de vos présences'
        );
      } finally {
        setLoading(false);
      }
    };
    fetchMyAttendance();
  }, []);

  const filteredHistory = history.filter((item) => {
    if (selectedCourse !== 'all' && item.courseId !== selectedCourse) return false;
    if (selectedStatus !== 'all' && item.attendanceStatus !== selectedStatus) {
      return false;
    }
    return true;
  });

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Mes présences</h1>
        <p className="text-sm text-slate-600 mt-1">
          Historique détaillé de toutes vos séances, présences et absences.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700">
          {error}
        </div>
      )}

      {/* Filtres */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
            Filtrer par cours
          </label>
          <select
            value={selectedCourse}
            onChange={(e) => setSelectedCourse(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Tous les cours</option>
            {courses.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1">
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
            Filtrer par statut
          </label>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Tous les statuts</option>
            <option value="present">Présent</option>
            <option value="absent">Absent</option>
            <option value="pending">En cours</option>
            <option value="upcoming">Programmée</option>
          </select>
        </div>
      </div>

      {/* Tableau */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {filteredHistory.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-sm">
            Aucun enregistrement ne correspond à vos filtres.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-slate-500 bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5">Cours</th>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Horaire</th>
                  <th className="px-5 py-3.5">Statut</th>
                  <th className="px-5 py-3.5">Heure de pointage</th>
                  <th className="px-5 py-3.5">Méthode</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHistory.map((item) => (
                  <tr key={item.sessionId} className="hover:bg-slate-50">
                    <td className="px-5 py-4 font-semibold text-slate-900">
                      {item.courseName}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {new Date(item.date).toLocaleDateString('fr-FR')}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {item.startTime} - {item.endTime}
                    </td>
                    <td className="px-5 py-4">
                      {item.attendanceStatus === 'present' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Présent
                        </span>
                      )}
                      {item.attendanceStatus === 'absent' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">
                          <XCircle className="w-3.5 h-3.5" />
                          Absent
                        </span>
                      )}
                      {item.attendanceStatus === 'pending' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700">
                          <Clock className="w-3.5 h-3.5" />
                          En cours
                        </span>
                      )}
                      {item.attendanceStatus === 'upcoming' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                          <Calendar className="w-3.5 h-3.5" />
                          Programmée
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {item.checkInTime
                        ? new Date(item.checkInTime).toLocaleString('fr-FR')
                        : '—'}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {item.method === 'QR'
                        ? 'QR Code'
                        : item.method === 'manual'
                        ? 'Manuelle'
                        : '—'}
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