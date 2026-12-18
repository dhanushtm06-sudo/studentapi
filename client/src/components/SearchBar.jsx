import { Search, X } from 'lucide-react';

export default function SearchBar({
  search,
  onSearchChange,
  sort,
  onSortChange,
  order,
  onOrderChange,
  statusFilter,
  onStatusFilterChange,
}) {
  return (
    <div className="toolbar">
      <div className="search-input-wrap">
        <Search size={17} className="search-icon" aria-hidden="true" />
        <label htmlFor="student-search" className="sr-only">
          Search students by name
        </label>
        <input
          id="student-search"
          type="text"
          className="search-input"
          placeholder="Search students by name..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        {search && (
          <button
            type="button"
            className="search-clear"
            onClick={() => onSearchChange('')}
            aria-label="Clear search"
          >
            <X size={16} />
          </button>
        )}
      </div>

      <div className="filter-controls">
        <label htmlFor="status-filter" className="sr-only">
          Filter by active status
        </label>
        <select
          id="status-filter"
          className="select-control"
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="true">Active Only</option>
          <option value="false">Inactive Only</option>
        </select>

        <label htmlFor="sort-field" className="sr-only">
          Sort field
        </label>
        <select
          id="sort-field"
          className="select-control"
          value={sort}
          onChange={(e) => onSortChange(e.target.value)}
        >
          <option value="createdAt">Sort: Recently Added</option>
          <option value="name">Sort: Name</option>
          <option value="rollNumber">Sort: Roll Number</option>
          <option value="email">Sort: Email</option>
          <option value="marks">Sort: Average Marks</option>
          <option value="enrolledAt">Sort: Enrolled Date</option>
        </select>

        <label htmlFor="sort-order" className="sr-only">
          Sort order
        </label>
        <select
          id="sort-order"
          className="select-control"
          value={order}
          onChange={(e) => onOrderChange(e.target.value)}
        >
          <option value="desc">Descending</option>
          <option value="asc">Ascending</option>
        </select>
      </div>
    </div>
  );
}
