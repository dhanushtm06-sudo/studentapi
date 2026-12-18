const { body, param, query } = require('express-validator');

const ALLOWED_SORT_FIELDS = ['name', 'rollNumber', 'email', 'enrolledAt', 'marks', 'createdAt'];

const validateStudentId = [
  param('id').isMongoId().withMessage('Invalid student ID format'),
];

const validateListStudentsQuery = [
  query('page')
    .optional()
    .isInt({ min: 1, max: 10000 })
    .withMessage('page must be an integer between 1 and 10000')
    .toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('limit must be an integer between 1 and 100')
    .toInt(),
  query('search')
    .optional()
    .isString()
    .withMessage('search must be a string')
    .trim()
    .isLength({ max: 100 })
    .withMessage('search cannot exceed 100 characters'),
  query('sort')
    .optional()
    .isIn(ALLOWED_SORT_FIELDS)
    .withMessage(`sort must be one of: ${ALLOWED_SORT_FIELDS.join(', ')}`),
  query('order')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('order must be either asc or desc'),
  query('isActive')
    .optional()
    .isIn(['true', 'false'])
    .withMessage('isActive must be true or false'),
];

const marksRules = (isOptional = true) => {
  const base = body('marks');
  return [
    (isOptional ? base.optional() : base.exists())
      .isArray({ max: 50 })
      .withMessage('marks must be an array with at most 50 entries'),
    body('marks.*.subject')
      .isString()
      .withMessage('Each mark subject must be a string')
      .trim()
      .notEmpty()
      .withMessage('Each mark entry must include a subject')
      .isLength({ max: 80 })
      .withMessage('Subject cannot exceed 80 characters'),
    body('marks.*.score')
      .isFloat({ min: 0, max: 100 })
      .withMessage('Each mark score must be a number between 0 and 100')
      .toFloat(),
  ];
};

const validateCreateOrPutStudent = [
  body('name')
    .exists({ values: 'falsy' })
    .withMessage('Student name is required')
    .isString()
    .withMessage('Name must be a string')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('rollNumber')
    .exists({ values: 'falsy' })
    .withMessage('Roll number is required')
    .isString()
    .withMessage('Roll number must be a string')
    .trim()
    .isLength({ min: 2, max: 30 })
    .withMessage('Roll number must be between 2 and 30 characters'),
  body('email')
    .exists({ values: 'falsy' })
    .withMessage('Email is required')
    .isString()
    .withMessage('Email must be a string')
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage('Please provide a valid email address'),
  ...marksRules(true),
  body('enrolledAt')
    .optional()
    .isISO8601()
    .withMessage('enrolledAt must be a valid ISO 8601 date')
    .toDate(),
  body('isActive')
    .optional()
    .isBoolean({ strict: true })
    .withMessage('isActive must be a boolean'),
];

const validatePatchStudent = [
  body()
    .custom((value) => {
      if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new Error('Request body must be a JSON object');
      }
      const allowed = ['name', 'rollNumber', 'email', 'marks', 'enrolledAt', 'isActive'];
      const hasAny = allowed.some((key) => Object.prototype.hasOwnProperty.call(value, key));
      if (!hasAny) {
        throw new Error('Provide at least one updatable field: name, rollNumber, email, marks, enrolledAt, or isActive');
      }
      return true;
    }),
  body('name')
    .optional()
    .isString()
    .withMessage('Name must be a string')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('rollNumber')
    .optional()
    .isString()
    .withMessage('Roll number must be a string')
    .trim()
    .isLength({ min: 2, max: 30 })
    .withMessage('Roll number must be between 2 and 30 characters'),
  body('email')
    .optional()
    .isString()
    .withMessage('Email must be a string')
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage('Please provide a valid email address'),
  ...marksRules(true),
  body('enrolledAt')
    .optional()
    .isISO8601()
    .withMessage('enrolledAt must be a valid ISO 8601 date')
    .toDate(),
  body('isActive')
    .optional()
    .isBoolean({ strict: true })
    .withMessage('isActive must be a boolean'),
];

module.exports = {
  ALLOWED_SORT_FIELDS,
  validateStudentId,
  validateListStudentsQuery,
  validateCreateOrPutStudent,
  validatePatchStudent,
};
