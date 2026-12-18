import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import StudentForm from '../components/StudentForm';
import { createStudent } from '../services/studentService';

export default function AddStudentPage({ addToast }) {
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setServerError('');
    try {
      const created = await createStudent(payload);
      addToast(`Created student ${created.name}.`, 'success');
      navigate('/students');
    } catch (err) {
      setServerError(err.message || 'Failed to create student.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="contact-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Enroll New Student</h1>
          <p className="page-subtitle">
            Protected route — requires an active JWT access token.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-outline"
          onClick={() => navigate('/students')}
        >
          <ArrowLeft size={16} />
          Back to Students
        </button>
      </div>

      <div className="card">
        <StudentForm
          onSubmit={handleSubmit}
          onCancel={() => navigate('/students')}
          submitting={submitting}
          serverError={serverError}
        />
      </div>
    </div>
  );
}
