const express = require('express');
const studentController = require('../controllers/studentController');
const { authenticate } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateRequest');
const {
  validateStudentId,
  validateListStudentsQuery,
  validateCreateOrPutStudent,
  validatePatchStudent,
} = require('../validators/studentValidators');

const router = express.Router();

// Read-only endpoints (public for lab demonstration; write endpoints require JWT)
router.get('/stats', studentController.getStudentStats);
router.get('/', validateListStudentsQuery, validateRequest, studentController.listStudents);
router.get('/:id', validateStudentId, validateRequest, studentController.getStudentById);

// Protected write endpoints
router.post(
  '/',
  authenticate,
  validateCreateOrPutStudent,
  validateRequest,
  studentController.createStudent
);

router.put(
  '/:id',
  authenticate,
  validateStudentId,
  validateCreateOrPutStudent,
  validateRequest,
  studentController.replaceStudent
);

router.patch(
  '/:id',
  authenticate,
  validateStudentId,
  validatePatchStudent,
  validateRequest,
  studentController.patchStudent
);

router.delete(
  '/:id',
  authenticate,
  validateStudentId,
  validateRequest,
  studentController.deleteStudent
);

module.exports = router;
