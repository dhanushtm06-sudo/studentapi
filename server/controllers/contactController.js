const Contact = require('../models/Contact');

async function submitContact(req, res, next) {
  try {
    const { name, email, subject, message } = req.body;
    const contact = await Contact.create({
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      subject: String(subject).trim(),
      message: String(message).trim(),
    });

    return res.status(201).json({
      success: true,
      data: contact,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  submitContact,
};
