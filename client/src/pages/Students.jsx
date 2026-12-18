import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, RefreshCw, X, Lock } from 'lucide-react';
import SearchBar from '../components/SearchBar';
import StudentTable from '../components/StudentTable';
import StudentForm from '../components/StudentForm';
import Pagination from '../components/Pagination';
import {
  createStudent,
  deleteStudent,
  getAllStudents,
  getStudentById,
  patchStudent,
  updateStudent,
} from '../services/studentService';
import { useAuth } from '../context/useAuth';

export default function Students({ addToast }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();

  const [students, setStudents] = useState([]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(
    searchParams.get('search') || ''
  );
  const [sort, setSort] = useState('createdAt');
  const [order, setOrder] = useState('desc');
  const [statusFilter, setStatusFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [viewingStudent, setViewingStudent] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);

  const [confirmDeleteStudent, setConfirmDeleteStudent] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getAllStudents({
        page,
        limit,
        search: debouncedSearch,
        sort,
        order,
        isActive: statusFilter,
      });
      setStudents(response.data || []);
      setTotal(response.total ?? 0);
      setTotalPages(response.totalPages ?? 0);
    } catch (err) {
      setError(err.message || 'Failed to load students.');
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, sort, order, statusFilter]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const handleSearchChange = (value) => {
    setSearchInput(value);
    if (value) {
      setSearchParams({ search: value }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const openAddModal = () => {
    setEditingStudent(null);
    setFormError('');
    setFormModalOpen(true);
  };

  const openEditModal = (student) => {
    setEditingStudent(student);
    setFormError('');
    setFormModalOpen(true);
  };

  const handleFormSubmit = async (payload) => {
    setFormSubmitting(true);
    setFormError('');
    try {
      if (editingStudent) {
        const id = editingStudent._id || editingStudent.id;
        await updateStudent(id, payload);
        addToast('Student record updated successfully.', 'success');
      } else {
        await createStudent(payload);
        addToast('Student created successfully.', 'success');
      }
      setFormModalOpen(false);
      setEditingStudent(null);
      await fetchStudents();
    } catch (err) {
      setFormError(err.message || 'Failed to save student record.');
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleViewStudent = async (student) => {
    const id = student._id || student.id;
    setViewLoading(true);
    setViewingStudent(student);
    try {
      const fresh = await getStudentById(id);
      if (fresh) setViewingStudent(fresh);
    } catch (err) {
      addToast(err.message || 'Could not load latest student details.', 'error');
    } finally {
      setViewLoading(false);
    }
  };

  const handleToggleActive = async (student) => {
    const id = student._id || student.id;
    setBusyId(id);
    try {
      const updated = await patchStudent(id, { isActive: !student.isActive });
      addToast(
        `${updated.name} marked as ${updated.isActive ? 'Active' : 'Inactive'}.`,
        'success'
      );
      await fetchStudents();
    } catch (err) {
      addToast(err.message || 'Failed to update student status.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteStudent) return;
    const id = confirmDeleteStudent._id || confirmDeleteStudent.id;
    setBusyId(id);
    try {
      await deleteStudent(id);
      addToast(`Deleted ${confirmDeleteStudent.name}.`, 'success');
      setConfirmDeleteStudent(null);
      if (students.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        await fetchStudents();
      }
    } catch (err) {
      addToast(err.message || 'Failed to delete student.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Students Directory</h1>
          <p className="page-subtitle">
            Server-driven pagination, name search, sorting, and full CRUD management.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-outline"
            onClick={fetchStudents}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
          {isAuthenticated && (
            <button type="button" className="btn btn-teal" onClick={openAddModal}>
              <Plus size={17} />
              Add Student
            </button>
          )}
        </div>
      </div>

      {!isAuthenticated && (
        <div className="alert alert-info">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
            <Lock size={16} />
            Read-only mode: sign in to create, edit, patch, or delete student records.
          </span>
          <Link to="/login" className="btn btn-primary btn-sm">
            Sign In
          </Link>
        </div>
      )}

      <div className="card">
        <SearchBar
          search={searchInput}
          onSearchChange={handleSearchChange}
          sort={sort}
          onSortChange={(val) => {
            setSort(val);
            setPage(1);
          }}
          order={order}
          onOrderChange={(val) => {
            setOrder(val);
            setPage(1);
          }}
          statusFilter={statusFilter}
          onStatusFilterChange={(val) => {
            setStatusFilter(val);
            setPage(1);
          }}
        />

        {error && (
          <div className="alert alert-error" role="alert">
            <span>{error}</span>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={fetchStudents}
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="state-box" role="status">
            Loading student records...
          </div>
        ) : students.length === 0 ? (
          <div className="state-box">
            No students matched your current filters.
          </div>
        ) : (
          <StudentTable
            students={students}
            isAuthenticated={isAuthenticated}
            onView={handleViewStudent}
            onEdit={openEditModal}
            onToggleActive={handleToggleActive}
            onDelete={setConfirmDeleteStudent}
            busyId={busyId}
          />
        )}

        <Pagination
          page={page}
          limit={limit}
          total={total}
          totalPages={totalPages}
          onPageChange={setPage}
          onLimitChange={(nextLimit) => {
            setLimit(nextLimit);
            setPage(1);
          }}
        />
      </div>

      {formModalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="student-form-modal-title">
          <div className="modal-panel">
            <div className="modal-header">
              <h2 id="student-form-modal-title" className="modal-title">
                {editingStudent ? 'Edit Student Record' : 'Add New Student'}
              </h2>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setFormModalOpen(false)}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>
            <StudentForm
              initialData={editingStudent}
              onSubmit={handleFormSubmit}
              onCancel={() => setFormModalOpen(false)}
              submitting={formSubmitting}
              serverError={formError}
            />
          </div>
        </div>
      )}

      {viewingStudent && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="view-student-title">
          <div className="modal-panel">
            <div className="modal-header">
              <h2 id="view-student-title" className="modal-title">
                Student Profile
              </h2>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setViewingStudent(null)}
                aria-label="Close profile"
              >
                <X size={16} />
              </button>
            </div>

            {viewLoading ? (
              <div className="state-box">Refreshing profile...</div>
            ) : (
              <div className="form-grid">
                <div>
                  <div className="stat-label">Full Name</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                    {viewingStudent.name}
                  </div>
                </div>
                <div className="form-row-2">
                  <div>
                    <div className="stat-label">Roll Number</div>
                    <div className="mono">{viewingStudent.rollNumber}</div>
                  </div>
                  <div>
                    <div className="stat-label">Status</div>
                    <span
                      className={`badge ${
                        viewingStudent.isActive ? 'badge-active' : 'badge-inactive'
                      }`}
                    >
                      {viewingStudent.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
                <div className="form-row-2">
                  <div>
                    <div className="stat-label">Email</div>
                    <div>{viewingStudent.email}</div>
                  </div>
                  <div>
                    <div className="stat-label">Average Marks</div>
                    <div>
                      {viewingStudent.averageMarks !== null &&
                      viewingStudent.averageMarks !== undefined
                        ? `${viewingStudent.averageMarks}%`
                        : 'No marks recorded'}
                    </div>
                  </div>
                </div>
                <div>
                  <div className="stat-label" style={{ marginBottom: '0.45rem' }}>
                    Subject Marks
                  </div>
                  {!viewingStudent.marks || viewingStudent.marks.length === 0 ? (
                    <p className="recent-meta" style={{ margin: 0 }}>
                      No subject scores recorded for this student.
                    </p>
                  ) : (
                    <div className="recent-list">
                      {viewingStudent.marks.map((m, idx) => (
                        <div className="recent-item" key={idx}>
                          <span>{m.subject}</span>
                          <span className="badge badge-marks">{m.score} / 100</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {confirmDeleteStudent && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="delete-confirm-title">
          <div className="modal-panel" style={{ maxWidth: '440px' }}>
            <div className="modal-header">
              <h2 id="delete-confirm-title" className="modal-title">
                Confirm Deletion
              </h2>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setConfirmDeleteStudent(null)}
                aria-label="Cancel deletion"
              >
                <X size={16} />
              </button>
            </div>
            <p style={{ marginTop: 0 }}>
              Are you sure you want to permanently delete{' '}
              <strong>{confirmDeleteStudent.name}</strong> (
              <span className="mono">{confirmDeleteStudent.rollNumber}</span>)?
              This action cannot be undone.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setConfirmDeleteStudent(null)}
                disabled={Boolean(busyId)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleConfirmDelete}
                disabled={Boolean(busyId)}
              >
                {busyId ? 'Deleting...' : 'Delete Student'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
