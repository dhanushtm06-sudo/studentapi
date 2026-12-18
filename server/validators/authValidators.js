const { body } = require('express-validator');

const validateRegister = [
  body('name')
    .exists({ values: 'falsy' })
    .withMessage('Name is required')
    .isString()
    .withMessage('Name must be a string')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .exists({ values: 'falsy' })
    .withMessage('Email is required')
    .isString()
    .withMessage('Email must be a string')
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage('Please provide a valid email address'),
  body('password')
    .exists({ values: 'falsy' })
    .withMessage('Password is required')
    .isString()
    .withMessage('Password must be a string')
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be between 8 and 128 characters'),
];

const validateLogin = [
  body('email')
    .exists({ values: 'falsy' })
    .withMessage('Email is required')
    .isString()
    .withMessage('Email must be a string')
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage('Please provide a valid email address'),
  body('password')
    .exists({ values: 'falsy' })
    .withMessage('Password is required')
    .isString()
    .withMessage('Password must be a string')
    .notEmpty()
    .withMessage('Password is required'),
];

const validateContact = [
  body('name')
    .exists({ values: 'falsy' })
    .withMessage('Name is required')
    .isString()
    .withMessage('Name must be a string')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .exists({ values: 'falsy' })
    .withMessage('Email is required')
    .isString()
    .withMessage('Email must be a string')
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage('Please provide a valid email address'),
  body('subject')
    .exists({ values: 'falsy' })
    .withMessage('Subject is required')
    .isString()
    .withMessage('Subject must be a string')
    .trim()
    .isLength({ min: 2, max: 150 })
    .withMessage('Subject must be between 2 and 150 characters'),
  body('message')
    .exists({ values: 'falsy' })
    .withMessage('Message is required')
    .isString()
    .withMessage('Message must be a string')
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('Message must be between 10 and 2000 characters'),
];

module.exports = {
  validateRegister,
  validateLogin,
  validateContact,
};
