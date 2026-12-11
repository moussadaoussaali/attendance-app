const crypto = require('crypto');
const mongoose = require('mongoose');
const QRCode = require('qrcode');
const Session = require('../models/Session');
const Course = require('../models/Course');
const Attendance = require('../models/Attendance');

// Utilitaire interne : générer et enregistrer un jeton temporaire haché en base
const issueQrTokenForSession = async (session, durationMinutes = 5) => {
  const validMinutes = Math.min(Math.max(Number(durationMinutes) || 5, 0.25), 180);
  const rawToken = crypto.randomBytes(32).toString('hex');
  const qrTokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const qrExpiresAt = new Date(Date.now() + validMinutes * 60 * 1000);

  session.qrTokenHash = qrTokenHash;
  session.qrExpiresAt = qrExpiresAt;
  await session.save();

  // Le QR Code contient uniquement sessionId et token temporaire (jamais de JWT ni de données perso)
  const payload = JSON.stringify({
    sessionId: session._id.toString(),
    token: rawToken,
  });

  const qrCodeDataUrl = await QRCode.toDataURL(payload, {
    width: 320,
    margin: 2,
  });

  return { qrCodeDataUrl, qrExpiresAt, durationMinutes: validMinutes };
};

// @desc    Lister les séances autorisées (option ?courseId=...)
// @route   GET /api/sessions
// @access  Privé
const getSessions = async (req, res) => {
  try {
    const { courseId } = req.query;
    let allowedCourseIds = [];

    if (req.user.role === 'teacher') {
      const courses = await Course.find({ teacherId: req.user._id }).select('_id');
      allowedCourseIds = courses.map((c) => c._id.toString());
    } else {
      const courses = await Course.find({
        students: req.user._id,
        isActive: true,
      }).select('_id');
      allowedCourseIds = courses.map((c) => c._id.toString());
    }

    let filter = { courseId: { $in: allowedCourseIds } };
    if (courseId) {
      if (!mongoose.Types.ObjectId.isValid(courseId)) {
        return res.status(400).json({ message: 'Identifiant de cours invalide' });
      }
      if (!allowedCourseIds.includes(courseId)) {
        return res.status(403).json({ message: 'Accès non autorisé aux séances de ce cours' });
      }
      filter = { courseId };
    }

    // Ne jamais exposer qrTokenHash
    const sessions = await Session.find(filter)
      .select('-qrTokenHash')
      .populate('courseId', 'name description isActive')
      .sort({ date: -1, startTime: -1 });

    res.json({ sessions });
  } catch (error) {
    console.error('Erreur getSessions:', error);
    res.status(500).json({ message: 'Erreur lors de la récupération des séances' });
  }
};

// @desc    Créer une séance
// @route   POST /api/sessions
// @access  Privé (Enseignant propriétaire du cours)
const createSession = async (req, res) => {
  try {
    const { courseId, date, startTime, endTime } = req.body;

    if (!courseId || !date || !startTime || !endTime) {
      return res.status(400).json({
        message: 'Veuillez fournir courseId, la date, l’heure de début et l’heure de fin',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({ message: 'Identifiant de cours invalide' });
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ message: 'Cours introuvable' });
    }

    if (course.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Vous ne pouvez créer des séances que pour vos propres cours' });
    }

    const session = await Session.create({
      courseId,
      date: new Date(date),
      startTime,
      endTime,
      status: 'scheduled',
    });

    const populated = await Session.findById(session._id)
      .select('-qrTokenHash')
      .populate('courseId', 'name description');

    res.status(201).json({
      message: 'Séance créée avec succès',
      session: populated,
    });
  } catch (error) {
    console.error('Erreur createSession:', error);
    res.status(500).json({ message: 'Erreur lors de la création de la séance' });
  }
};

// @desc    Modifier les informations d'une séance
// @route   PUT /api/sessions/:id
// @access  Privé (Enseignant propriétaire)
const updateSession = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Identifiant de séance invalide' });
    }

    const session = await Session.findById(id).populate('courseId');
    if (!session) {
      return res.status(404).json({ message: 'Séance introuvable' });
    }

    if (session.courseId.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Action non autorisée pour cette séance' });
    }

    const { date, startTime, endTime } = req.body;
    if (date) session.date = new Date(date);
    if (startTime) session.startTime = startTime;
    if (endTime) session.endTime = endTime;

    await session.save();

    const populated = await Session.findById(session._id)
      .select('-qrTokenHash')
      .populate('courseId', 'name description');

    res.json({
      message: 'Séance modifiée avec succès',
      session: populated,
    });
  } catch (error) {
    console.error('Erreur updateSession:', error);
    res.status(500).json({ message: 'Erreur lors de la modification de la séance' });
  }
};

