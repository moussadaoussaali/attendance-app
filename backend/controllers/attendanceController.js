const crypto = require('crypto');
const mongoose = require('mongoose');
const Attendance = require('../models/Attendance');
const Session = require('../models/Session');
const Course = require('../models/Course');

// @desc    Enregistrer la présence d'un étudiant par QR Code
// @route   POST /api/attendance/checkin
// @access  Privé (Étudiant uniquement - identité extraite du JWT)
const checkInByQR = async (req, res) => {
  try {
    // Supporte { sessionId, token } ou { qrData: '{"sessionId":"...","token":"..."}' }
    let { sessionId, token, qrData } = req.body;

    if (qrData && (!sessionId || !token)) {
      try {
        const parsed = typeof qrData === 'string' ? JSON.parse(qrData) : qrData;
        sessionId = parsed.sessionId;
        token = parsed.token;
      } catch {
        return res.status(400).json({ message: 'Format du QR Code invalide' });
      }
    }

    if (!sessionId || !token) {
      return res.status(400).json({ message: 'Données du QR Code incomplètes' });
    }

    if (!mongoose.Types.ObjectId.isValid(sessionId)) {
      return res.status(400).json({ message: 'QR Code invalide (séance inconnue)' });
    }

    // 1. Vérifier que la séance existe
    const session = await Session.findById(sessionId);
    if (!session) {
      return res.status(404).json({ message: 'Séance introuvable' });
    }

    // 2. Vérifier que la séance est active
    if (session.status !== 'active') {
      return res.status(400).json({
        message: "Impossible de pointer : cette séance n'est pas active ou a été clôturée",
      });
    }

    // 3. Vérifier qu'un QR Code est actif et non expiré
    if (!session.qrTokenHash || !session.qrExpiresAt) {
      return res.status(400).json({
        message: 'Aucun QR Code actif pour cette séance',
      });
    }

    if (new Date() > new Date(session.qrExpiresAt)) {
      return res.status(400).json({
        message: 'Ce QR Code a expiré. Veuillez demander un nouveau code à l’enseignant.',
      });
    }

    // 4. Vérifier l'empreinte du jeton (SHA-256 + comparaison temps constant)
    const incomingHash = crypto.createHash('sha256').update(String(token)).digest('hex');
    const hashBufferA = Buffer.from(incomingHash, 'hex');
    const hashBufferB = Buffer.from(session.qrTokenHash, 'hex');

    const isTokenMatch =
      hashBufferA.length === hashBufferB.length &&
      crypto.timingSafeEqual(hashBufferA, hashBufferB);

    if (!isTokenMatch) {
      return res.status(400).json({
        message: 'QR Code invalide ou obsolète',
      });
    }

    // 5. Vérifier que le cours existe, est actif, et que l'étudiant (du JWT) y est inscrit
    const course = await Course.findById(session.courseId);
    if (!course || !course.isActive) {
      return res.status(404).json({ message: 'Cours associé introuvable ou désactivé' });
    }

    const isEnrolled = course.students.some(
      (id) => id.toString() === req.user._id.toString()
    );
    if (!isEnrolled) {
      return res.status(403).json({
        message: "Pointage refusé : vous n'êtes pas inscrit à ce cours",
      });
    }

    // 6. Vérifier l'absence de pointage multiple (doublon)
    const existingAttendance = await Attendance.findOne({
      studentId: req.user._id,
      sessionId: session._id,
    });
    if (existingAttendance) {
      return res.status(409).json({
        message: 'Votre présence a déjà été enregistrée pour cette séance',
      });
    }

    // Enregistrement de la présence avec l'ID du JWT uniquement
    const attendance = await Attendance.create({
      studentId: req.user._id,
      sessionId: session._id,
      status: 'present',
      checkInTime: new Date(),
      method: 'QR',
    });

    res.status(201).json({
      message: 'Présence enregistrée avec succès !',
      attendance: {
        _id: attendance._id,
        courseName: course.name,
        sessionDate: session.date,
        startTime: session.startTime,
        endTime: session.endTime,
        checkInTime: attendance.checkInTime,
        method: attendance.method,
        status: attendance.status,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'Votre présence a déjà été enregistrée pour cette séance',
      });
    }
    console.error('Erreur checkInByQR:', error);
    res.status(500).json({ message: 'Erreur lors de l’enregistrement de la présence' });
  }
};

