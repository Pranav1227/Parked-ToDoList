import React, { useEffect, useState } from 'react';
import {
  X,
  Trash2,
  Clock,
  Calendar,
  Bell,
  Star,
  Edit2,
  Check,
  Pin,
  Archive,
  Copy,
  Code2,
  ListChecks,
} from 'lucide-react';
import { CATEGORY_COLORS, PRIORITY_CONFIG, PROJECT_COLORS } from '../constants';
import { useNotes } from '../context/NotesContext';
import { useProjects } from '../context/ProjectsContext';
import { NoteForm } from './NoteForm';
import { ContextField } from './ContextField';
import { formatReminderDisplay, isReminderDue } from '../utils/reminders';

function formatCreatedDate(isoString) {
  if (!isoString) return 'Created recently';
  try {
    const d = new Date(isoString);
    const datePart = d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const timePart = d.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    return `Created ${datePart}, ${timePart}`;
  } catch {
    return 'Created recently';
  }
}

export function EditNoteModal({ onRequestPermission }) {
  const {
    notes,
    editingNote,
    setEditingNote,
    noteModalMode,
    setNoteModalMode,
    updateNote,
    toggleNoteDone,
    toggleDoToday,
    togglePinNote,
    toggleSubtask,
    archiveNote,
    requestDeleteNote,
    theme,
  } = useNotes();

  const { getProject } = useProjects();
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  // Keep synced with live store updates (e.g., Mark Done / Do Today inside view mode)
  const currentNote = editingNote
    ? notes.find((n) => n.id === editingNote.id) || editingNote
    : null;

  const [activeCategory, setActiveCategory] = useState(currentNote?.category || 'Idea');

  useEffect(() => {
    if (currentNote) {
      setActiveCategory(currentNote.category || 'Idea');
    }
  }, [currentNote]);

  // Handle ESC key to close dialog
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        const hasOpenPopover = document.querySelector('.custom-popover-panel');
        if (!hasOpenPopover) {
          setEditingNote(null);
        }
      }
    }
    if (currentNote) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentNote, setEditingNote]);

  if (!currentNote) return null;

  const isViewMode = noteModalMode === 'view';
  const isDone = currentNote.status === 'Done';
  const categoryConfig = CATEGORY_COLORS[activeCategory] || CATEGORY_COLORS.Idea;
  const bannerBgColor = theme === 'dark' ? categoryConfig.dark : categoryConfig.light;
  const priorityConfig = PRIORITY_CONFIG[currentNote.priority] || PRIORITY_CONFIG.Medium;
  const project = currentNote.project ? getProject(currentNote.project) : null;
  const projectDotColor = project
    ? PROJECT_COLORS[project.colorIndex % 8]?.dot || '#64748B'
    : null;

  const formattedDueDate = currentNote.dueDate
    ? new Date(currentNote.dueDate + 'T00:00:00').toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : null;
  const isOverdue =
    currentNote.dueDate &&
    !isDone &&
    new Date(currentNote.dueDate + 'T23:59:59').getTime() < Date.now();
  const reminderIsDue = Boolean(currentNote.remindAt) && isReminderDue(currentNote.remindAt) && !isDone;
  const hasContext = Boolean(currentNote.context && (currentNote.context.text || currentNote.context.link));
  const subtasks = Array.isArray(currentNote.subtasks) ? currentNote.subtasks : [];
  const completedSubtasks = subtasks.filter((s) => s.done).length;
  const hasSnippet = Boolean(currentNote.snippet && currentNote.snippet.trim());

  const handleCopySnippet = () => {
    if (!hasSnippet) return;
    navigator.clipboard.writeText(currentNote.snippet).then(() => {
      setCopiedSnippet(true);
      setTimeout(() => setCopiedSnippet(false), 1600);
    });
  };

  const handleSave = (updatedFields) => {
    updateNote(currentNote.id, updatedFields);
    setEditingNote(null);
  };

  return (
    <div
      className="modal-overlay"
      onClick={() => {
        if (isViewMode) {
          setEditingNote(null);
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-heading"
    >
      <div
        className="modal-content-card edit-note-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Category-colored sticky note banner */}
        <div
          className="modal-sticky-banner"
          style={{ backgroundColor: bannerBgColor }}
        >
          {/* Centered desk tape */}
          <div className="modal-sticky-tape" aria-hidden="true" />

          {/* Category Pill Tag (uppercase) */}
          <div className="modal-banner-category-badge">
            {activeCategory.toUpperCase()}
          </div>

          {/* Creation date & time */}
          <div className="modal-banner-date">
            <Clock size={13} strokeWidth={2} />
            <span>{formatCreatedDate(currentNote.createdAt)}</span>
          </div>
        </div>

        {/* Modal Inner Body */}
        <div className="modal-inner-body">
          {/* Sub-header row: Priority & Status Badges + Action Buttons */}
          <div className="modal-sub-header-row">
            <div className="modal-sub-badges-left">
              <span
                className="modal-sub-badge priority-sub-badge"
                style={{
                  color: priorityConfig.color,
                  borderColor: priorityConfig.borderColor,
                  backgroundColor: priorityConfig.bgColor,
                }}
              >
                <span
                  className="priority-dot"
                  style={{ backgroundColor: priorityConfig.color }}
                />
                <span>{currentNote.priority} Priority</span>
              </span>

              <span className="modal-sub-badge status-sub-badge">
                Status: {currentNote.status}
              </span>

              {project && isViewMode && (
                <span className="modal-sub-badge status-sub-badge">
                  <span
                    className="project-dot"
                    style={{ backgroundColor: projectDotColor }}
                  />
                  <span>{project.name}</span>
                </span>
              )}
            </div>

            <div className="modal-sub-actions-right">
              {isViewMode && (
                <>
                  <button
                    type="button"
                    className={`modal-action-icon-btn ${isDone ? 'is-active-done' : ''}`}
                    onClick={() => toggleNoteDone(currentNote.id)}
                    title={isDone ? 'Mark pending' : 'Mark as done'}
                    aria-label={isDone ? 'Mark pending' : 'Mark as done'}
                  >
                    <Check size={16} />
                  </button>
                  <button
                    type="button"
                    className={`modal-action-icon-btn star-btn ${currentNote.doToday ? 'active' : ''}`}
                    onClick={() => toggleDoToday(currentNote.id)}
                    title={currentNote.doToday ? 'Remove from Today' : 'Do today'}
                    aria-label="Toggle Do Today"
                  >
                    <Star size={16} className={currentNote.doToday ? 'star-filled' : ''} />
                  </button>
                  <button
                    type="button"
                    className={`modal-action-icon-btn ${currentNote.pinned ? 'is-active-pin' : ''}`}
                    onClick={() => togglePinNote(currentNote.id)}
                    title={currentNote.pinned ? 'Unpin from top' : 'Pin note to top'}
                    aria-label={currentNote.pinned ? 'Unpin note' : 'Pin note to top'}
                  >
                    <Pin size={15} />
                  </button>
                  <button
                    type="button"
                    className="modal-action-icon-btn"
                    onClick={() => archiveNote(currentNote.id)}
                    title="Archive note"
                    aria-label="Archive note"
                  >
                    <Archive size={15} />
                  </button>
                  <button
                    type="button"
                    className="modal-action-icon-btn"
                    onClick={() => setNoteModalMode('edit')}
                    title="Edit note"
                    aria-label="Edit note"
                  >
                    <Edit2 size={15} />
                  </button>
                </>
              )}
              <button
                type="button"
                className="modal-action-icon-btn delete"
                onClick={() => requestDeleteNote(currentNote)}
                title="Delete note (requires confirmation)"
                aria-label="Delete note"
              >
                <Trash2 size={16} />
              </button>
              <button
                type="button"
                className="modal-action-icon-btn close"
                onClick={() => setEditingNote(null)}
                title="Close (Esc)"
                aria-label="Close dialog"
              >
                <X size={17} />
              </button>
            </div>
          </div>

          {isViewMode ? (
            <div className="note-viewer-body">
              <h2
                id="modal-heading"
                className={`note-viewer-title ${isDone ? 'struck' : ''}`}
              >
                {currentNote.title}
              </h2>

              <div className="note-viewer-details-box">
                {currentNote.details ? (
                  <p className="note-viewer-details-text">{currentNote.details}</p>
                ) : (
                  <p className="note-viewer-empty-details">
                    No extra notes added yet. Click Edit Note to add details or context.
                  </p>
                )}
              </div>

              {subtasks.length > 0 && (
                <div className="note-viewer-checklist">
                  <div className="note-viewer-section-header">
                    <span className="note-viewer-section-title">
                      <ListChecks size={14} />
                      <span>Checklist ({completedSubtasks}/{subtasks.length})</span>
                    </span>
                    <div className="checklist-mini-bar" aria-hidden="true">
                      <div
                        className="checklist-mini-fill"
                        style={{ width: `${(completedSubtasks / subtasks.length) * 100}%` }}
                      />
                    </div>
                  </div>
                  <div className="note-viewer-subtasks-list">
                    {subtasks.map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        className={`note-viewer-subtask-item ${sub.done ? 'done' : ''}`}
                        onClick={() => toggleSubtask(currentNote.id, sub.id)}
                      >
                        <span className={`sticky-custom-checkbox ${sub.done ? 'checked' : ''}`}>
                          {sub.done && <Check size={11} strokeWidth={3} />}
                        </span>
                        <span className={`note-viewer-subtask-text ${sub.done ? 'struck' : ''}`}>
                          {sub.text}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {hasSnippet && (
                <div className="note-viewer-snippet">
                  <div className="note-viewer-snippet-header">
                    <span className="note-viewer-snippet-label">
                      <Code2 size={13} />
                      <span>Snippet</span>
                    </span>
                    <button
                      type="button"
                      className="snippet-copy-btn"
                      onClick={handleCopySnippet}
                    >
                      {copiedSnippet ? <Check size={12} /> : <Copy size={12} />}
                      <span>{copiedSnippet ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <pre className="note-viewer-snippet-code">
                    <code>{currentNote.snippet}</code>
                  </pre>
                </div>
              )}

              {hasContext && (
                <div className="note-viewer-context">
                  <ContextField context={currentNote.context} />
                </div>
              )}

              {(currentNote.pinned || formattedDueDate || currentNote.remindAt || currentNote.doToday) && (
                <div className="note-viewer-meta-row">
                  {currentNote.pinned && (
                    <span className="note-viewer-meta-chip pinned">
                      <Pin size={12} />
                      <span>Pinned to top</span>
                    </span>
                  )}

                  {currentNote.doToday && (
                    <span className="note-viewer-meta-chip today">
                      <Star size={12} className="star-filled" />
                      <span>Focus for Today</span>
                    </span>
                  )}

                  {formattedDueDate && (
                    <span className={`note-viewer-meta-chip ${isOverdue ? 'overdue' : ''}`}>
                      <Calendar size={12} />
                      <span>{isOverdue ? `Overdue: ${formattedDueDate}` : `Due ${formattedDueDate}`}</span>
                    </span>
                  )}

                  {currentNote.remindAt && (
                    <span className={`note-viewer-meta-chip ${reminderIsDue ? 'overdue' : ''}`}>
                      <Bell size={12} />
                      <span>
                        {reminderIsDue
                          ? `Reminder due (${formatReminderDisplay(currentNote.remindAt)})`
                          : `Reminder: ${formatReminderDisplay(currentNote.remindAt)}`}
                      </span>
                    </span>
                  )}
                </div>
              )}

              <div className="modal-footer-row">
                <span className="modal-shortcut-hint">
                  Press <kbd>Esc</kbd> to close
                </span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setEditingNote(null)}
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => setNoteModalMode('edit')}
                  >
                    <Edit2 size={14} />
                    <span>Edit Note</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <NoteForm
              mode="edit"
              initialNote={currentNote}
              onSubmit={handleSave}
              onCancel={() => setEditingNote(null)}
              onCategoryChange={setActiveCategory}
              onRequestPermission={onRequestPermission}
            />
          )}
        </div>
      </div>
    </div>
  );
}
