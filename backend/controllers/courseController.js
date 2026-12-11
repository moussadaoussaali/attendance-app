const mongoose = require('mongoose');
const Course = require('../models/Course');
const Session = require('../models/Session');
const Attendance = require('../models/Attendance');
const User = require('../models/User');

// @desc    Lister les cours autorisés (enseignant: ses cours ; étudiant: cours où il est inscrit)
// @route   GET /api/courses
// @access  Privé
const getCourses = async (req, res) => {
  try {
    let courses;
    if (req.user.role === 'teacher') {
      courses = await Course.find({ teacherId: req.user._id })
        .populate('teacherId', 'name email')
        .populate('students', 'name email')
        .sort({ createdAt: -1 });
    } else {
      courses = await Course.find({
        students: req.user._id,
        isActive: true,
      })
        .populate('teacherId', 'name email')
        .select('-students')
        .sort({ createdAt: -1 });
    }

    res.json({ courses });
  } catch (error) {
    console.error('Erreur getCourses:', error);
    res.status(500).json({ message: 'Erreur lors de la récupération des cours' });
  }
};

// @desc    Lister tous les étudiants inscrits sur la plateforme (pour faciliter l'inscription à un cours)
// @route   GET /api/courses/students/available
// @access  Privé (Enseignant)
const getAvailableStudents = async (req, res) => {
  try {
    const students = await User.find({ role: 'student' })
      .select('_id name email createdAt')
      .sort({ name: 1 });
    res.json({ students });
  } catch (error) {
    console.error('Erreur getAvailableStudents:', error);
    res.status(500).json({ message: 'Erreur lors de la récupération des étudiants' });
  }
};

// @desc    Créer un cours
// @route   POST /api/courses
// @access  Privé (Enseignant)
const createCourse = async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Le nom du cours est obligatoire' });
    }

    const course = await Course.create({
      name: name.trim(),
      description: description ? description.trim() : '',
      teacherId: req.user._id,
    });

    const populated = await Course.findById(course._id)
      .populate('teacherId', 'name email')
      .populate('students', 'name email');

    res.status(201).json({
      message: 'Cours créé avec succès',
      course: populated,
    });
  } catch (error) {
    console.error('Erreur createCourse:', error);
    res.status(500).json({ message: 'Erreur lors de la création du cours' });
  }
};

// @desc    Modifier un cours (nom, description, isActive)
// @route   PUT /api/courses/:id
// @access  Privé (Enseignant propriétaire)
const updateCourse = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Identifiant de cours invalide' });
    }

    const course = await Course.findById(id);
    if (!course) {
      return res.status(404).json({ message: 'Cours introuvable' });
    }

    if (course.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Vous ne pouvez modifier que vos propres cours' });
    }

    const { name, description, isActive } = req.body;
    if (name !== undefined) {
      if (!name.trim()) {
        return res.status(400).json({ message: 'Le nom du cours ne peut pas être vide' });
      }
      course.name = name.trim();
    }
    if (description !== undefined) {
      course.description = description.trim();
    }
    if (typeof isActive === 'boolean') {
      course.isActive = isActive;
    }

    await course.save();

    const populated = await Course.findById(course._id)
      .populate('teacherId', 'name email')
      .populate('students', 'name email');

    res.json({
      message: 'Cours mis à jour avec succès',
      course: populated,
    });
  } catch (error) {
    console.error('Erreur updateCourse:', error);
    res.status(500).json({ message: 'Erreur lors de la modification du cours' });
  }
};

// @desc    Supprimer un cours (ainsi que ses séances et présences associées)
// @route   DELETE /api/courses/:id
// @access  Privé (Enseignant propriétaire)
const deleteCourse = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Identifiant de cours invalide' });
    }

    const course = await Course.findById(id);
    if (!course) {
      return res.status(404).json({ message: 'Cours introuvable' });
    }

    if (course.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Vous ne pouvez supprimer que vos propres cours' });
    }

    const sessions = await Session.find({ courseId: course._id }).select('_id');
    const sessionIds = sessions.map((s) => s._id);

    await Attendance.deleteMany({ sessionId: { $in: sessionIds } });
    await Session.deleteMany({ courseId: course._id });
    await Course.findByIdAndDelete(course._id);

    res.json({ message: 'Cours et données associées supprimés avec succès' });
  } catch (error) {
    console.error('Erreur deleteCourse:', error);
    res.status(500).json({ message: 'Erreur lors de la suppression du cours' });
  }
};

// @desc    Inscrire un étudiant à un cours (par email ou studentId)
// @route   POST /api/courses/:id/students
// @access  Privé (Enseignant propriétaire)
const enrollStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const { studentId, email } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Identifiant de cours invalide' });
    }

    const course = await Course.findById(id);
    if (!course) {
      return res.status(404).json({ message: 'Cours introuvable' });
    }

    if (course.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Vous ne pouvez gérer que vos propres cours' });
    }

    let student = null;
    if (studentId) {
      if (!mongoose.Types.ObjectId.isValid(studentId)) {
        return res.status(400).json({ message: 'Identifiant étudiant invalide' });
      }
      student = await User.findOne({ _id: studentId, role: 'student' });
    } else if (email) {
      student = await User.findOne({ email: email.trim().toLowerCase(), role: 'student' });
    } else {
      return res.status(400).json({ message: "Veuillez fournir l'email ou l'identifiant de l'étudiant" });
    }

    if (!student) {
      return res.status(404).json({ message: 'Étudiant introuvable' });
    }

    const alreadyEnrolled = course.students.some(
      (sId) => sId.toString() === student._id.toString()
    );
    if (alreadyEnrolled) {
      return res.status(409).json({ message: 'Cet étudiant est déjà inscrit à ce cours' });
    }

    course.students.push(student._id);
    await course.save();

    const populated = await Course.findById(course._id)
      .populate('teacherId', 'name email')
      .populate('students', 'name email');

    res.status(201).json({
      message: `${student.name} a été inscrit(e) au cours`,
      course: populated,
    });
  } catch (error) {
    console.error('Erreur enrollStudent:', error);
    res.status(500).json({ message: "Erreur lors de l'inscription de l'étudiant" });
  }
};

// @desc    Retirer un étudiant d'un cours
// @route   DELETE /api/courses/:id/students/:studentId
// @access  Privé (Enseignant propriétaire)
const removeStudentFromCourse = async (req, res) => {
  try {
    const { id, studentId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(studentId)) {
      return res.status(400).json({ message: 'Identifiant invalide' });
    }

    const course = await Course.findById(id);
    if (!course) {
      return res.status(404).json({ message: 'Cours introuvable' });
    }

    if (course.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Vous ne pouvez gérer que vos propres cours' });
    }

    course.students = course.students.filter((s) => s.toString() !== studentId);
    await course.save();

    const populated = await Course.findById(course._id)
      .populate('teacherId', 'name email')
      .populate('students', 'name email');

    res.json({
      message: "Étudiant retiré du cours avec succès",
      course: populated,
    });
  } catch (error) {
    console.error('Erreur removeStudentFromCourse:', error);
    res.status(500).json({ message: "Erreur lors du retrait de l'étudiant" });
  }
};

module.exports = {
  getCourses,
  getAvailableStudents,
  createCourse,
  updateCourse,
  deleteCourse,
  enrollStudent,
  removeStudentFromCourse,
};