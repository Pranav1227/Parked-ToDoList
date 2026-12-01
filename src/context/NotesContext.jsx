import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { getNoteRotation } from '../constants';
import { migrateStorageData, normalizeNoteToV2, CURRENT_SCHEMA_VERSION } from '../utils/migrations';
import { getSafeStorageItem, setSafeStorageItem } from '../utils/storage';
import { getLocalDateString } from '../utils/dateValidation';

const STORAGE_KEY_STORE = 'taskdock_data_v2';
const STORAGE_KEY_STORE_LEGACY = 'parked_data_v2';
const STORAGE_KEY_V1_LEGACY = 'parked_notes_v1';
const STORAGE_KEY_THEME = 'taskdock_theme_v1';
const STORAGE_KEY_THEME_LEGACY = 'parked_theme_v1';
const STORAGE_KEY_VIEW = 'taskdock_view_v1';
const STORAGE_KEY_VIEW_LEGACY = 'parked_view_v1';
const STORAGE_KEY_BOARD_STYLE = 'taskdock_board_style_v1';

const VALID_BOARD_STYLES = ['paper', 'dots', 'grid', 'cork'];

const NotesContext = createContext(null);

export function NotesProvider({ children, projects = [], setProjects, registerOnProjectDeleted }) {
  // Theme state: 'light' or 'dark' (defaults to 'light')
  const [theme, setTheme] = useState(() => {
    const saved = getSafeStorageItem(STORAGE_KEY_THEME, null) || getSafeStorageItem(STORAGE_KEY_THEME_LEGACY, null);
    if (saved === 'dark' || saved === 'light') return saved;
    return 'light';
  });

  // Board desk texture style: 'paper' | 'dots' | 'grid' | 'cork'
  const [boardStyle, setBoardStyle] = useState(() => {
    const saved = getSafeStorageItem(STORAGE_KEY_BOARD_STYLE, 'paper');
    return VALID_BOARD_STYLES.includes(saved) ? saved : 'paper';
  });

  // View state: 'wall' | 'list' | 'today' | 'archive'
  const [view, setView] = useState(() => {
    const saved = getSafeStorageItem(STORAGE_KEY_VIEW, null) || getSafeStorageItem(STORAGE_KEY_VIEW_LEGACY, 'wall');
    if (saved === 'list' || saved === 'today' || saved === 'wall' || saved === 'archive') return saved;
    return 'wall';
  });

  // Load and migrate notes from safe storage
  const [notes, setNotes] = useState(() => {
    try {
      // 1. Check TaskDock v2 storage first
      const v2Data = getSafeStorageItem(STORAGE_KEY_STORE, null) || getSafeStorageItem(STORAGE_KEY_STORE_LEGACY, null);
      if (v2Data) {
        const migrated = migrateStorageData(v2Data);
        if (migrated && Array.isArray(migrated.notes)) {
          return migrated.notes;
        }
      }

      // 2. Check legacy storage
      const v1Data = getSafeStorageItem(STORAGE_KEY_V1_LEGACY, null);
      if (v1Data) {
        const migrated = migrateStorageData(v1Data);
        if (migrated && Array.isArray(migrated.notes)) {
          return migrated.notes;
        }
      }
    } catch (err) {
      console.warn('Failed to parse or migrate notes from storage:', err);
    }
    return [];
  });

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedPriorities, setSelectedPriorities] = useState([]);
  const [selectedProjects, setSelectedProjects] = useState([]);
  const [sortBy, setSortBy] = useState('order'); // 'order' | 'newest' | 'oldest' | 'priority' | 'dueDate'

  // Modal edit/view note state
  const [editingNote, setEditingNoteState] = useState(null);
  const [noteModalMode, setNoteModalMode] = useState('edit'); // 'view' | 'edit'

  // Guide modal state
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  const setEditingNote = useCallback((note) => {
    if (note) {
      setNoteModalMode('edit');
    }
    setEditingNoteState(note);
  }, []);

  const openNoteViewer = useCallback((note) => {
    if (note) {
      setNoteModalMode('view');
    }
    setEditingNoteState(note);
  }, []);

  // Delete confirmation state: single note object or bulk notes array
  const [deleteConfirmNote, setDeleteConfirmNote] = useState(null);
  const [deleteConfirmNotes, setDeleteConfirmNotes] = useState(null);

  // Multi-select state for bulk actions (e.g. multiple delete)
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedNoteIds, setSelectedNoteIds] = useState([]);

  // Undo delete toast state: { notes: Note[], timeoutId: number }
  const [undoItem, setUndoItem] = useState(null);

  // Document Picture-in-Picture window reference
  const [pipWindow, setPipWindow] = useState(null);

  // Check midnight rollover for Do-Today flags
  const checkDailyRollover = useCallback(() => {
    const todayStr = getLocalDateString();
    setNotes((prevNotes) => {
      let changed = false;
      const updated = prevNotes.map((n) => {
        if (!n.doToday) return n;

        // Note flagged on previous day
        if (n.doTodayDate && n.doTodayDate < todayStr) {
          if (n.status === 'Done') {
            changed = true;
            return { ...n, doToday: false, doTodayDate: null };
          }
          // Unfinished notes carry over
        }
        return n;
      });
      return changed ? updated : prevNotes;
    });
  }, []);

  useEffect(() => {
    checkDailyRollover();
    // Re-check periodically every 60s for midnight transition
    const interval = setInterval(checkDailyRollover, 60000);
    return () => clearInterval(interval);
  }, [checkDailyRollover]);

  // Sync theme attribute to <html> element
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    setSafeStorageItem(STORAGE_KEY_THEME, theme);
    if (pipWindow && pipWindow.document) {
      pipWindow.document.documentElement.setAttribute('data-theme', theme);
    }
  }, [theme, pipWindow]);

  // Sync board style attribute to <html> element
  useEffect(() => {
    document.documentElement.setAttribute('data-board', boardStyle);
    setSafeStorageItem(STORAGE_KEY_BOARD_STYLE, boardStyle);
  }, [boardStyle]);

  // Sync view preference
  useEffect(() => {
    setSafeStorageItem(STORAGE_KEY_VIEW, view);
  }, [view]);

  // Persist versioned data to safe storage
  useEffect(() => {
    const storePayload = {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      updatedAt: new Date().toISOString(),
      notes,
      projects,
    };
    setSafeStorageItem(STORAGE_KEY_STORE, storePayload);
  }, [notes, projects]);

  // Multi-tab storage synchronization
  useEffect(() => {
    const handleStorageEvent = (e) => {
      if (!e.newValue) return;

      if (e.key === STORAGE_KEY_STORE) {
        try {
          const parsed = JSON.parse(e.newValue);
          const migrated = migrateStorageData(parsed);
          if (migrated && Array.isArray(migrated.notes)) {
            setNotes(migrated.notes);
          }
          if (migrated && Array.isArray(migrated.projects) && setProjects) {
            setProjects(migrated.projects);
          }
        } catch {
          // Ignore parse errors from other tabs
        }
      } else if (e.key === STORAGE_KEY_THEME) {
        if (e.newValue === 'light' || e.newValue === 'dark') {
          setTheme(e.newValue);
        }
      } else if (e.key === STORAGE_KEY_VIEW) {
        if (e.newValue === 'wall' || e.newValue === 'list' || e.newValue === 'today') {
          setView(e.newValue);
        }
      }
    };

    window.addEventListener('storage', handleStorageEvent);
    return () => window.removeEventListener('storage', handleStorageEvent);
  }, [setProjects]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  // Quick Add / Add Note
  const addNote = useCallback((data) => {
    const now = new Date();
    const todayStr = getLocalDateString(now);

    const newNote = {
      id: `note-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      title: data.title.trim(),
      details: (data.details || '').trim(),
      category: data.category || 'Idea',
      priority: data.priority || 'Medium',
      status: data.status || 'Pending',
      createdAt: now.toISOString(),
      dueDate: data.dueDate || '',
      rotation: getNoteRotation(Date.now()),
      order: 0,
      project: data.project || null,
      context: data.context || null,
      doToday: Boolean(data.doToday),
      doTodayDate: data.doToday ? todayStr : null,
      remindAt: data.remindAt || null,
      savedRemindAt: null,
      reminderFired: false,
      subtasks: Array.isArray(data.subtasks) ? data.subtasks : [],
      snippet: typeof data.snippet === 'string' ? data.snippet : '',
      pinned: Boolean(data.pinned),
      archived: false,
      archivedAt: null,
    };

    setNotes((prevNotes) => {
      const shifted = prevNotes.map((n) => ({ ...n, order: (n.order || 0) + 1 }));
      return [newNote, ...shifted];
    });

    return newNote;
  }, []);

  // Update Note
  const updateNote = useCallback((id, updates) => {
    setNotes((prevNotes) =>
      prevNotes.map((n) => {
        if (n.id === id) {
          return {
            ...n,
            ...updates,
            updatedAt: new Date().toISOString(),
          };
        }
        return n;
      })
    );
  }, []);

  // Toggle Note Done
  const toggleNoteDone = useCallback((id) => {
    setNotes((prevNotes) =>
      prevNotes.map((n) => {
        if (n.id === id) {
          const isMarkingDone = n.status !== 'Done';
          if (isMarkingDone) {
            // Cancel reminder when marked done, saving it in case of undo
            return {
              ...n,
              status: 'Done',
              completedAt: new Date().toISOString(),
              savedRemindAt: n.remindAt || n.savedRemindAt || null,
              remindAt: null,
              reminderFired: false,
            };
          } else {
            // Unmarking done: restore reminder if still in future
            let restoredRemindAt = null;
            if (n.savedRemindAt && new Date(n.savedRemindAt).getTime() > Date.now()) {
              restoredRemindAt = n.savedRemindAt;
            }
            return {
              ...n,
              status: 'Pending',
              completedAt: null,
              remindAt: restoredRemindAt,
              reminderFired: false,
              savedRemindAt: null,
            };
          }
        }
        return n;
      })
    );
  }, []);

  // Toggle Do Today
  const toggleDoToday = useCallback((id) => {
    const todayStr = getLocalDateString();
    setNotes((prevNotes) =>
      prevNotes.map((n) => {
        if (n.id === id) {
          const nextDoToday = !n.doToday;
          return {
            ...n,
            doToday: nextDoToday,
            doTodayDate: nextDoToday ? todayStr : null,
          };
        }
        return n;
      })
    );
  }, []);

  // Clear all notes from Today
  const clearToday = useCallback(() => {
    setNotes((prevNotes) =>
      prevNotes.map((n) => (n.doToday ? { ...n, doToday: false, doTodayDate: null } : n))
    );
  }, []);

  // Pin / Unpin note to top
  const togglePinNote = useCallback((id) => {
    setNotes((prevNotes) =>
      prevNotes.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n))
    );
  }, []);

  // Toggle individual checklist subtask
  const toggleSubtask = useCallback((noteId, subtaskId) => {
    setNotes((prevNotes) =>
      prevNotes.map((n) => {
        if (n.id !== noteId || !Array.isArray(n.subtasks)) return n;
        return {
          ...n,
          updatedAt: new Date().toISOString(),
          subtasks: n.subtasks.map((st) =>
            st.id === subtaskId ? { ...st, done: !st.done } : st
          ),
        };
      })
    );
  }, []);

  // Archive / Restore notes
  const archiveNote = useCallback((id) => {
    setNotes((prevNotes) =>
      prevNotes.map((n) => {
        if (n.id !== id) return n;
        return {
          ...n,
          archived: true,
          archivedAt: new Date().toISOString(),
          pinned: false,
          doToday: false,
          doTodayDate: null,
          savedRemindAt: n.remindAt || n.savedRemindAt || null,
          remindAt: null,
          reminderFired: false,
        };
      })
    );
    setEditingNoteState((current) => (current?.id === id ? null : current));
  }, []);

  const restoreNote = useCallback((id) => {
    setNotes((prevNotes) =>
      prevNotes.map((n) =>
        n.id === id
          ? {
              ...n,
              archived: false,
              archivedAt: null,
            }
          : n
      )
    );
  }, []);

  const archiveCompletedNotes = useCallback(() => {
    const nowIso = new Date().toISOString();
    setNotes((prevNotes) =>
      prevNotes.map((n) => {
        if (!n.archived && n.status === 'Done') {
          return {
            ...n,
            archived: true,
            archivedAt: nowIso,
            pinned: false,
            doToday: false,
            doTodayDate: null,
            savedRemindAt: n.remindAt || n.savedRemindAt || null,
            remindAt: null,
            reminderFired: false,
          };
        }
        return n;
      })
    );
  }, []);

  const clearArchive = useCallback(() => {
    setNotes((prevNotes) => prevNotes.filter((n) => !n.archived));
  }, []);

  // Reminders
  const setNoteReminder = useCallback((id, isoString) => {
    updateNote(id, { remindAt: isoString, reminderFired: false, savedRemindAt: null });
  }, [updateNote]);

  const clearNoteReminder = useCallback((id) => {
    updateNote(id, { remindAt: null, reminderFired: false, savedRemindAt: null });
  }, [updateNote]);

  // Clean up references when a project is deleted
  const cleanUpProjectReferences = useCallback((deletedProjectId) => {
    setNotes((prevNotes) =>
      prevNotes.map((n) => (n.project === deletedProjectId ? { ...n, project: null } : n))
    );
    setSelectedProjects((prev) => prev.filter((id) => id !== deletedProjectId));
  }, []);

  // Listen for project deletions from ProjectsProvider
  useEffect(() => {
    if (typeof registerOnProjectDeleted === 'function') {
      return registerOnProjectDeleted((deletedProjectId) => {
        cleanUpProjectReferences(deletedProjectId);
      });
    }
  }, [registerOnProjectDeleted, cleanUpProjectReferences]);

  // Delete note with undo toast supporting quick successive deletes
  const deleteNote = useCallback((id) => {
    setNotes((prevNotes) => {
      const noteToDelete = prevNotes.find((n) => n.id === id);
      if (!noteToDelete) return prevNotes;

      setUndoItem((prev) => {
        if (prev?.timeoutId) clearTimeout(prev.timeoutId);
        const timeoutId = setTimeout(() => {
          setUndoItem(null);
        }, 6000);

        const existingNotes = prev?.notes || [];
        return {
          notes: [...existingNotes, noteToDelete],
          timeoutId,
        };
      });

      return prevNotes.filter((n) => n.id !== id);
    });
  }, []);

  const requestDeleteNote = useCallback((note) => {
    if (!note) return;
    setDeleteConfirmNotes(null);
    setDeleteConfirmNote(note);
  }, []);

  const deleteNotesBulk = useCallback((ids) => {
    if (!Array.isArray(ids) || ids.length === 0) return;
    const idSet = new Set(ids);

    setNotes((prevNotes) => {
      const notesToDelete = prevNotes.filter((n) => idSet.has(n.id));
      if (notesToDelete.length === 0) return prevNotes;

      setUndoItem((prev) => {
        if (prev?.timeoutId) clearTimeout(prev.timeoutId);
        const timeoutId = setTimeout(() => {
          setUndoItem(null);
        }, 6000);

        const existingNotes = prev?.notes || [];
        return {
          notes: [...existingNotes, ...notesToDelete],
          timeoutId,
        };
      });

      return prevNotes.filter((n) => !idSet.has(n.id));
    });

    setEditingNoteState((current) => (current && idSet.has(current.id) ? null : current));
    setSelectedNoteIds([]);
    setIsSelectionMode(false);
  }, []);

  const requestBulkDeleteNotes = useCallback((ids) => {
    if (!Array.isArray(ids) || ids.length === 0) return;
    const idSet = new Set(ids);
    const matchedNotes = notes.filter((n) => idSet.has(n.id));
    if (matchedNotes.length === 0) return;
    setDeleteConfirmNote(null);
    setDeleteConfirmNotes(matchedNotes);
  }, [notes]);

  const confirmDeleteNote = useCallback(() => {
    if (deleteConfirmNotes && deleteConfirmNotes.length > 0) {
      deleteNotesBulk(deleteConfirmNotes.map((n) => n.id));
      setDeleteConfirmNotes(null);
      return;
    }
    if (!deleteConfirmNote) return;
    const noteId = deleteConfirmNote.id;
    deleteNote(noteId);
    setDeleteConfirmNote(null);
    setEditingNoteState((current) => (current?.id === noteId ? null : current));
  }, [deleteConfirmNote, deleteConfirmNotes, deleteNote, deleteNotesBulk]);

  const cancelDeleteNote = useCallback(() => {
    setDeleteConfirmNote(null);
    setDeleteConfirmNotes(null);
  }, []);

  // Multi-select helpers
  const toggleSelectionMode = useCallback(() => {
    setIsSelectionMode((prev) => {
      if (prev) {
        setSelectedNoteIds([]);
      }
      return !prev;
    });
  }, []);

  const exitSelectionMode = useCallback(() => {
    setIsSelectionMode(false);
    setSelectedNoteIds([]);
  }, []);

  const toggleNoteSelection = useCallback((id) => {
    if (!id) return;
    setIsSelectionMode(true);
    setSelectedNoteIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const selectNotes = useCallback((ids) => {
    if (!Array.isArray(ids)) return;
    setIsSelectionMode(true);
    setSelectedNoteIds(Array.from(new Set(ids)));
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedNoteIds([]);
  }, []);

  // Keep selectedNoteIds pruned if notes change
  useEffect(() => {
    if (selectedNoteIds.length === 0) return;
    const existingIds = new Set(notes.map((n) => n.id));
    const pruned = selectedNoteIds.filter((id) => existingIds.has(id));
    if (pruned.length !== selectedNoteIds.length) {
      setSelectedNoteIds(pruned);
    }
  }, [notes, selectedNoteIds]);

  // Undo delete
  const undoDelete = useCallback(() => {
    if (!undoItem?.notes || undoItem.notes.length === 0) return;
    if (undoItem.timeoutId) clearTimeout(undoItem.timeoutId);

    const now = Date.now();
    const restoredNotes = undoItem.notes.map((n) => {
      // Restore reminder only if still in future
      const hasFutureReminder = n.remindAt && new Date(n.remindAt).getTime() > now;
      return {
        ...n,
        remindAt: hasFutureReminder ? n.remindAt : null,
        reminderFired: false,
      };
    });

    setNotes((prev) => [...restoredNotes, ...prev]);
    setUndoItem(null);
  }, [undoItem]);

  const dismissUndo = useCallback(() => {
    if (undoItem?.timeoutId) clearTimeout(undoItem.timeoutId);
    setUndoItem(null);
  }, [undoItem]);

  // HTML5 Drag and drop reordering
  const reorderNotes = useCallback((draggedId, targetId) => {
    if (!draggedId || !targetId || draggedId === targetId) return;

    setNotes((prevNotes) => {
      const items = [...prevNotes];
      const fromIndex = items.findIndex((n) => n.id === draggedId);
      const toIndex = items.findIndex((n) => n.id === targetId);
      if (fromIndex < 0 || toIndex < 0) return prevNotes;

      const [moved] = items.splice(fromIndex, 1);
      items.splice(toIndex, 0, moved);

      return items.map((item, idx) => ({ ...item, order: idx }));
    });
  }, []);

  // Multi-select toggle helpers
  const toggleCategoryFilter = useCallback((cat) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  }, []);

  const clearCategoryFilters = useCallback(() => setSelectedCategories([]), []);

  const togglePriorityFilter = useCallback((p) => {
    setSelectedPriorities((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p]
    );
  }, []);

  const clearPriorityFilters = useCallback(() => setSelectedPriorities([]), []);

  const toggleProjectFilter = useCallback((projId) => {
    setSelectedProjects((prev) =>
      prev.includes(projId) ? prev.filter((id) => id !== projId) : [...prev, projId]
    );
  }, []);

  const clearProjectFilters = useCallback(() => setSelectedProjects([]), []);

  const activeNotes = useMemo(() => notes.filter((n) => !n.archived), [notes]);

  const archivedNotes = useMemo(() => {
    return notes
      .filter((n) => n.archived)
      .sort(
        (a, b) =>
          new Date(b.archivedAt || b.updatedAt || b.createdAt || 0).getTime() -
          new Date(a.archivedAt || a.updatedAt || a.createdAt || 0).getTime()
      );
  }, [notes]);

  // Filtered & Sorted Notes (active non-archived notes)
  const filteredNotes = useMemo(() => {
    const projectMap = new Map((projects || []).map((p) => [p.id, p.name.toLowerCase()]));

    let result = activeNotes.filter((n) => {
      // Search query across title, details, snippet, subtasks, category, project name, context text, context link
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const inTitle = n.title?.toLowerCase().includes(query);
        const inDetails = n.details?.toLowerCase().includes(query);
        const inSnippet = n.snippet?.toLowerCase().includes(query);
        const inSubtasks = Array.isArray(n.subtasks)
          ? n.subtasks.some((s) => s.text?.toLowerCase().includes(query))
          : false;
        const inCategory = n.category?.toLowerCase().includes(query);
        const projectName = n.project ? projectMap.get(n.project) : '';
        const inProject = projectName ? projectName.includes(query) : false;
        const inContextText = n.context?.text ? n.context.text.toLowerCase().includes(query) : false;
        const inContextLink = n.context?.link ? n.context.link.toLowerCase().includes(query) : false;

        if (
          !inTitle &&
          !inDetails &&
          !inSnippet &&
          !inSubtasks &&
          !inCategory &&
          !inProject &&
          !inContextText &&
          !inContextLink
        ) {
          return false;
        }
      }

      // Category multi-select
      if (selectedCategories.length > 0 && !selectedCategories.includes(n.category)) {
        return false;
      }

      // Priority multi-select
      if (selectedPriorities.length > 0 && !selectedPriorities.includes(n.priority)) {
        return false;
      }

      // Status filter
      if (statusFilter !== 'All' && n.status !== statusFilter) {
        return false;
      }

      // Project multi-select
      if (selectedProjects.length > 0) {
        const noteProj = n.project || 'none';
        if (!selectedProjects.includes(noteProj)) {
          return false;
        }
      }

      return true;
    });

    // Sorting: Done notes sink to bottom; pinned active notes stay at top
    result.sort((a, b) => {
      const aDone = a.status === 'Done';
      const bDone = b.status === 'Done';
      if (aDone && !bDone) return 1;
      if (!aDone && bDone) return -1;

      if (!aDone && !bDone) {
        const aPinned = Boolean(a.pinned);
        const bPinned = Boolean(b.pinned);
        if (aPinned && !bPinned) return -1;
        if (!aPinned && bPinned) return 1;
      }

      if (sortBy === 'newest') {
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      }
      if (sortBy === 'oldest') {
        return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
      }
      if (sortBy === 'priority') {
        const priorityWeights = { High: 3, Medium: 2, Low: 1 };
        const weightA = priorityWeights[a.priority] || 0;
        const weightB = priorityWeights[b.priority] || 0;
        if (weightA !== weightB) return weightB - weightA;
        return (a.order ?? 0) - (b.order ?? 0);
      }
      if (sortBy === 'dueDate') {
        if (!a.dueDate && !b.dueDate) return (a.order ?? 0) - (b.order ?? 0);
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      }

      return (a.order ?? 0) - (b.order ?? 0);
    });

    return result;
  }, [activeNotes, projects, searchQuery, selectedCategories, selectedPriorities, statusFilter, selectedProjects, sortBy]);

  // Today notes - active, completed tasks sink to the bottom
  const todayNotes = useMemo(() => {
    return activeNotes
      .filter((n) => n.doToday)
      .sort((a, b) => {
        const aDone = a.status === 'Done';
        const bDone = b.status === 'Done';
        if (aDone && !bDone) return 1;
        if (!aDone && bDone) return -1;
        return (a.order ?? 0) - (b.order ?? 0);
      });
  }, [activeNotes]);

  // Reset all filters
  const resetFilters = useCallback(() => {
    setSearchQuery('');
    setStatusFilter('All');
    setSelectedCategories([]);
    setSelectedPriorities([]);
    setSelectedProjects([]);
    setSortBy('order');
  }, []);

  const hasActiveFilters = useMemo(() => {
    return (
      searchQuery.trim() !== '' ||
      statusFilter !== 'All' ||
      selectedCategories.length > 0 ||
      selectedPriorities.length > 0 ||
      selectedProjects.length > 0 ||
      sortBy !== 'order'
    );
  }, [searchQuery, statusFilter, selectedCategories, selectedPriorities, selectedProjects, sortBy]);

  // Export notes as JSON file with date in filename
  const exportNotes = useCallback(() => {
    const payload = {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      notes,
      projects,
    };
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(payload, null, 2));
    const downloadAnchor = document.createElement('a');
    const dateStr = getLocalDateString();
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `taskdock-backup-${dateStr}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  }, [notes, projects]);

  // Import notes with duplicate strategy support
  const importNotes = useCallback((importedNotes, importedProjects, strategy = 'merge') => {
    try {
      if (strategy === 'replace') {
        setNotes(importedNotes);
        if (Array.isArray(importedProjects) && setProjects) {
          setProjects(importedProjects);
        }
        return { success: true, count: importedNotes.length };
      }

      if (strategy === 'skip') {
        const existingIds = new Set(notes.map((n) => n.id));
        const newNotes = importedNotes.filter((n) => !existingIds.has(n.id));
        setNotes((prev) => [...newNotes, ...prev]);

        if (Array.isArray(importedProjects) && setProjects) {
          const existingProjIds = new Set(projects.map((p) => p.id));
          const newProjs = importedProjects.filter((p) => !existingProjIds.has(p.id));
          setProjects((prev) => [...prev, ...newProjs]);
        }
        return { success: true, count: newNotes.length };
      }

      // Default: merge (overwrite existing with imported, append new)
      const importedMap = new Map(importedNotes.map((n) => [n.id, n]));
      const remainingNotes = notes.filter((n) => !importedMap.has(n.id));
      setNotes([...importedNotes, ...remainingNotes]);

      if (Array.isArray(importedProjects) && setProjects) {
        const importedProjMap = new Map(importedProjects.map((p) => [p.id, p]));
        const remainingProjs = projects.filter((p) => !importedProjMap.has(p.id));
        setProjects([...importedProjects, ...remainingProjs]);
      }

      return { success: true, count: importedNotes.length };
    } catch (err) {
      console.error('Import processing error:', err);
      return { success: false, error: err.message };
    }
  }, [notes, projects, setProjects]);

  // Detached Desktop Sticky Window (standard popup window so it stays on desktop, not forced over other apps)
  const isPipSupported = typeof window !== 'undefined';

  useEffect(() => {
    const closePipOnUnload = () => {
      if (pipWindow && !pipWindow.closed) {
        pipWindow.close();
      }
    };
    window.addEventListener('beforeunload', closePipOnUnload);
    return () => window.removeEventListener('beforeunload', closePipOnUnload);
  }, [pipWindow]);

  const togglePipMode = useCallback(() => {
    if (!isPipSupported) return;

    if (pipWindow && !pipWindow.closed) {
      pipWindow.close();
      setPipWindow(null);
      return;
    }

    try {
      const width = 380;
      const height = 540;
      const left = Math.max(0, (window.screen?.availWidth || 1200) - width - 36);
      const top = 60;

      const popup = window.open(
        '',
        'taskdock_desktop_pin',
        `popup=yes,width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`
      );

      if (!popup) {
        console.warn('Popup window was blocked by the browser.');
        return;
      }

      popup.document.open();
      popup.document.write(
        '<!DOCTYPE html><html><head><title>TaskDock — Sticky Window</title></head><body></body></html>'
      );
      popup.document.close();

      Array.from(document.styleSheets).forEach((sheet) => {
        try {
          if (sheet.href) {
            const link = popup.document.createElement('link');
            link.rel = 'stylesheet';
            link.href = sheet.href;
            popup.document.head.appendChild(link);
          } else if (sheet.cssRules) {
            const style = popup.document.createElement('style');
            style.textContent = Array.from(sheet.cssRules)
              .map((rule) => rule.cssText)
              .join('\n');
            popup.document.head.appendChild(style);
          }
        } catch {
          if (sheet.href) {
            const link = popup.document.createElement('link');
            link.rel = 'stylesheet';
            link.href = sheet.href;
            popup.document.head.appendChild(link);
          }
        }
      });

      popup.document.title = 'TaskDock — Sticky Window';
      popup.document.documentElement.setAttribute('data-theme', theme);

      const handleClose = () => {
        setPipWindow((current) => (current === popup ? null : current));
      };
      popup.addEventListener('beforeunload', handleClose);
      popup.addEventListener('pagehide', handleClose);

      setPipWindow(popup);
    } catch (err) {
      console.error('Failed to open desktop sticky window:', err);
    }
  }, [isPipSupported, pipWindow, theme]);

  const value = {
    notes,
    activeNotes,
    archivedNotes,
    filteredNotes,
    todayNotes,
    theme,
    toggleTheme,
    boardStyle,
    setBoardStyle,
    view,
    setView,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    selectedCategories,
    setSelectedCategories,
    toggleCategoryFilter,
    clearCategoryFilters,
    selectedPriorities,
    setSelectedPriorities,
    togglePriorityFilter,
    clearPriorityFilters,
    selectedProjects,
    setSelectedProjects,
    toggleProjectFilter,
    clearProjectFilters,
    sortBy,
    setSortBy,
    hasActiveFilters,
    resetFilters,
    addNote,
    updateNote,
    deleteNote,
    deleteNotesBulk,
    deleteConfirmNote,
    deleteConfirmNotes,
    requestDeleteNote,
    requestBulkDeleteNotes,
    confirmDeleteNote,
    cancelDeleteNote,
    isSelectionMode,
    selectedNoteIds,
    toggleSelectionMode,
    exitSelectionMode,
    toggleNoteSelection,
    selectNotes,
    clearSelection,
    undoDelete,
    undoItem,
    dismissUndo,
    toggleNoteDone,
    toggleDoToday,
    togglePinNote,
    toggleSubtask,
    archiveNote,
    restoreNote,
    archiveCompletedNotes,
    clearArchive,
    clearToday,
    setNoteReminder,
    clearNoteReminder,
    cleanUpProjectReferences,
    reorderNotes,
    editingNote,
    setEditingNote,
    openNoteViewer,
    noteModalMode,
    setNoteModalMode,
    isGuideOpen,
    setIsGuideOpen,
    exportNotes,
    importNotes,
    isPipSupported,
    pipWindow,
    togglePipMode,
  };

  return <NotesContext.Provider value={value}>{children}</NotesContext.Provider>;
}

export function useNotes() {
  const context = useContext(NotesContext);
  if (!context) {
    throw new Error('useNotes must be used within a NotesProvider');
  }
  return context;
}
