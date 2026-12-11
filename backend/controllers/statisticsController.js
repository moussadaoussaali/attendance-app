const mongoose = require('mongoose');
const Course = require('../models/Course');
const Session = require('../models/Session');
const Attendance = require('../models/Attendance');

// @desc    Statistiques détaillées d'un cours
// @route   GET /api/statistics/courses/:id
// @access  Privé (Enseignant propriétaire)
const getCourseStatistics = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Identifiant de cours invalide' });
    }

    const course = await Course.findById(id).populate('students', '_id name email');
    if (!course) {
      return res.status(404).json({ message: 'Cours introuvable' });
    }

    if (course.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Accès non autorisé aux statistiques de ce cours' });
    }

    const sessions = await Session.find({ courseId: course._id })
      .select('-qrTokenHash')
      .sort({ date: 1, startTime: 1 });

    const sessionIds = sessions.map((s) => s._id);
    const attendances = await Attendance.find({ sessionId: { $in: sessionIds } });

    const totalStudents = course.students.length;

    // Statistiques par séance (pour graphiques Recharts)
    const sessionStats = sessions.map((s, index) => {
      const presentCount = attendances.filter(
        (a) => a.sessionId.toString() === s._id.toString()
      ).length;
      const absentCount = Math.max(totalStudents - presentCount, 0);
      const rate = totalStudents > 0 ? Math.round((presentCount / totalStudents) * 100) : 0;

      return {
        sessionId: s._id,
        label: `Séance ${index + 1}`,
        date: s.date,
        startTime: s.startTime,
        endTime: s.endTime,
        status: s.status,
        presentCount,
        absentCount,
        attendanceRate: rate,
      };
    });

    // Calcul sur les séances réalisées (completed ou active)
    const realizedSessions = sessions.filter((s) => s.status !== 'scheduled');
    const realizedIds = new Set(realizedSessions.map((s) => s._id.toString()));

    const studentStats = course.students.map((student) => {
      const presentCount = attendances.filter(
        (a) =>
          a.studentId.toString() === student._id.toString() &&
          realizedIds.has(a.sessionId.toString())
      ).length;
      const absentCount = Math.max(realizedSessions.length - presentCount, 0);
      const attendanceRate =
        realizedSessions.length > 0
          ? Math.round((presentCount / realizedSessions.length) * 100)
          : 100;

      return {
        studentId: student._id,
        name: student.name,
        email: student.email,
        presentCount,
        absentCount,
        attendanceRate,
      };
    });

    const totalPossible = totalStudents * realizedSessions.length;
    const totalPresentRealized = attendances.filter((a) =>
      realizedIds.has(a.sessionId.toString())
    ).length;
    const averageAttendanceRate =
      totalPossible > 0 ? Math.round((totalPresentRealized / totalPossible) * 100) : 0;

    res.json({
      course: {
        _id: course._id,
        name: course.name,
        description: course.description,
        isActive: course.isActive,
      },
      summary: {
        totalStudents,
        totalSessions: sessions.length,
        realizedSessions: realizedSessions.length,
        averageAttendanceRate,
      },
      sessionStats,
      studentStats,
    });
  } catch (error) {
    console.error('Erreur getCourseStatistics:', error);
    res.status(500).json({ message: 'Erreur lors du calcul des statistiques du cours' });
  }
};

// @desc    Statistiques globales pour le tableau de bord enseignant
// @route   GET /api/statistics/teacher
// @access  Privé (Enseignant)
const getTeacherDashboardStats = async (req, res) => {
  try {
    const courses = await Course.find({ teacherId: req.user._id });
    const courseIds = courses.map((c) => c._id);

    const sessions = await Session.find({ courseId: { $in: courseIds } })
      .select('-qrTokenHash')
      .populate('courseId', 'name students')
      .sort({ date: -1, startTime: -1 });

    const sessionIds = sessions.map((s) => s._id);
    const attendances = await Attendance.find({ sessionId: { $in: sessionIds } });

    const realizedSessions = sessions.filter((s) => s.status !== 'scheduled');

    const courseRates = courses.map((course) => {
      const cSessions = realizedSessions.filter(
        (s) => s.courseId._id.toString() === course._id.toString()
      );
      const cSessionIds = new Set(cSessions.map((s) => s._id.toString()));
      const presentCount = attendances.filter((a) =>
        cSessionIds.has(a.sessionId.toString())
      ).length;
      const totalPossible = course.students.length * cSessions.length;
      const rate = totalPossible > 0 ? Math.round((presentCount / totalPossible) * 100) : 0;

      return {
        courseId: course._id,
        name: course.name,
        studentsCount: course.students.length,
        sessionsCount: cSessions.length,
        attendanceRate: rate,
      };
    });

    const recentSessionsStats = realizedSessions
      .slice(0, 8)
      .reverse()
      .map((s) => {
        const present = attendances.filter(
          (a) => a.sessionId.toString() === s._id.toString()
        ).length;
        const enrolled = s.courseId.students ? s.courseId.students.length : 0;
        const absent = Math.max(enrolled - present, 0);
        return {
          sessionId: s._id,
          courseName: s.courseId.name,
          date: new Date(s.date).toLocaleDateString('fr-FR'),
          present,
          absent,
        };
      });

    res.json({
      summary: {
        coursesCount: courses.length,
        totalSessionsCount: sessions.length,
        realizedSessionsCount: realizedSessions.length,
        activeSessionsCount: sessions.filter((s) => s.status === 'active').length,
      },
      courseRates,
      recentSessionsStats,
    });
  } catch (error) {
    console.error('Erreur getTeacherDashboardStats:', error);
    res.status(500).json({ message: 'Erreur lors du calcul des statistiques globales' });
  }
};

module.exports = { getCourseStatistics, getTeacherDashboardStats };