// @desc    Corriger manuellement la présence d'un étudiant
// @route   PATCH /api/attendance/manual
// @access  Privé (Enseignant propriétaire du cours)
const manualAttendance = async (req, res) => {
  try {
    const { sessionId, studentId, present } = req.body;

    if (!sessionId || !studentId || typeof present !== 'boolean') {
      return res.status(400).json({
        message: 'Veuillez fournir sessionId, studentId et present (true/false)',
      });
    }

    if (
      !mongoose.Types.ObjectId.isValid(sessionId) ||
      !mongoose.Types.ObjectId.isValid(studentId)
    ) {
      return res.status(400).json({ message: 'Identifiant invalide' });
    }

    const session = await Session.findById(sessionId).populate('courseId');
    if (!session) {
      return res.status(404).json({ message: 'Séance introuvable' });
    }

    if (session.courseId.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Action non autorisée pour ce cours' });
    }

    const isEnrolled = session.courseId.students.some(
      (id) => id.toString() === studentId
    );
    if (!isEnrolled) {
      return res.status(400).json({ message: "Cet étudiant n'est pas inscrit à ce cours" });
    }

    if (present) {
      const existing = await Attendance.findOne({ studentId, sessionId });
      if (!existing) {
        await Attendance.create({
          studentId,
          sessionId,
          status: 'present',
          checkInTime: new Date(),
          method: 'manual',
        });
      }
      return res.json({ message: 'Étudiant marqué présent manuellement' });
    } else {
      await Attendance.findOneAndDelete({ studentId, sessionId });
      return res.json({ message: 'Présence retirée (étudiant marqué absent)' });
    }
  } catch (error) {
    console.error('Erreur manualAttendance:', error);
    res.status(500).json({ message: 'Erreur lors de la correction manuelle' });
  }
};

// @desc    Consulter mes présences et statistiques personnelles
// @route   GET /api/attendance/me
// @access  Privé (Étudiant uniquement)
const getMyAttendance = async (req, res) => {
  try {
    const courses = await Course.find({
      students: req.user._id,
      isActive: true,
    }).populate('teacherId', 'name email');

    const courseIds = courses.map((c) => c._id);

    const sessions = await Session.find({ courseId: { $in: courseIds } })
      .select('-qrTokenHash')
      .populate('courseId', 'name')
      .sort({ date: -1, startTime: -1 });

    const myAttendances = await Attendance.find({ studentId: req.user._id });
    const attendanceMap = new Map();
    myAttendances.forEach((a) => {
      attendanceMap.set(a.sessionId.toString(), a);
    });

    let attendedCount = 0;
    let missedCount = 0;

    const history = sessions.map((session) => {
      const record = attendanceMap.get(session._id.toString());
      let attendanceStatus = 'upcoming';

      if (record) {
        attendanceStatus = 'present';
        attendedCount++;
      } else if (session.status === 'completed') {
        attendanceStatus = 'absent';
        missedCount++;
      } else if (session.status === 'active') {
        attendanceStatus = 'pending'; // Séance en cours, pas encore pointé
      }

      return {
        sessionId: session._id,
        courseId: session.courseId._id,
        courseName: session.courseId.name,
        date: session.date,
        startTime: session.startTime,
        endTime: session.endTime,
        sessionStatus: session.status,
        attendanceStatus,
        checkInTime: record ? record.checkInTime : null,
        method: record ? record.method : null,
      };
    });

    const totalFinishedOrAttended = attendedCount + missedCount;
    const attendanceRate =
      totalFinishedOrAttended > 0
        ? Math.round((attendedCount / totalFinishedOrAttended) * 100)
        : 100;

    res.json({
      stats: {
        coursesCount: courses.length,
        attendedCount,
        missedCount,
        attendanceRate,
      },
      courses,
      history,
    });
  } catch (error) {
    console.error('Erreur getMyAttendance:', error);
    res.status(500).json({ message: 'Erreur lors de la récupération de vos présences' });
  }
};

module.exports = {
  checkInByQR,
  manualAttendance,
  getMyAttendance,
};