// @desc    Activer ou clôturer une séance (génère aussi un QR si activée)
// @route   PATCH /api/sessions/:id/status
// @access  Privé (Enseignant propriétaire)
const updateSessionStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, durationMinutes } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Identifiant de séance invalide' });
    }

    if (!['scheduled', 'active', 'completed'].includes(status)) {
      return res.status(400).json({
        message: 'Statut invalide (valeurs autorisées : scheduled, active, completed)',
      });
    }

    const session = await Session.findById(id).populate('courseId');
    if (!session) {
      return res.status(404).json({ message: 'Séance introuvable' });
    }

    if (session.courseId.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Action non autorisée pour cette séance' });
    }

    session.status = status;

    let qrData = null;
    if (status === 'active') {
      // Section 4.1 : lorsqu'un enseignant active une séance, générer un jeton temporaire
      qrData = await issueQrTokenForSession(session, durationMinutes || 5);
    } else if (status === 'completed' || status === 'scheduled') {
      // Désactiver tout QR existant lors de la clôture
      session.qrTokenHash = null;
      session.qrExpiresAt = null;
      await session.save();
    }

    const updated = await Session.findById(session._id)
      .select('-qrTokenHash')
      .populate('courseId', 'name description');

    res.json({
      message:
        status === 'active'
          ? 'Séance activée avec succès'
          : status === 'completed'
          ? 'Séance clôturée avec succès'
          : 'Statut de la séance mis à jour',
      session: updated,
      ...(qrData ? { qr: qrData } : {}),
    });
  } catch (error) {
    console.error('Erreur updateSessionStatus:', error);
    res.status(500).json({ message: 'Erreur lors du changement de statut de la séance' });
  }
};

// @desc    Générer (ou régénérer) un QR Code temporaire pour une séance active
// @route   POST /api/sessions/:id/qrcode
// @access  Privé (Enseignant propriétaire)
const generateSessionQRCode = async (req, res) => {
  try {
    const { id } = req.params;
    const { durationMinutes } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Identifiant de séance invalide' });
    }

    const session = await Session.findById(id).populate('courseId');
    if (!session) {
      return res.status(404).json({ message: 'Séance introuvable' });
    }

    if (session.courseId.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Action non autorisée pour cette séance' });
    }

    if (session.status !== 'active') {
      return res.status(400).json({
        message: 'La séance doit être active ("En cours") pour générer un QR Code',
      });
    }

    const qrData = await issueQrTokenForSession(session, durationMinutes || 5);

    res.json({
      message: 'QR Code temporaire généré avec succès',
      sessionId: session._id,
      ...qrData,
    });
  } catch (error) {
    console.error('Erreur generateSessionQRCode:', error);
    res.status(500).json({ message: 'Erreur lors de la génération du QR Code' });
  }
};

// @desc    Consulter les présences et absences d'une séance
// @route   GET /api/sessions/:id/attendance
// @access  Privé (Enseignant propriétaire)
const getSessionAttendance = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Identifiant de séance invalide' });
    }

    const session = await Session.findById(id)
      .select('-qrTokenHash')
      .populate({
        path: 'courseId',
        populate: { path: 'students', select: '_id name email' },
      });

    if (!session) {
      return res.status(404).json({ message: 'Séance introuvable' });
    }

    if (session.courseId.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Accès refusé aux présences de cette séance' });
    }

    const attendances = await Attendance.find({ sessionId: session._id }).populate(
      'studentId',
      '_id name email'
    );

    const attendanceMap = new Map();
    attendances.forEach((a) => {
      if (a.studentId) {
        attendanceMap.set(a.studentId._id.toString(), a);
      }
    });

    const enrolledStudents = session.courseId.students || [];
    const presentStudents = [];
    const absentStudents = [];

    enrolledStudents.forEach((student) => {
      const record = attendanceMap.get(student._id.toString());
      if (record) {
        presentStudents.push({
          _id: student._id,
          name: student.name,
          email: student.email,
          status: 'present',
          checkInTime: record.checkInTime,
          method: record.method,
          attendanceId: record._id,
        });
      } else {
        absentStudents.push({
          _id: student._id,
          name: student.name,
          email: student.email,
          status: 'absent',
        });
      }
    });

    const totalEnrolled = enrolledStudents.length;
    const presentCount = presentStudents.length;
    const absentCount = absentStudents.length;
    const attendanceRate =
      totalEnrolled > 0 ? Math.round((presentCount / totalEnrolled) * 100) : 0;

    res.json({
      session: {
        _id: session._id,
        date: session.date,
        startTime: session.startTime,
        endTime: session.endTime,
        status: session.status,
        course: {
          _id: session.courseId._id,
          name: session.courseId.name,
          description: session.courseId.description,
        },
      },
      summary: {
        totalEnrolled,
        presentCount,
        absentCount,
        attendanceRate,
      },
      presentStudents,
      absentStudents,
    });
  } catch (error) {
    console.error('Erreur getSessionAttendance:', error);
    res.status(500).json({ message: 'Erreur lors de la récupération des présences' });
  }
};

module.exports = {
  getSessions,
  createSession,
  updateSession,
  updateSessionStatus,
  generateSessionQRCode,
  getSessionAttendance,
};