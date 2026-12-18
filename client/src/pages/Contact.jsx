import { useState } from 'react';
import { Send } from 'lucide-react';
import { submitContactForm } from '../services/contactService';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Contact({ addToast }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submittedRecord, setSubmittedRecord] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmittedRecord(null);

    if (name.trim().length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (subject.trim().length < 2) {
      setError('Subject must be at least 2 characters.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Message must be at least 10 characters.');
      return;
    }

    setLoading(true);
    try {
      const saved = await submitContactForm({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        subject: subject.trim(),
        message: message.trim(),
      });
      setSubmittedRecord(saved);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      addToast('Inquiry submitted and saved to database.', 'success');
    } catch (err) {
      setError(err.message || 'Unable to submit contact message.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="contact-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Contact &amp; Support</h1>
          <p className="page-subtitle">
            Submissions are validated and persisted directly to MongoDB via{' '}
            <code className="mono">POST /api/contact</code>.
          </p>
        </div>
      </div>

      <div className="card">
        {submittedRecord && (
          <div className="alert alert-success" role="status">
            <span>
              Message received! Reference ID:{' '}
              <strong className="mono">{submittedRecord._id}</strong>
            </span>
          </div>
        )}

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <form className="form-grid" onSubmit={handleSubmit} noValidate>
          <div className="form-row-2">
            <div className="field-group">
              <label htmlFor="contact-name" className="field-label">
                Name *
              </label>
              <input
                id="contact-name"
                type="text"
                className="field-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor="contact-email" className="field-label">
                Email *
              </label>
              <input
                id="contact-email"
                type="email"
                className="field-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@college.edu"
                required
              />
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="contact-subject" className="field-label">
              Subject *
            </label>
            <input
              id="contact-subject"
              type="text"
              className="field-input"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Lab Evaluation Query"
              required
            />
          </div>

          <div className="field-group">
            <label htmlFor="contact-message" className="field-label">
              Message *
            </label>
            <textarea
              id="contact-message"
              rows={5}
              className="field-textarea"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your message (at least 10 characters)..."
              required
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              <Send size={16} />
              {loading ? 'Sending...' : 'Send Message'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
