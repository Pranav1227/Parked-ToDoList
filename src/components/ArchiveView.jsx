import React, { useState } from 'react';
import { Archive, ArrowLeft, RotateCcw, Trash2 } from 'lucide-react';
import { CATEGORY_COLORS, PROJECT_COLORS } from '../constants';
import { useNotes } from '../context/NotesContext';
import { useProjects } from '../context/ProjectsContext';

export function ArchiveView() {
  const {
    archivedNotes,
    restoreNote,
    requestDeleteNote,
    clearArchive,
    setView,
    openNoteViewer,
  } = useNotes();
  const { getProject } = useProjects();
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  return (
    <div className="archive-view-wrapper" role="region" aria-label="Archived notes">
      <div className="today-header-banner">
        <div className="today-header-left">
          <div className="archive-icon-badge">
            <Archive size={18} />
          </div>
          <div>
            <h2 className="today-heading">Archive</h2>
            <span className="today-date-subtitle">
              {archivedNotes.length} archived {archivedNotes.length === 1 ? 'note' : 'notes'}
            </span>
          </div>
        </div>

        <div className="today-header-right">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setView('wall')}
          >
            <ArrowLeft size={14} />
            <span>Back to Board</span>
          </button>

          {archivedNotes.length > 0 && (
            confirmClearAll ? (
              <div className="archive-clear-confirm">
                <span className="confirm-delete-text">Delete all permanently?</span>
                <button
                  type="button"
                  className="btn-danger-sm"
                  onClick={() => {
                    clearArchive();
                    setConfirmClearAll(false);
                  }}
                >
                  Yes
                </button>
                <button
                  type="button"
                  className="btn-secondary-sm"
                  onClick={() => setConfirmClearAll(false)}
                >
                  No
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setConfirmClearAll(true)}
                title="Permanently remove all archived notes"
              >
                <Trash2 size={14} />
                <span>Empty Archive</span>
              </button>
            )
          )}
        </div>
      </div>

      {archivedNotes.length === 0 ? (
        <div className="empty-state-card" role="status">
          <div className="empty-state-icon">
            <Archive size={26} />
          </div>
          <h3 className="empty-state-title">Archive is empty</h3>
          <p className="empty-state-desc">
            Completed or archived notes moved off your active board will appear here so you can restore or delete them anytime.
          </p>
        </div>
      ) : (
        <div className="archive-list-grid">
          {archivedNotes.map((note) => {
            const catColor = CATEGORY_COLORS[note.category]?.light || '#FFF1A8';
            const project = note.project ? getProject(note.project) : null;
            const projectDotColor = project
              ? PROJECT_COLORS[project.colorIndex % 8]?.dot || '#64748B'
              : null;

            return (
              <article
                key={note.id}
                className="archive-note-card"
                onClick={(e) => {
                  if (e.target.closest('button')) return;
                  openNoteViewer(note);
                }}
              >
                <div className="archive-card-top">
                  <div className="archive-card-badges">
                    <span
                      className="category-tag-badge"
                      style={{ backgroundColor: catColor, color: '#2B2B2B' }}
                    >
                      {note.category}
                    </span>
                    {project && (
                      <span className="list-project-pill">
                        <span
                          className="project-dot"
                          style={{ backgroundColor: projectDotColor }}
                        />
                        <span>{project.name}</span>
                      </span>
                    )}
                  </div>
                  <span className="archive-date-label">
                    {note.archivedAt
                      ? `Archived ${new Date(note.archivedAt).toLocaleDateString()}`
                      : 'Archived'}
                  </span>
                </div>

                <h3 className="archive-card-title">{note.title}</h3>

                {note.details && (
                  <p className="archive-card-details">{note.details}</p>
                )}

                <div className="archive-card-actions">
                  <button
                    type="button"
                    className="btn-secondary archive-action-btn"
                    onClick={() => restoreNote(note.id)}
                  >
                    <RotateCcw size={13} />
                    <span>Restore</span>
                  </button>
                  <button
                    type="button"
                    className="btn-secondary archive-action-btn danger"
                    onClick={() => requestDeleteNote(note)}
                  >
                    <Trash2 size={13} />
                    <span>Delete</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
