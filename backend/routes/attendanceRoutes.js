const express = require('express');
const router = express.Router();
const {
  checkInByQR,
  manualAttendance,
  getMyAttendance,
} = require('../controllers/attendanceController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.use(protect);

router.post('/checkin', authorize('student'), checkInByQR);
router.patch('/manual', authorize('teacher'), manualAttendance);
router.get('/me', authorize('student'), getMyAttendance);

module.exports = router;