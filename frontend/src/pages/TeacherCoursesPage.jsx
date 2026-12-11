import { useEffect, useState } from 'react';
import api from '../api/axios';
import {
  Plus,
  Edit2,
  Trash2,
  UserPlus,
  UserMinus,
  Power,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

export default function TeacherCoursesPage() {
  const [courses, setCourses] = useState([]);
  const [availableStudents, setAvailableStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [editingCourse, setEditingCourse] = useState(null);

  const [enrollEmailByCourse, setEnrollEmailByCourse] = useState({});
  const [enrollSelectByCourse, setEnrollSelectByCourse] = useState({});

  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const fetchData = async () => {
    try {
      const [coursesRes, studentsRes] = await Promise.all([
        api.get('/courses'),
        api.get('/courses/students/available'),
      ]);
      setCourses(coursesRes.data.courses);
      setAvailableStudents(studentsRes.data.students);
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const clearMessages = () => {
    setFeedback('');
    setError('');
  };

  const handleCreateOrUpdate = async (e) => {
    e.preventDefault();
    clearMessages();
    try {
      if (editingCourse) {
        const res = await api.put(`/courses/${editingCourse._id}`, {
          name,
          description,
        });
        setFeedback(res.data.message);
        setEditingCourse(null);
      } else {
        const res = await api.post('/courses', { name, description });
        setFeedback(res.data.message);
      }
      setName('');
      setDescription('');
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de l'enregistrement");
    }
  };

  const handleEditClick = (course) => {
    setEditingCourse(course);
    setName(course.name);
    setDescription(course.description || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleActive = async (course) => {
    clearMessages();
    try {
      const res = await api.put(`/courses/${course._id}`, {
        isActive: !course.isActive,
      });
      setFeedback(res.data.message);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors du changement de statut');
    }
  };

  const handleDelete = async (courseId) => {
    if (!window.confirm('Supprimer ce cours ainsi que toutes ses séances et présences ?')) {
      return;
    }
    clearMessages();
    try {
      const res = await api.delete(`/courses/${courseId}`);
      setFeedback(res.data.message);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la suppression');
    }
  };

  const handleEnroll = async (courseId) => {
    clearMessages();
    const studentId = enrollSelectByCourse[courseId];
    const email = enrollEmailByCourse[courseId];

    if (!studentId && !email) {
      setError('Sélectionnez un étudiant ou saisissez son email.');
      return;
    }

    try {
      const payload = studentId ? { studentId } : { email };
      const res = await api.post(`/courses/${courseId}/students`, payload);
      setFeedback(res.data.message);
      setEnrollEmailByCourse((prev) => ({ ...prev, [courseId]: '' }));
      setEnrollSelectByCourse((prev) => ({ ...prev, [courseId]: '' }));
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de l'inscription");
    }
  };

  const handleRemoveStudent = async (courseId, studentId) => {
    clearMessages();
    try {
      const res = await api.delete(`/courses/${courseId}/students/${studentId}`);
      setFeedback(res.data.message);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors du retrait');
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
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          Gestion des cours
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Créez vos cours et associez les étudiants inscrits.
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

      {/* Formulaire création / édition */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900 mb-4">
          {editingCourse ? 'Modifier le cours' : 'Nouveau cours'}
        </h2>
        <form
          onSubmit={handleCreateOrUpdate}
          className="grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex: Développement Web Avancé"
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description du cours (optionnel)"
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{editingCourse ? 'Mettre à jour' : 'Créer le cours'}</span>
            </button>
            {editingCourse && (
              <button
                type="button"
                onClick={() => {
                  setEditingCourse(null);
                  setName('');
                  setDescription('');
                }}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-medium hover:bg-slate-50 cursor-pointer"
              >
                Annuler
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Liste des cours */}
      {courses.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center text-slate-500">
          Aucun cours créé pour le moment.
        </div>
      ) : (
        <div className="space-y-6">
          {courses.map((course) => {
            const enrolledIds = new Set(course.students.map((s) => s._id));
            const nonEnrolled = availableStudents.filter(
              (s) => !enrolledIds.has(s._id)
            );

            return (
              <div
                key={course._id}
                className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-xl font-bold text-slate-900">
                        {course.name}
                      </h3>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          course.isActive
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {course.isActive ? 'Actif' : 'Désactivé'}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 mt-1">
                      {course.description || 'Aucune description'}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => handleEditClick(course)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      Modifier
                    </button>
                    <button
                      onClick={() => handleToggleActive(course)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 text-xs font-semibold text-amber-700 hover:bg-amber-50 cursor-pointer"
                    >
                      <Power className="w-3.5 h-3.5" />
                      {course.isActive ? 'Désactiver' : 'Activer'}
                    </button>
                    <button
                      onClick={() => handleDelete(course._id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-300 text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Supprimer
                    </button>
                  </div>
                </div>

                {/* Inscription d'étudiants */}
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <h4 className="text-sm font-semibold text-slate-800">
                    Étudiants inscrits ({course.students.length})
                  </h4>

                  <div className="flex flex-col md:flex-row gap-2">
                    <select
                      value={enrollSelectByCourse[course._id] || ''}
                      onChange={(e) =>
                        setEnrollSelectByCourse((prev) => ({
                          ...prev,
                          [course._id]: e.target.value,
                        }))
                      }
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    >
                      <option value="">
                        -- Choisir un étudiant inscrit sur la plateforme --
                      </option>
                      {nonEnrolled.map((st) => (
                        <option key={st._id} value={st._id}>
                          {st.name} ({st.email})
                        </option>
                      ))}
                    </select>

                    <input
                      type="email"
                      value={enrollEmailByCourse[course._id] || ''}
                      onChange={(e) =>
                        setEnrollEmailByCourse((prev) => ({
                          ...prev,
                          [course._id]: e.target.value,
                        }))
                      }
                      placeholder="Ou saisir son email..."
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />

                    <button
                      onClick={() => handleEnroll(course._id)}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>Inscrire</span>
                    </button>
                  </div>

                  {course.students.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {course.students.map((st) => (
                        <div
                          key={st._id}
                          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 text-xs font-medium text-slate-700"
                        >
                          <span>
                            {st.name} ({st.email})
                          </span>
                          <button
                            onClick={() => handleRemoveStudent(course._id, st._id)}
                            title="Retirer du cours"
                            className="text-red-500 hover:text-red-700 cursor-pointer"
                          >
                            <UserMinus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}