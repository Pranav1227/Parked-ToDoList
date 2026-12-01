import React, { useRef, useState } from 'react';
import { ArrowUpDown, Check, ChevronDown, CheckSquare, Trash2, X, Archive } from 'lucide-react';
import { CATEGORIES, CATEGORY_COLORS, PRIORITIES, PRIORITY_CONFIG, STATUSES, PROJECT_COLORS } from '../constants';
import { useNotes } from '../context/NotesContext';
import { useProjects } from '../context/ProjectsContext';
import { SegmentedControl } from './common/SegmentedControl';
import { FilterDropdown } from './common/FilterDropdown';
import { ActiveFilters } from './common/ActiveFilters';
import { Popover } from './common/Popover';

export function FilterBar() {
  const {
    view,
    setView,
    activeNotes,
    archivedNotes,
    filteredNotes,
    todayNotes,
    statusFilter,
    setStatusFilter,
    selectedCategories,
    toggleCategoryFilter,
    clearCategoryFilters,
    selectedPriorities,
    togglePriorityFilter,
    clearPriorityFilters,
    selectedProjects,
    toggleProjectFilter,
    clearProjectFilters,
    sortBy,
    setSortBy,
    searchQuery,
    setSearchQuery,
    resetFilters,
    isSelectionMode,
    selectedNoteIds,
    toggleSelectionMode,
    exitSelectionMode,
    selectNotes,
    clearSelection,
    requestBulkDeleteNotes,
    archiveCompletedNotes,
  } = useNotes();

  const { projects, getProject } = useProjects();
  const [isSortOpen, setIsSortOpen] = useState(false);
  const sortTriggerRef = useRef(null);

  if (view === 'archive') {
    return null;
  }

  const doneCount = activeNotes.filter((n) => n.status === 'Done').length;

  // Status counts (based on active non-archived notes)
  const statusOptions = [
    { value: 'All', label: 'All', count: activeNotes.length },
    ...STATUSES.map((st) => ({
      value: st,
      label: st,
      count: activeNotes.filter((n) => n.status === st).length,
    })),
  ];

  // Category options with counts
  const categoryOptions = CATEGORIES.map((cat) => ({
    id: cat,
    label: cat,
    dotColor: CATEGORY_COLORS[cat]?.light || '#FFF1A8',
    count: activeNotes.filter((n) => n.category === cat).length,
  }));

  // Priority options with counts
  const priorityOptions = PRIORITIES.map((p) => ({
    id: p,
    label: p,
    dotColor: PRIORITY_CONFIG[p]?.color,
    count: activeNotes.filter((n) => n.priority === p).length,
  }));

  // Project options with counts
  const projectOptions = [
    {
      id: 'none',
      label: 'No project',
      dotColor: null,
      count: activeNotes.filter((n) => !n.project).length,
    },
    ...projects.map((proj) => ({
      id: proj.id,
      label: proj.name,
      dotColor: PROJECT_COLORS[proj.colorIndex % 8]?.dot || '#64748B',
      count: activeNotes.filter((n) => n.project === proj.id).length,
    })),
  ];

  // Sort options
  const sortOptions = [
    { id: 'order', label: 'Manual order' },
    { id: 'newest', label: 'Newest first' },
    { id: 'oldest', label: 'Oldest first' },
    { id: 'priority', label: 'Priority (High to Low)' },
    { id: 'dueDate', label: 'Due date' },
  ];

  const currentSortLabel = sortOptions.find((s) => s.id === sortBy)?.label || 'Manual order';

  // Build active filter chips for second row
  const activeChips = [];

  if (statusFilter !== 'All') {
    activeChips.push({
      id: `status-${statusFilter}`,
      label: `Status: ${statusFilter}`,
      onRemove: () => setStatusFilter('All'),
    });
  }

  selectedCategories.forEach((cat) => {
    activeChips.push({
      id: `cat-${cat}`,
      label: cat,
      dotColor: CATEGORY_COLORS[cat]?.light,
      onRemove: () => toggleCategoryFilter(cat),
    });
  });

  selectedPriorities.forEach((p) => {
    activeChips.push({
      id: `priority-${p}`,
      label: `${p} Priority`,
      dotColor: PRIORITY_CONFIG[p]?.color,
      onRemove: () => togglePriorityFilter(p),
    });
  });

  selectedProjects.forEach((projId) => {
    if (projId === 'none') {
      activeChips.push({
        id: 'proj-none',
        label: 'No project',
        onRemove: () => toggleProjectFilter('none'),
      });
    } else {
      const proj = getProject(projId);
      if (proj) {
        activeChips.push({
          id: `proj-${proj.id}`,
          label: proj.name,
          dotColor: PROJECT_COLORS[proj.colorIndex % 8]?.dot || '#64748B',
          onRemove: () => toggleProjectFilter(proj.id),
        });
      }
    }
  });

  if (sortBy !== 'order') {
    activeChips.push({
      id: `sort-${sortBy}`,
      label: `Sort: ${currentSortLabel}`,
      onRemove: () => setSortBy('order'),
    });
  }

  if (searchQuery.trim()) {
    activeChips.push({
      id: 'search-query',
      label: `Search: "${searchQuery}"`,
      onRemove: () => setSearchQuery(''),
    });
  }

  const visibleNotes = view === 'today' ? todayNotes : filteredNotes;
  const visibleIds = visibleNotes.map((n) => n.id);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedNoteIds.includes(id));

  return (
    <div className="filter-toolbar-container">
      {/* Primary single toolbar row */}
      <div className="filter-toolbar-row">
        {/* Left Section: Status Segmented Control */}
        <div className="toolbar-left-cluster">
          <SegmentedControl
            options={statusOptions}
            value={statusFilter}
            onChange={setStatusFilter}
            ariaLabel="Status filter"
          />

          {/* Three Filter Dropdowns: Category, Priority, Project */}
          <div className="toolbar-dropdowns-group">
            <FilterDropdown
              label="Category"
              options={categoryOptions}
              selectedValues={selectedCategories}
              onToggle={toggleCategoryFilter}
              onClear={clearCategoryFilters}
            />

            <FilterDropdown
              label="Priority"
              options={priorityOptions}
              selectedValues={selectedPriorities}
              onToggle={togglePriorityFilter}
              onClear={clearPriorityFilters}
            />

            {projects.length > 0 && (
              <FilterDropdown
                label="Project"
                options={projectOptions}
                selectedValues={selectedProjects}
                onToggle={toggleProjectFilter}
                onClear={clearProjectFilters}
              />
            )}
          </div>
        </div>

        {/* Right Section: Notes Count, Archive Actions, Multi-Select Toggle & Sort Dropdown */}
        <div className="toolbar-right-cluster">
          <span className="toolbar-count-text">
            <span className="toolbar-count-prefix">Showing </span>
            {filteredNotes.length} of {activeNotes.length} {activeNotes.length === 1 ? 'note' : 'notes'}
          </span>

          {(doneCount > 0 || archivedNotes.length > 0) && (
            <div className="toolbar-archive-actions">
              {doneCount > 0 && (
                <button
                  type="button"
                  className="toolbar-select-btn"
                  onClick={archiveCompletedNotes}
                  title={`Move ${doneCount} completed ${doneCount === 1 ? 'note' : 'notes'} to Archive`}
                >
                  <Archive size={13} />
                  <span>Archive Done ({doneCount})</span>
                </button>
              )}

              {archivedNotes.length > 0 && (
                <button
                  type="button"
                  className="toolbar-select-btn"
                  onClick={() => setView('archive')}
                  title="View archived notes"
                >
                  <Archive size={13} />
                  <span>Archive ({archivedNotes.length})</span>
                </button>
              )}
            </div>
          )}

          <div className="toolbar-primary-actions">
            {activeNotes.length > 0 && (
              <button
                type="button"
                className={`toolbar-select-btn ${isSelectionMode ? 'active' : ''}`}
                onClick={toggleSelectionMode}
                aria-pressed={isSelectionMode}
                title={isSelectionMode ? 'Exit selection mode (Esc)' : 'Select multiple notes to delete'}
              >
                <CheckSquare size={14} />
                <span>{isSelectionMode ? 'Selecting' : 'Select'}</span>
              </button>
            )}

            {/* Sort Dropdown */}
            <div className="sort-dropdown-anchor">
            <button
              ref={sortTriggerRef}
              type="button"
              className={`toolbar-sort-btn ${sortBy !== 'order' ? 'is-sorted' : ''}`}
              onClick={() => setIsSortOpen((prev) => !prev)}
              aria-haspopup="dialog"
              aria-expanded={isSortOpen}
              title={`Sort: ${currentSortLabel}`}
            >
              <ArrowUpDown size={13} className="sort-icon" />
              <span className="sort-btn-label">{currentSortLabel}</span>
              <ChevronDown size={11} className="sort-chevron" />
            </button>

            <Popover
              isOpen={isSortOpen}
              onClose={() => setIsSortOpen(false)}
              triggerRef={sortTriggerRef}
              className="menu-popover sort-popover"
              align="right"
            >
              <div className="popover-header-title">Sort notes by</div>
              <div className="popover-options-list" role="listbox">
                {sortOptions.map((opt) => {
                  const isSelected = sortBy === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      className={`popover-option-item ${isSelected ? 'selected' : ''}`}
                      onClick={() => {
                        setSortBy(opt.id);
                        setIsSortOpen(false);
                      }}
                    >
                      <span className="option-label-text">{opt.label}</span>
                      {isSelected && <Check size={13} className="option-check-icon" />}
                    </button>
                  );
                })}
              </div>
            </Popover>
          </div>
          </div>
        </div>
      </div>

      {/* Bulk Selection Action Bar */}
      {isSelectionMode && (
        <div className="bulk-selection-bar" role="region" aria-label="Bulk selection actions">
          <div className="bulk-selection-left">
            <span className="bulk-selected-count">
              {selectedNoteIds.length} {selectedNoteIds.length === 1 ? 'note' : 'notes'} selected
            </span>
            {visibleIds.length > 0 && (
              <button
                type="button"
                className="bulk-select-all-btn"
                onClick={() =>
                  allVisibleSelected ? clearSelection() : selectNotes(visibleIds)
                }
              >
                {allVisibleSelected ? 'Deselect all' : `Select all (${visibleIds.length})`}
              </button>
            )}
            {selectedNoteIds.length > 0 && !allVisibleSelected && (
              <button
                type="button"
                className="bulk-select-all-btn"
                onClick={clearSelection}
              >
                Clear
              </button>
            )}
          </div>

          <div className="bulk-selection-actions">
            <button
              type="button"
              className="btn-danger-delete bulk-delete-btn"
              disabled={selectedNoteIds.length === 0}
              onClick={() => requestBulkDeleteNotes(selectedNoteIds)}
            >
              <Trash2 size={14} />
              <span>
                Delete{selectedNoteIds.length > 0 ? ` (${selectedNoteIds.length})` : ''}
              </span>
            </button>
            <button
              type="button"
              className="btn-secondary bulk-cancel-btn"
              onClick={exitSelectionMode}
            >
              <X size={14} />
              <span>Cancel</span>
            </button>
          </div>
        </div>
      )}

      {/* Second Line: Active Filter Removable Chips (only if filters are active) */}
      <ActiveFilters
        chips={activeChips}
        onClearAll={resetFilters}
      />
    </div>
  );
}
