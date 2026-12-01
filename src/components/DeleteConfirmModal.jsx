import React, { useEffect } from 'react';
import { Trash2, X } from 'lucide-react';
import { useNotes } from '../context/NotesContext';

export function DeleteConfirmModal() {
  const {
    deleteConfirmNote,
    deleteConfirmNotes,
    confirmDeleteNote,
    cancelDeleteNote,
  } = useNotes();

  const isBulk = Array.isArray(deleteConfirmNotes) && deleteConfirmNotes.length > 0;
  const isOpen = Boolean(deleteConfirmNote) || isBulk;

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        cancelDeleteNote();
      } else if (e.key === 'Enter') {
        confirmDeleteNote();
      }
    }

    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, cancelDeleteNote, confirmDeleteNote]);

  if (!isOpen) return null;

  const bulkCount = isBulk ? deleteConfirmNotes.length : 0;
  const previewNotes = isBulk ? deleteConfirmNotes.slice(0, 4) : [];
  const remainingCount = isBulk ? Math.max(0, bulkCount - previewNotes.length) : 0;

  return (
    <div
      className="modal-overlay delete-confirm-overlay"
      onClick={cancelDeleteNote}
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-confirm-title"
    >
      <div
        className="delete-confirm-card"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="delete-confirm-close-btn"
          onClick={cancelDeleteNote}
          aria-label="Cancel deletion"
        >
          <X size={16} />
        </button>

        <div className="delete-confirm-header">
          <div className="delete-confirm-icon-badge">
            <Trash2 size={22} strokeWidth={2.2} />
          </div>
          <div>
            <h3 id="delete-confirm-title" className="delete-confirm-title">
              {isBulk
                ? `Delete ${bulkCount} ${bulkCount === 1 ? 'note' : 'notes'}?`
                : 'Delete this note?'}
            </h3>
            <p className="delete-confirm-subtitle">
              {isBulk
                ? 'This will remove the selected notes from your active board.'
                : 'This will remove the note from your active board.'}
            </p>
          </div>
        </div>

        {isBulk ? (
          <div className="delete-confirm-preview">
            <ul className="delete-confirm-bulk-list">
              {previewNotes.map((item) => (
                <li key={item.id} className="delete-confirm-bulk-item">
                  "{item.title}"
                </li>
              ))}
            </ul>
            {remainingCount > 0 && (
              <p className="delete-confirm-bulk-more">
                + {remainingCount} more {remainingCount === 1 ? 'note' : 'notes'}
              </p>
            )}
          </div>
        ) : (
          <div className="delete-confirm-preview">
            <p className="delete-confirm-note-title">
              "{deleteConfirmNote.title}"
            </p>
            {deleteConfirmNote.details && (
              <p className="delete-confirm-note-details">
                {deleteConfirmNote.details}
              </p>
            )}
          </div>
        )}

        <div className="delete-confirm-hint">
          Don't worry — an <strong>Undo</strong> button will be available for 6 seconds after deletion.
        </div>

        <div className="delete-confirm-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={cancelDeleteNote}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn-danger-delete"
            onClick={confirmDeleteNote}
            autoFocus
          >
            <Trash2 size={14} />
            <span>
              {isBulk ? `Yes, Delete ${bulkCount}` : 'Yes, Delete'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
