const express = require('express');
const contactController = require('../controllers/contactController');
const validateRequest = require('../middleware/validateRequest');
const { validateContact } = require('../validators/authValidators');

const router = express.Router();

router.post('/', validateContact, validateRequest, contactController.submitContact);

module.exports = router;
