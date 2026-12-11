const express = require('express');
const router = express.Router();
const {
  getCourseStatistics,
  getTeacherDashboardStats,
} = require('../controllers/statisticsController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.use(protect, authorize('teacher'));

router.get('/teacher', getTeacherDashboardStats);
router.get('/courses/:id', getCourseStatistics);

module.exports = router;