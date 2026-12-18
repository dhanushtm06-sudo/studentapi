import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function toDateInputValue(isoDate) {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

export default function StudentForm({
  initialData = null,
  onSubmit,
  onCancel,
  submitting = false,
  serverError = '',
}) {
  const [name, setName] = useState(initialData?.name || '');
  const [rollNumber, setRollNumber] = useState(initialData?.rollNumber || '');
  const [email, setEmail] = useState(initialData?.email || '');
  const [enrolledAt, setEnrolledAt] = useState(
    toDateInputValue(initialData?.enrolledAt) || new Date().toISOString().slice(0, 10)
  );
  const [isActive, setIsActive] = useState(
    typeof initialData?.isActive === 'boolean' ? initialData.isActive : true
  );
  const [marks, setMarks] = useState(
    Array.isArray(initialData?.marks)
      ? initialData.marks.map((m) => ({
          subject: m.subject || '',
          score: m.score !== undefined ? String(m.score) : '',
        }))
      : []
  );
  const [errors, setErrors] = useState({});

  const addMarkRow = () => {
    setMarks((prev) => [...prev, { subject: '', score: '' }]);
  };

  const removeMarkRow = (index) => {
    setMarks((prev) => prev.filter((_, idx) => idx !== index));
  };

  const updateMarkRow = (index, field, value) => {
    setMarks((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  };

  const validate = () => {
    const nextErrors = {};
    if (!name.trim() || name.trim().length < 2) {
      nextErrors.name = 'Name must be at least 2 characters.';
    }
    if (!rollNumber.trim() || rollNumber.trim().length < 2) {
      nextErrors.rollNumber = 'Roll number must be at least 2 characters.';
    }
    if (!email.trim() || !EMAIL_REGEX.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }

    const markErrors = [];
    marks.forEach((row, idx) => {
      const scoreNum = Number(row.score);
      if (!row.subject.trim()) {
        markErrors.push(`Row ${idx + 1}: subject is required.`);
      } else if (row.score === '' || Number.isNaN(scoreNum) || scoreNum < 0 || scoreNum > 100) {
        markErrors.push(`Row ${idx + 1}: score must be between 0 and 100.`);
      }
    });
    if (markErrors.length > 0) {
      nextErrors.marks = markErrors[0];
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      name: name.trim(),
      rollNumber: rollNumber.trim(),
      email: email.trim().toLowerCase(),
      isActive,
      marks: marks.map((row) => ({
        subject: row.subject.trim(),
        score: Number(row.score),
      })),
    };

    if (enrolledAt) {
      payload.enrolledAt = new Date(enrolledAt).toISOString();
    }

    await onSubmit(payload);
  };

  return (
    <form className="form-grid" onSubmit={handleSubmit} noValidate>
      {serverError && (
        <div className="alert alert-error" role="alert">
          {serverError}
        </div>
      )}

      <div className="form-row-2">
        <div className="field-group">
          <label htmlFor="student-name" className="field-label">
            Full Name *
          </label>
          <input
            id="student-name"
            type="text"
            className="field-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Aarav Sharma"
            required
          />
          {errors.name && <span className="field-error">{errors.name}</span>}
        </div>

        <div className="field-group">
          <label htmlFor="student-roll" className="field-label">
            Roll Number *
          </label>
          <input
            id="student-roll"
            type="text"
            className="field-input"
            value={rollNumber}
            onChange={(e) => setRollNumber(e.target.value)}
            placeholder="e.g. 23CS015"
            required
          />
          {errors.rollNumber && (
            <span className="field-error">{errors.rollNumber}</span>
          )}
        </div>
      </div>

      <div className="form-row-2">
        <div className="field-group">
          <label htmlFor="student-email" className="field-label">
            Email Address *
          </label>
          <input
            id="student-email"
            type="email"
            className="field-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="student@college.edu"
            required
          />
          {errors.email && <span className="field-error">{errors.email}</span>}
        </div>

        <div className="field-group">
          <label htmlFor="student-enrolled" className="field-label">
            Enrolled Date
          </label>
          <input
            id="student-enrolled"
            type="date"
            className="field-input"
            value={enrolledAt}
            onChange={(e) => setEnrolledAt(e.target.value)}
          />
        </div>
      </div>

      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)}
        />
        Student is currently active
      </label>

      <div className="marks-box">
        <div className="marks-header">
          <span className="field-label">Subject Marks (0–100)</span>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={addMarkRow}
          >
            <Plus size={14} />
            Add Subject
          </button>
        </div>

        {marks.length === 0 ? (
          <p className="recent-meta" style={{ margin: 0 }}>
            No marks added yet. Click &ldquo;Add Subject&rdquo; to attach scores.
          </p>
        ) : (
          marks.map((row, idx) => (
            <div className="mark-row" key={idx}>
              <input
                type="text"
                className="field-input"
                placeholder="Subject name"
                aria-label={`Subject ${idx + 1}`}
                value={row.subject}
                onChange={(e) => updateMarkRow(idx, 'subject', e.target.value)}
              />
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                className="field-input"
                placeholder="Score"
                aria-label={`Score ${idx + 1}`}
                value={row.score}
                onChange={(e) => updateMarkRow(idx, 'score', e.target.value)}
              />
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => removeMarkRow(idx)}
                aria-label={`Remove subject ${idx + 1}`}
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))
        )}

        {errors.marks && <span className="field-error">{errors.marks}</span>}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
        {onCancel && (
          <button
            type="button"
            className="btn btn-outline"
            onClick={onCancel}
            disabled={submitting}
          >
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting
            ? 'Saving...'
            : initialData
              ? 'Update Student'
              : 'Create Student'}
        </button>
      </div>
    </form>
  );
}
