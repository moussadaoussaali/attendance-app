const express = require('express');
const router = express.Router();
const {
  getSessions,
  createSession,
  updateSession,
  updateSessionStatus,
  generateSessionQRCode,
  getSessionAttendance,
} = require('../controllers/sessionController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.use(protect);

router.get('/', getSessions);
router.post('/', authorize('teacher'), createSession);
router.put('/:id', authorize('teacher'), updateSession);
router.patch('/:id/status', authorize('teacher'), updateSessionStatus);
router.post('/:id/qrcode', authorize('teacher'), generateSessionQRCode);
router.get('/:id/attendance', authorize('teacher'), getSessionAttendance);

module.exports = router;