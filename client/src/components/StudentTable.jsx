import { Eye, Pencil, Trash2, Power } from 'lucide-react';

function formatDate(isoDate) {
  if (!isoDate) return '—';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function computeAverage(student) {
  if (typeof student.averageMarks === 'number') {
    return student.averageMarks;
  }
  if (!Array.isArray(student.marks) || student.marks.length === 0) {
    return null;
  }
  const sum = student.marks.reduce((acc, m) => acc + Number(m.score || 0), 0);
  return Number((sum / student.marks.length).toFixed(2));
}

export default function StudentTable({
  students,
  isAuthenticated,
  onView,
  onEdit,
  onToggleActive,
  onDelete,
  busyId,
}) {
  return (
    <div className="table-wrap">
      <table className="student-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Roll Number</th>
            <th>Email</th>
            <th>Average Marks</th>
            <th>Enrolled Date</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {students.map((student) => {
            const id = student._id || student.id;
            const avg = computeAverage(student);
            const isBusy = busyId === id;

            return (
              <tr key={id}>
                <td>
                  <strong>{student.name}</strong>
                </td>
                <td className="mono">{student.rollNumber}</td>
                <td>{student.email}</td>
                <td>
                  {avg !== null ? (
                    <span className="badge badge-marks">{avg}%</span>
                  ) : (
                    <span className="badge badge-muted">No marks</span>
                  )}
                </td>
                <td>{formatDate(student.enrolledAt)}</td>
                <td>
                  <span
                    className={`badge ${
                      student.isActive ? 'badge-active' : 'badge-inactive'
                    }`}
                  >
                    {student.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td>
                  <div className="table-actions">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => onView(student)}
                      title="View student details"
                      aria-label={`View ${student.name}`}
                    >
                      <Eye size={14} />
                    </button>
                    {isAuthenticated && (
                      <>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => onEdit(student)}
                          disabled={isBusy}
                          title="Edit student (PUT)"
                          aria-label={`Edit ${student.name}`}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => onToggleActive(student)}
                          disabled={isBusy}
                          title={
                            student.isActive
                              ? 'Mark inactive (PATCH)'
                              : 'Mark active (PATCH)'
                          }
                          aria-label={`Toggle status for ${student.name}`}
                        >
                          <Power size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => onDelete(student)}
                          disabled={isBusy}
                          title="Delete student (DELETE)"
                          aria-label={`Delete ${student.name}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
