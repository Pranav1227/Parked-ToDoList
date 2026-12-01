import React, { useEffect } from 'react';
import {
  X,
  Plus,
  StickyNote,
  Compass,
  Star,
  Bell,
  Pin,
  Keyboard,
  HelpCircle,
} from 'lucide-react';
import { CATEGORY_COLORS } from '../constants';
import { useNotes } from '../context/NotesContext';

export function GuideModal() {
  const { isGuideOpen, setIsGuideOpen, theme } = useNotes();

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setIsGuideOpen(false);
      }
    }
    if (isGuideOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isGuideOpen, setIsGuideOpen]);

  if (!isGuideOpen) return null;

  const categories = [
    { name: 'Idea', desc: 'Spontaneous thoughts or experiments' },
    { name: 'Pending Work', desc: 'Follow-ups and tasks to finish later' },
    { name: 'Bug', desc: 'Issues or regressions to fix' },
    { name: 'Integration', desc: 'APIs, PRs, or tools to connect' },
    { name: 'Personal', desc: 'Errands and non-work reminders' },
  ];

  return (
    <div
      className="modal-overlay"
      onClick={() => setIsGuideOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
    >
      <div
        className="modal-content-card guide-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="guide-modal-header">
          <div className="guide-modal-title-group">
            <div className="guide-modal-icon-badge">
              <HelpCircle size={18} />
            </div>
            <div>
              <h2 id="guide-modal-title" className="guide-modal-title">
                How TaskDock Works
              </h2>
              <p className="guide-modal-subtitle">
                Capture ideas and pending work in seconds without breaking focus.
              </p>
            </div>
          </div>

          <button
            type="button"
            className="modal-action-icon-btn close"
            onClick={() => setIsGuideOpen(false)}
            title="Close guide (Esc)"
            aria-label="Close guide"
          >
            <X size={17} />
          </button>
        </div>

        <div className="guide-modal-body">
          <div className="guide-steps-grid">
            <div className="guide-step-card">
              <div className="guide-step-icon">
                <Plus size={16} />
              </div>
              <div className="guide-step-content">
                <h3 className="guide-step-heading">1. Quick Capture</h3>
                <p className="guide-step-text">
                  Type a note in the top bar and press <strong>Enter</strong> (or click <strong>Dock</strong>) to save immediately. Need to add long notes, links, or context? Click <strong>Add details</strong> to open the full editor modal.
                </p>
              </div>
            </div>

            <div className="guide-step-card">
              <div className="guide-step-icon">
                <StickyNote size={16} />
              </div>
              <div className="guide-step-content">
                <h3 className="guide-step-heading">2. Uniform Sticky Board</h3>
                <p className="guide-step-text">
                  Every sticky note stays the same clean size on the board. Click any note card to open the full view and read all details, edit fields, or open attached links. Drag cards to reorder manually.
                </p>
              </div>
            </div>

            <div className="guide-step-card">
              <div className="guide-step-icon">
                <Compass size={16} />
              </div>
              <div className="guide-step-content">
                <h3 className="guide-step-heading">3. Save Your Context</h3>
                <p className="guide-step-text">
                  Attach where you left off (e.g., debugging step, branch name, Figma or issue URL) and group notes by <strong>Project</strong> so you can pick right back up later.
                </p>
              </div>
            </div>

            <div className="guide-step-card">
              <div className="guide-step-icon">
                <Star size={16} />
              </div>
              <div className="guide-step-content">
                <h3 className="guide-step-heading">4. Today Focus &amp; Desktop Window</h3>
                <p className="guide-step-text">
                  Star up to 3 important notes for the <strong>Today</strong> tab, or click the <Pin size={12} style={{ display: 'inline', verticalAlign: '-2px' }} /> <strong>Pin</strong> button to open a compact detached sticky window with <strong>All</strong> and <strong>Today</strong> tabs.
                </p>
              </div>
            </div>
          </div>

          <div className="guide-section-block">
            <h3 className="guide-section-label">Color-Coded Categories</h3>
            <div className="guide-category-list">
              {categories.map((cat) => {
                const color =
                  theme === 'dark'
                    ? CATEGORY_COLORS[cat.name]?.dark
                    : CATEGORY_COLORS[cat.name]?.light;
                return (
                  <div key={cat.name} className="guide-category-pill">
                    <span
                      className="guide-category-swatch"
                      style={{ backgroundColor: color }}
                    />
                    <span className="guide-category-name">{cat.name}</span>
                    <span className="guide-category-desc">— {cat.desc}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="guide-section-block guide-shortcuts-row">
            <div className="guide-shortcuts-left">
              <Keyboard size={15} />
              <span>Shortcuts:</span>
              <kbd>/</kbd> or <kbd>Ctrl+K</kbd> <span>focus capture</span>
              <span className="guide-dot-sep">·</span>
              <kbd>Ctrl+Enter</kbd> <span>save in modal</span>
              <span className="guide-dot-sep">·</span>
              <kbd>Esc</kbd> <span>close</span>
            </div>
            <div className="guide-privacy-note">
              <Bell size={13} />
              <span>All notes stay local in your browser. Use the ⋮ menu for JSON backup.</span>
            </div>
          </div>
        </div>

        <div className="guide-modal-footer">
          <button
            type="button"
            className="btn-primary"
            onClick={() => setIsGuideOpen(false)}
          >
            Got it, start docking
          </button>
        </div>
      </div>
    </div>
  );
}
