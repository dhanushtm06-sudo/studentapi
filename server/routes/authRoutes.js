const express = require('express');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateRequest');
const { validateRegister, validateLogin } = require('../validators/authValidators');

function createAuthRouter(authLimiter, verifyCookieCsrf) {
  const router = express.Router();

  router.use(authLimiter);

  router.post('/register', validateRegister, validateRequest, authController.register);
  router.post('/login', validateLogin, validateRequest, authController.login);
  router.post('/refresh', verifyCookieCsrf, authController.refresh);
  router.post('/logout', verifyCookieCsrf, authController.logout);
  router.get('/me', authenticate, authController.getCurrentUser);

  return router;
}

module.exports = createAuthRouter;
