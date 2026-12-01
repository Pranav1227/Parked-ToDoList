import React, { useState, useRef, useEffect } from 'react';
import { X, Plus } from 'lucide-react';
import { CATEGORY_COLORS } from '../constants';
import { useNotes } from '../context/NotesContext';
import { NoteForm } from './NoteForm';

export function QuickAdd({ inputRef, onRequestPermission }) {
  const { addNote, theme } = useNotes();
  const [isFocused, setIsFocused] = useState(false);
  const [hasText, setHasText] = useState(false);
  const [isFullModalOpen, setIsFullModalOpen] = useState(false);
  const [draftNote, setDraftNote] = useState(null);
  const [modalCategory, setModalCategory] = useState('Idea');
  const [resetCount, setResetCount] = useState(0);

  const internalInputRef = useRef(null);
  const actualInputRef = inputRef || internalInputRef;

  const handleQuickSubmit = (noteData) => {
    addNote({
      ...noteData,
      status: 'Pending',
    });

    setHasText(false);
    actualInputRef.current?.focus();
  };

  const handleOpenFullModal = (draft) => {
    setDraftNote(draft);
    setModalCategory(draft?.category || 'Idea');
    setIsFullModalOpen(true);
  };

  const handleModalSubmit = (noteData) => {
    addNote({
      ...noteData,
      status: noteData.status || 'Pending',
    });
    setIsFullModalOpen(false);
    setDraftNote(null);
    setHasText(false);
    setResetCount((c) => c + 1);
    setTimeout(() => actualInputRef.current?.focus(), 50);
  };

  const handleCloseModal = () => {
    setIsFullModalOpen(false);
    setDraftNote(null);
  };

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        const hasOpenPopover = document.querySelector('.custom-popover-panel');
        if (!hasOpenPopover) {
          handleCloseModal();
        }
      }
    }
    if (isFullModalOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullModalOpen]);

  const showPropertyRow = isFocused || hasText;
  const categoryConfig = CATEGORY_COLORS[modalCategory] || CATEGORY_COLORS.Idea;
  const bannerBgColor = theme === 'dark' ? categoryConfig.dark : categoryConfig.light;

  return (
    <>
      <div
        className={`quick-add-panel ${showPropertyRow ? 'has-properties' : ''}`}
        onFocus={() => setIsFocused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) {
            setIsFocused(false);
          }
        }}
        onChange={(e) => {
          if (e.target.tagName === 'INPUT' && e.target.type === 'text') {
            setHasText(Boolean(e.target.value.trim()));
          }
        }}
      >
        <NoteForm
          key={resetCount}
          mode="create"
          onSubmit={handleQuickSubmit}
          onOpenFullModal={handleOpenFullModal}
          inputRef={actualInputRef}
          showPropertyRow={showPropertyRow}
          onRequestPermission={onRequestPermission}
        />
      </div>

      {isFullModalOpen && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-modal-heading"
        >
          <div
            className="modal-content-card edit-note-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="modal-sticky-banner"
              style={{ backgroundColor: bannerBgColor }}
            >
              <div className="modal-sticky-tape" aria-hidden="true" />
              <div className="modal-banner-category-badge">
                {modalCategory.toUpperCase()}
              </div>
              <div className="modal-banner-date">
                <Plus size={13} strokeWidth={2.5} />
                <span>New Sticky Note</span>
              </div>
            </div>

            <div className="modal-inner-body">
              <div className="modal-sub-header-row">
                <div className="modal-sub-badges-left">
                  <h2 id="create-modal-heading" className="create-modal-heading">
                    Add Note Details
                  </h2>
                </div>
                <div className="modal-sub-actions-right">
                  <button
                    type="button"
                    className="modal-action-icon-btn close"
                    onClick={handleCloseModal}
                    title="Close (Esc)"
                    aria-label="Close dialog"
                  >
                    <X size={17} />
                  </button>
                </div>
              </div>

              <NoteForm
                mode="create-modal"
                initialNote={draftNote}
                onSubmit={handleModalSubmit}
                onCancel={handleCloseModal}
                onCategoryChange={setModalCategory}
                onRequestPermission={onRequestPermission}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
