const express = require('express');
const router = express.Router();
const {
  getCourses,
  getAvailableStudents,
  createCourse,
  updateCourse,
  deleteCourse,
  enrollStudent,
  removeStudentFromCourse,
} = require('../controllers/courseController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.use(protect);

router.get('/', getCourses);
router.get('/students/available', authorize('teacher'), getAvailableStudents);
router.post('/', authorize('teacher'), createCourse);
router.put('/:id', authorize('teacher'), updateCourse);
router.delete('/:id', authorize('teacher'), deleteCourse);
router.post('/:id/students', authorize('teacher'), enrollStudent);
router.delete('/:id/students/:studentId', authorize('teacher'), removeStudentFromCourse);

module.exports = router;