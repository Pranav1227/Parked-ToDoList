import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Check, Plus, Pin, Star, X } from 'lucide-react';
import { useNotes } from '../context/NotesContext';
import { useProjects } from '../context/ProjectsContext';
import { CATEGORY_COLORS, PROJECT_COLORS } from '../constants';

export function PipPortal() {
  const {
    pipWindow,
    activeNotes,
    todayNotes,
    addNote,
    toggleNoteDone,
    toggleDoToday,
    togglePipMode,
  } = useNotes();
  const { getProject, lastUsedProjectId } = useProjects();
  const [quickTitle, setQuickTitle] = useState('');
  const [activeTab, setActiveTab] = useState('today'); // 'today' | 'all'

  const allSortedNotes = useMemo(() => {
    return [...activeNotes].sort((a, b) => {
      const aDone = a.status === 'Done';
      const bDone = b.status === 'Done';
      if (aDone && !bDone) return 1;
      if (!aDone && bDone) return -1;
      const aPinned = Boolean(a.pinned);
      const bPinned = Boolean(b.pinned);
      if (aPinned && !bPinned) return -1;
      if (!aPinned && bPinned) return 1;
      return (a.order ?? 0) - (b.order ?? 0);
    });
  }, [activeNotes]);

  if (!pipWindow || pipWindow.closed) return null;

  const displayedNotes = activeTab === 'today' ? todayNotes : allSortedNotes;

  const handleQuickAdd = (e) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;

    addNote({
      title: quickTitle.trim(),
      doToday: activeTab === 'today',
      priority: activeTab === 'today' ? 'High' : 'Medium',
      category: activeTab === 'today' ? 'Pending Work' : 'Idea',
      project: lastUsedProjectId || null,
      status: 'Pending',
    });

    setQuickTitle('');
  };

  return createPortal(
    <div className="pip-window-body">
      {/* Mini Window Header */}
      <div className="pip-header">
        <div className="pip-title">
          <Pin size={14} />
          <span>TaskDock</span>
        </div>

        <div className="pip-header-controls">
          <div className="pip-tab-switcher" role="tablist" aria-label="Mini window filter">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'all'}
              className={`pip-tab-btn ${activeTab === 'all' ? 'active' : ''}`}
              onClick={() => setActiveTab('all')}
            >
              <span>All</span>
              <span className="pip-tab-count">{allSortedNotes.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'today'}
              className={`pip-tab-btn ${activeTab === 'today' ? 'active' : ''}`}
              onClick={() => setActiveTab('today')}
            >
              <Star size={11} className={activeTab === 'today' ? 'star-filled' : ''} />
              <span>Today</span>
              <span className="pip-tab-count">{todayNotes.length}</span>
            </button>
          </div>

          <button
            type="button"
            className="icon-btn"
            style={{ width: '26px', height: '26px' }}
            onClick={togglePipMode}
            title="Close sticky window"
            aria-label="Close sticky window"
          >
            <X size={13} />
          </button>
        </div>
      </div>

      {/* Mini Quick Add */}
      <form onSubmit={handleQuickAdd} style={{ display: 'flex', gap: '6px' }}>
        <input
          type="text"
          className="modal-input"
          style={{ height: '34px', fontSize: '13px', padding: '0 10px' }}
          placeholder={
            activeTab === 'today'
              ? 'Quick dock task for today...'
              : 'Quick dock a note...'
          }
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          autoFocus
        />
        <button
          type="submit"
          className="btn-primary"
          style={{ padding: '0 10px', height: '34px', display: 'flex', alignItems: 'center' }}
          disabled={!quickTitle.trim()}
          title={activeTab === 'today' ? 'Add task for today' : 'Add note'}
        >
          <Plus size={14} />
        </button>
      </form>

      {/* Notes List */}
      <div className="pip-list">
        {displayedNotes.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '28px 12px',
              color: 'var(--text-secondary)',
              fontSize: '12.5px',
              lineHeight: 1.5,
            }}
          >
            {activeTab === 'today'
              ? 'No tasks docked for today. Star notes or switch to All to see everything.'
              : 'No notes docked yet. Type above to quickly add one.'}
          </div>
        ) : (
          displayedNotes.map((note) => {
            const isDone = note.status === 'Done';
            const catColor = CATEGORY_COLORS[note.category]?.light || '#FFF1A8';
            const project = note.project ? getProject(note.project) : null;
            const projectDot = project
              ? PROJECT_COLORS[project.colorIndex % 8]?.dot || '#64748B'
              : null;

            return (
              <div
                key={note.id}
                className={`pip-note-item ${isDone ? 'is-done' : ''}`}
                style={{ borderLeftColor: catColor }}
              >
                <button
                  type="button"
                  className="sticky-checkbox-container"
                  onClick={() => toggleNoteDone(note.id)}
                  title={isDone ? 'Mark as pending' : 'Mark as done'}
                >
                  <div className={`sticky-custom-checkbox ${isDone ? 'checked' : ''}`}>
                    {isDone && <Check size={11} strokeWidth={3} />}
                  </div>
                </button>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className={`pip-note-text ${isDone ? 'struck' : ''}`}>
                    {note.title}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      gap: '6px',
                      marginTop: '4px',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: 600,
                        padding: '1px 5px',
                        borderRadius: '3px',
                        backgroundColor: catColor,
                        color: '#2B2B2B',
                      }}
                    >
                      {note.category}
                    </span>

                    {project && (
                      <span
                        style={{
                          fontSize: '10px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        <span
                          style={{
                            width: '5px',
                            height: '5px',
                            borderRadius: '50%',
                            backgroundColor: projectDot,
                          }}
                        />
                        {project.name}
                      </span>
                    )}

                    {note.dueDate && (
                      <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>
                        Due {note.dueDate}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  className={`note-action-icon-btn star-btn ${note.doToday ? 'active' : ''}`}
                  onClick={() => toggleDoToday(note.id)}
                  title={note.doToday ? 'Remove from Today' : 'Add to Today'}
                  aria-label="Toggle Do Today"
                  style={{ flexShrink: 0 }}
                >
                  <Star size={12} className={note.doToday ? 'star-filled' : ''} />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>,
    pipWindow.document.body
  );
}
