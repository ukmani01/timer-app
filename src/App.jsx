import { useCallback, useEffect, useRef, useState } from "react";
import "./App.css";

/* =====================================
   CONSTANTS
===================================== */

const STORAGE_KEY = "taskflow-tasks-v2";
const MAX_TITLE = 60;
const MAX_DESCRIPTION = 200;
const MAX_DURATION = 1440; // 24 hours (in minutes)
const POPUP_MS = 10000; // alert popup stays visible for 10 seconds
const COMPLETE_MESSAGE = "Your task has been completed successfully!";

const EMPTY_FORM = {
  title: "",
  description: "",
  date: "",
  time: "",
  duration: ""
};

const FIELD_ORDER = ["title", "description", "date", "time", "duration"];

/* Lightweight inline SVG icons (no dependencies) */
const ICONS = {
  search: (<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>),
  calendar: (<><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M8 3v4M16 3v4M3.5 10h17" /></>),
  check: (<path d="m5 12.5 4.5 4.5L19 7.5" />),
  play: (<path d="M8 5.5v13l11-6.5z" />),
  pause: (<path d="M8.5 5.5v13M15.5 5.5v13" />),
  reset: (<><path d="M4 12a8 8 0 1 0 2.6-5.9" /><path d="M4 4v4.5h4.5" /></>),
  trash: (<><path d="M4.5 7h15M10 11v6M14 11v6" /><path d="M6.5 7l1 12a2 2 0 0 0 2 1.8h5a2 2 0 0 0 2-1.8l1-12M9.5 7V4.5h5V7" /></>),
  edit: (<><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></>),
  plus: (<path d="M12 5v14M5 12h14" />),
  close: (<path d="M6 6l12 12M18 6 6 18" />),
  notes: (<><rect x="5" y="3.5" width="14" height="17" rx="3" /><path d="M9 9h6M9 13h6M9 17h3" /></>),
  bell: (<><path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 2h-15z" /><path d="M10 21h4" /></>),
  warning: (<><path d="M12 4 2.5 20h19z" /><path d="M12 10v4.5" /><circle cx="12" cy="17.2" r=".6" /></>)
};

function Icon({ name, size = 20, filled = false }) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  );
}

/* Form field wrapper: label + input + error message */
function Field({ id, label, error, hint, children }) {
  return (
    <div className={`field ${error ? "has-error" : ""}`}>
      <div className="field-label-row">
        <label htmlFor={id}>{label}</label>
        {hint}
      </div>
      {children}
      {error && (
        <p className="field-error" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/* Alert content shared by the popup and the bell panel */
function AlertBody({ task, onRestart, onFinish }) {
  return (
    <>
      <div className="alert-icon">
        <Icon name="bell" size={20} />
      </div>

      <div className="alert-body">
        <strong className="alert-title">{task.title}</strong>
        <p className="alert-message">{COMPLETE_MESSAGE}</p>
        <span className="alert-sub">
          Time's up · {formatDuration(task.duration)} finished
        </span>

        <div className="alert-actions">
          <button
            className="alert-btn alert-btn-primary"
            onClick={() => onRestart(task.id)}
          >
            <Icon name="reset" size={15} />
            Restart
          </button>
          <button className="alert-btn" onClick={() => onFinish(task.id)}>
            <Icon name="check" size={15} />
            Finished
          </button>
        </div>
      </div>
    </>
  );
}

/* =====================================
   HELPER FUNCTIONS
===================================== */

// Today's date as YYYY-MM-DD (local time, not UTC)
function getTodayString() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

// Current time as HH:MM (local time)
function getNowTimeString() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(
    d.getMinutes()
  ).padStart(2, "0")}`;
}

function formatDate(date) {
  if (!date) return "—";
  return new Date(`${date}T00:00`).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function formatClock(time) {
  if (!time) return "—";
  return new Date(`1970-01-01T${time}`).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  });
}

function formatDuration(minutes) {
  if (minutes >= 60) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m ? `${h}h ${m}m` : `${h}h`;
  }
  return `${minutes} min`;
}

function formatTime(totalSeconds) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

// Remaining seconds are always calculated from timestamps,
// so tab switching / throttled timers never cause drift.
function getRemainingSeconds(task, now) {
  if (task.endTime) {
    return Math.max(0, Math.ceil((task.endTime - now) / 1000));
  }
  return Math.max(0, Math.ceil(task.remainingMs / 1000));
}

/* =====================================
   VALIDATION
===================================== */

function validateForm(form, { existingTasks, editingId, originalDate }) {
  const errors = {};
  const title = form.title.trim();
  const description = form.description.trim();
  const today = getTodayString();
  const keepsOriginalDate = editingId !== null && form.date === originalDate;

  // Title
  if (!title) {
    errors.title = "Task title is required.";
  } else if (title.length > MAX_TITLE) {
    errors.title = `Title must be ${MAX_TITLE} characters or fewer.`;
  } else if (
    existingTasks.some(
      (t) =>
        t.id !== editingId &&
        t.title.toLowerCase() === title.toLowerCase() &&
        t.date === form.date &&
        t.time === form.time
    )
  ) {
    errors.title = "A task with this title, date and time already exists.";
  }

  // Description
  if (description.length > MAX_DESCRIPTION) {
    errors.description = `Description must be ${MAX_DESCRIPTION} characters or fewer.`;
  }

  // Date
  if (!form.date) {
    errors.date = "Please select a date.";
  } else if (form.date < today && !keepsOriginalDate) {
    errors.date = "Past dates are not allowed. Choose today or later.";
  }

  // Time
  if (!form.time) {
    errors.time = "Please select a time.";
  } else if (
    form.date === today &&
    form.time < getNowTimeString() &&
    !keepsOriginalDate
  ) {
    errors.time = "This time has already passed today.";
  }

  // Duration
  const durationText = String(form.duration).trim();
  const duration = Number(durationText);
  if (durationText === "") {
    errors.duration = "Duration is required.";
  } else if (Number.isNaN(duration)) {
    errors.duration = "Enter a valid number.";
  } else if (duration <= 0) {
    errors.duration = "Duration must be greater than 0 minutes.";
  } else if (!Number.isInteger(duration)) {
    errors.duration = "Enter a whole number of minutes.";
  } else if (duration > MAX_DURATION) {
    errors.duration = `Duration cannot exceed ${MAX_DURATION} minutes (24 hours).`;
  }

  return errors;
}

/* =====================================
   STORAGE (safe against corrupted data)
===================================== */

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const now = Date.now();

    return parsed
      .filter(
        (t) =>
          t &&
          typeof t.title === "string" &&
          t.title.trim() &&
          Number.isFinite(Number(t.duration)) &&
          Number(t.duration) > 0
      )
      .map((t, index) => {
        const duration = Math.floor(Number(t.duration));
        const fullMs = duration * 60000;

        const task = {
          id: Number.isFinite(t.id) ? t.id : Date.now() + index,
          title: t.title.trim(),
          description: typeof t.description === "string" ? t.description : "",
          date: typeof t.date === "string" ? t.date : "",
          time: typeof t.time === "string" ? t.time : "",
          duration,
          status: t.status === "completed" ? "completed" : "pending",
          remainingMs: Math.min(
            fullMs,
            Math.max(0, Number.isFinite(t.remainingMs) ? t.remainingMs : fullMs)
          ),
          endTime: Number.isFinite(t.endTime) ? t.endTime : null,
          alertPending: Boolean(t.alertPending)
        };

        if (task.status === "completed") {
          return { ...task, endTime: null, remainingMs: 0 };
        }

        // Timer was running when the page was closed/refreshed
        if (task.endTime) {
          if (task.endTime <= now) {
            // It finished while the page was closed
            return {
              ...task,
              status: "completed",
              endTime: null,
              remainingMs: 0,
              alertPending: true
            };
          }
          return { ...task, remainingMs: task.endTime - now };
        }

        return task;
      });
  } catch {
    return [];
  }
}

/* =====================================
   APP
===================================== */

export default function App() {
  const [tasks, setTasks] = useState(loadTasks);
  const [formdata, setFormData] = useState(EMPTY_FORM);
  const [touched, setTouched] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const [showPanel, setShowPanel] = useState(false); // bell panel
  const [popupIds, setPopupIds] = useState([]); // alerts currently shown as popup

  const submittingRef = useRef(false); // blocks double submit
  const tasksRef = useRef(tasks); // latest tasks for the timer tick
  const handledRef = useRef(new Set()); // tasks whose completion was handled
  const audioCtxRef = useRef(null);
  const toastTimeoutRef = useRef(null);
  const popupTimersRef = useRef({}); // auto-hide timers for popups
  const bellRef = useRef(null);
  const dirtyRef = useRef({}); // fields the user has actually edited

  const hasRunning = tasks.some((t) => t.status === "pending" && t.endTime);

  useEffect(() => {
    tasksRef.current = tasks;
  }, [tasks]);

  /* ---------- Alert popups (auto-hide after 10s, bell keeps them) ---------- */

  const dismissPopup = useCallback((id) => {
    clearTimeout(popupTimersRef.current[id]);
    delete popupTimersRef.current[id];
    setPopupIds((prev) => prev.filter((x) => x !== id));
  }, []);

  const showPopups = useCallback(
    (ids) => {
      ids.forEach((id) => {
        clearTimeout(popupTimersRef.current[id]);
        popupTimersRef.current[id] = setTimeout(
          () => dismissPopup(id),
          POPUP_MS
        );
      });
      setPopupIds((prev) => [...prev.filter((x) => !ids.includes(x)), ...ids]);
    },
    [dismissPopup]
  );

  useEffect(() => {
    const timers = popupTimersRef.current;
    return () => Object.values(timers).forEach(clearTimeout);
  }, []);

  // Persist tasks (timestamps are saved, so refresh keeps the timers correct)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      /* storage full or blocked – ignore */
    }
  }, [tasks]);

  /* ---------- Sound ---------- */

  // Browsers block audio until the user interacts, so unlock it on first click
  const unlockAudio = useCallback(() => {
    try {
      if (!audioCtxRef.current) {
        const AudioContextClass =
          window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) audioCtxRef.current = new AudioContextClass();
      }
      if (audioCtxRef.current && audioCtxRef.current.state === "suspended") {
        audioCtxRef.current.resume();
      }
    } catch {
      /* audio not supported */
    }
  }, []);

  useEffect(() => {
    window.addEventListener("pointerdown", unlockAudio, { once: true });
    return () => window.removeEventListener("pointerdown", unlockAudio);
  }, [unlockAudio]);

  // Three short beeps – played once per finished task
  function playNotificationSound() {
    const ctx = audioCtxRef.current;
    if (!ctx) return;

    [0, 0.3, 0.6].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + offset;

      osc.type = "sine";
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.35, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.25);
    });
  }

  /* ---------- Timer engine (ONE interval for all tasks) ---------- */

  const checkTimers = useCallback(() => {
    const current = Date.now();
    setNow(current);

    const finished = tasksRef.current.filter(
      (t) =>
        t.status === "pending" &&
        t.endTime &&
        t.endTime <= current &&
        !handledRef.current.has(t.id)
    );

    if (finished.length === 0) return;

    finished.forEach((t) => handledRef.current.add(t.id));
    const finishedIds = new Set(finished.map((t) => t.id));

    // Stop the timer, mark Completed and raise the alert
    setTasks((prev) =>
      prev.map((t) =>
        finishedIds.has(t.id) && t.endTime && t.endTime <= current
          ? {
              ...t,
              status: "completed",
              remainingMs: 0,
              endTime: null,
              alertPending: true
            }
          : t
      )
    );

    showPopups(finished.map((t) => t.id));
    playNotificationSound(); // once, even if several tasks finish together
  }, [showPopups]);

  useEffect(() => {
    if (!hasRunning) return;

    checkTimers();
    const interval = setInterval(checkTimers, 500);

    // When the user comes back to the tab, catch up immediately
    function handleVisibility() {
      if (!document.hidden) checkTimers();
    }
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [hasRunning, checkTimers]);

  /* ---------- Tab title shows pending alerts ---------- */

  const alertTasks = tasks.filter((t) => t.alertPending);

  useEffect(() => {
    const original = document.title;
    if (alertTasks.length > 0) {
      document.title = `(${alertTasks.length}) Time's up – Taskflow`;
    }
    return () => {
      document.title = original;
    };
  }, [alertTasks.length]);

  /* ---------- Toast ---------- */

  function showToast(message) {
    setToast(message);
    clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => setToast(null), 3000);
  }

  useEffect(() => {
    return () => clearTimeout(toastTimeoutRef.current);
  }, []);

  /* ---------- Modal ---------- */

  function openCreateModal() {
    submittingRef.current = false;
    dirtyRef.current = {};
    setShowPanel(false);
    setEditingId(null);
    setFormData(EMPTY_FORM);
    setTouched({});
    setShowModal(true);
  }

  function openEditModal(task) {
    submittingRef.current = false;
    dirtyRef.current = {};
    setShowPanel(false);
    setEditingId(task.id);
    setFormData({
      title: task.title,
      description: task.description,
      date: task.date,
      time: task.time,
      duration: String(task.duration)
    });
    setTouched({});
    setShowModal(true);
  }

  function closeModal() {
    setShowModal(false);
    setEditingId(null);
    setFormData(EMPTY_FORM);
    setTouched({});
  }

  useEffect(() => {
    if (!showModal && !deleteTarget && !showPanel) return;

    function handleEscape(e) {
      if (e.key !== "Escape") return;
      if (deleteTarget) setDeleteTarget(null);
      else if (showModal) closeModal();
      else setShowPanel(false);
    }

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [showModal, deleteTarget, showPanel]);

  // Close the bell panel when clicking outside it
  useEffect(() => {
    if (!showPanel) return;

    function handleOutside(e) {
      if (bellRef.current && !bellRef.current.contains(e.target)) {
        setShowPanel(false);
      }
    }

    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, [showPanel]);

  // Stop the page behind a modal from scrolling
  useEffect(() => {
    if (!showModal && !deleteTarget) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, [showModal, deleteTarget]);

  /* ---------- Form ---------- */

  const editingTask = tasks.find((t) => t.id === editingId);

  // Errors are recalculated on every render, so they disappear
  // automatically as soon as the user corrects the input.
  const errors = validateForm(formdata, {
    existingTasks: tasks,
    editingId,
    originalDate: editingTask ? editingTask.date : ""
  });

  function showError(name) {
    return touched[name] ? errors[name] : "";
  }

  function handleChange(e) {
    const { name, value } = e.target;
    dirtyRef.current[name] = true;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setTouched((prev) => ({ ...prev, [name]: true }));
  }

  // Only show an error on blur if the user actually edited the field.
  // Merely tapping through an empty form no longer shows red errors.
  function handleBlur(e) {
    const { name } = e.target;
    if (dirtyRef.current[name]) {
      setTouched((prev) => ({ ...prev, [name]: true }));
    }
  }

  function inputProps(name) {
    const error = showError(name);
    return {
      id: `task-${name}`,
      name,
      value: formdata[name],
      onChange: handleChange,
      onBlur: handleBlur,
      className: error ? "input-error" : "",
      "aria-invalid": error ? "true" : "false",
      "aria-describedby": error ? `task-${name}-error` : undefined
    };
  }

  function onSubmit(e) {
    e.preventDefault();

    if (submittingRef.current) return; // duplicate submit guard

    const firstInvalid = FIELD_ORDER.find((field) => errors[field]);
    if (firstInvalid) {
      setTouched({
        title: true,
        description: true,
        date: true,
        time: true,
        duration: true
      });
      const el = document.getElementById(`task-${firstInvalid}`);
      if (el) el.focus();
      return;
    }

    submittingRef.current = true;

    const clean = {
      title: formdata.title.trim().replace(/\s+/g, " "),
      description: formdata.description.trim(),
      date: formdata.date,
      time: formdata.time,
      duration: Number(formdata.duration)
    };

    if (editingId !== null) {
      handledRef.current.delete(editingId);
      if (editingTask && editingTask.duration !== clean.duration) {
        dismissPopup(editingId);
      }

      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== editingId) return t;
          const durationChanged = t.duration !== clean.duration;

          return {
            ...t,
            ...clean,
            ...(durationChanged
              ? {
                  remainingMs: clean.duration * 60000,
                  endTime: null,
                  status: "pending",
                  alertPending: false
                }
              : {})
          };
        })
      );
      showToast("Task updated successfully.");
    } else {
      const newTask = {
        ...clean,
        id: Date.now(),
        status: "pending",
        remainingMs: clean.duration * 60000,
        endTime: null,
        alertPending: false
      };

      setTasks((prev) => [newTask, ...prev]);
      showToast("Task added successfully.");
    }

    closeModal();
  }

  /* ---------- Task actions ---------- */

  function startTimer(id) {
    unlockAudio();
    const current = Date.now();
    setNow(current);
    handledRef.current.delete(id);

    setTasks((prev) =>
      prev.map((t) =>
        t.id === id && t.status === "pending" && !t.endTime && t.remainingMs > 0
          ? { ...t, endTime: current + t.remainingMs }
          : t
      )
    );
  }

  function pauseTimer(id) {
    const current = Date.now();

    setTasks((prev) =>
      prev.map((t) =>
        t.id === id && t.endTime
          ? {
              ...t,
              remainingMs: Math.max(0, t.endTime - current),
              endTime: null
            }
          : t
      )
    );
  }

  // Back to full duration, pending, not running
  function resetTask(id) {
    handledRef.current.delete(id);
    dismissPopup(id);

    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              status: "pending",
              remainingMs: t.duration * 60000,
              endTime: null,
              alertPending: false
            }
          : t
      )
    );
  }

  // Restart from the time-up alert: reset AND start again
  function restartFromAlert(id) {
    unlockAudio();
    dismissPopup(id);
    const current = Date.now();
    setNow(current);
    handledRef.current.delete(id);

    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              status: "pending",
              remainingMs: t.duration * 60000,
              endTime: current + t.duration * 60000,
              alertPending: false
            }
          : t
      )
    );
  }

  function dismissAlert(id) {
    dismissPopup(id);
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, alertPending: false } : t))
    );
  }

  // "Mark all finished" in the bell panel
  function finishAllAlerts() {
    Object.keys(popupTimersRef.current).forEach((id) =>
      clearTimeout(popupTimersRef.current[id])
    );
    popupTimersRef.current = {};
    setPopupIds([]);
    setTasks((prev) =>
      prev.map((t) => (t.alertPending ? { ...t, alertPending: false } : t))
    );
  }

  function markCompleted(id) {
    dismissPopup(id);
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              status: "completed",
              endTime: null,
              alertPending: false
            }
          : t
      )
    );
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    handledRef.current.delete(id);
    dismissPopup(id);
    setTasks((prev) => prev.filter((t) => t.id !== id));
    setDeleteTarget(null);
    showToast("Task deleted.");
  }

  /* ---------- Derived data ---------- */

  const query = search.trim().toLowerCase();

  const visibleTasks = tasks
    .filter((t) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "pending" && t.status === "pending") ||
        (filter === "completed" && t.status === "completed");

      const matchesSearch =
        t.title.toLowerCase().includes(query) ||
        t.description.toLowerCase().includes(query);

      return matchesFilter && matchesSearch;
    })
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

  const completedCount = tasks.filter((t) => t.status === "completed").length;
  const pendingCount = tasks.length - completedCount;

  /* =====================================
     RENDER
  ===================================== */

  return (
    <div className="app-shell">
      {/* Header */}
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">
            <Icon name="check" size={18} />
          </div>
          <span>Taskflow</span>
        </div>

        <div className="header-right">
          <div className="bell-wrap" ref={bellRef}>
            <button
              className="bell-btn"
              onClick={() => setShowPanel((open) => !open)}
              aria-label={`Notifications${
                alertTasks.length ? `, ${alertTasks.length} new` : ""
              }`}
              aria-haspopup="true"
              aria-expanded={showPanel}
            >
              <Icon name="bell" size={20} />
              {alertTasks.length > 0 && (
                <span className="bell-badge">
                  {alertTasks.length > 9 ? "9+" : alertTasks.length}
                </span>
              )}
            </button>

            {showPanel && (
              <div
                className="notif-panel"
                role="dialog"
                aria-label="Notifications"
              >
                <div className="notif-header">
                  <h2>Notifications</h2>
                  {alertTasks.length > 1 && (
                    <button className="link-btn" onClick={finishAllAlerts}>
                      Mark all finished
                    </button>
                  )}
                </div>

                {alertTasks.length === 0 ? (
                  <div className="notif-empty">
                    <Icon name="check" size={22} />
                    <p>You're all caught up.</p>
                  </div>
                ) : (
                  <ul className="notif-list">
                    {alertTasks.map((task) => (
                      <li className="notif-item" key={task.id}>
                        <AlertBody
                          task={task}
                          onRestart={restartFromAlert}
                          onFinish={dismissAlert}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <span className="workspace-label">Personal</span>
          <div className="profile-avatar">M</div>
        </div>
      </header>

      {/* Time-up popups: 10 seconds, never over a form, then they live in the bell */}
      {!showModal && !deleteTarget && !showPanel && (
        <div className="popup-stack" aria-live="assertive">
          {alertTasks
            .filter((t) => popupIds.includes(t.id))
            .slice(-3)
            .map((task) => (
              <div className="alert-card" role="alert" key={task.id}>
                <AlertBody
                  task={task}
                  onRestart={restartFromAlert}
                  onFinish={dismissAlert}
                />
                <button
                  className="popup-close"
                  onClick={() => dismissPopup(task.id)}
                  aria-label="Hide popup (still available in notifications)"
                  title="Hide (stays in notifications)"
                >
                  <Icon name="close" size={16} />
                </button>
                <span
                  className="popup-timer"
                  style={{ animationDuration: `${POPUP_MS}ms` }}
                />
              </div>
            ))}
        </div>
      )}

      <main className="workspace">
        {/* Greeting + stats */}
        <section className="welcome-section">
          <div className="welcome-text">
            <h1>My Tasks</h1>
            <p>Organize your thoughts. Focus on what matters.</p>
          </div>

          <div className="task-summary">
            <div className="stat">
              <strong>{tasks.length}</strong>
              <span>Total</span>
            </div>
            <div className="stat stat-pending">
              <strong>{pendingCount}</strong>
              <span>Pending</span>
            </div>
            <div className="stat stat-done">
              <strong>{completedCount}</strong>
              <span>Completed</span>
            </div>
          </div>
        </section>

        {/* Search + filters */}
        <section className="toolbar">
          <div className="search-box">
            <Icon name="search" size={19} />
            <input
              type="search"
              placeholder="Search your tasks"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search tasks"
            />
          </div>

          <div className="filter-group" role="tablist">
            {["all", "pending", "completed"].map((item) => (
              <button
                key={item}
                role="tab"
                aria-selected={filter === item}
                className={`filter-btn ${
                  filter === item ? "active-filter" : ""
                }`}
                onClick={() => setFilter(item)}
              >
                {item.charAt(0).toUpperCase() + item.slice(1)}
              </button>
            ))}
          </div>
        </section>

        {/* List heading */}
        <section className="list-heading">
          <div>
            <h2>
              {filter === "all"
                ? "All tasks"
                : filter === "pending"
                ? "Pending tasks"
                : "Completed tasks"}
            </h2>
            <span className="count-pill">{visibleTasks.length}</span>
          </div>

          <span className="sort-label">Sorted by date and time</span>
        </section>

        {/* Task table */}
        {visibleTasks.length === 0 ? (
          <section className="empty-state">
            <div className="empty-visual">
              <Icon name="notes" size={30} />
            </div>

            <h3>
              {query
                ? "No matching tasks"
                : filter === "completed"
                ? "No completed tasks yet"
                : filter === "pending"
                ? "All caught up!"
                : "Your workspace is ready"}
            </h3>

            <p>
              {query
                ? "Try searching with another keyword."
                : filter === "all"
                ? "Create your first task and start organizing your day."
                : "Tasks will appear here as you work through them."}
            </p>

            {!query && filter === "all" && (
              <button className="empty-create-btn" onClick={openCreateModal}>
                <Icon name="plus" size={18} />
                Create your first task
              </button>
            )}
          </section>
        ) : (
          <section className="table-wrap">
            <table className="task-table">
              <thead>
                <tr>
                  <th className="col-sno">S.No</th>
                  <th>Task title</th>
                  <th>Description</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Duration</th>
                  <th>Timer</th>
                  <th>Status</th>
                  <th className="col-actions">Action</th>
                </tr>
              </thead>

              <tbody>
                {visibleTasks.map((task, index) => {
                  const isRunning =
                    task.status === "pending" && Boolean(task.endTime);
                  const isCompleted = task.status === "completed";
                  const seconds = getRemainingSeconds(task, now);

                  return (
                    <tr
                      key={task.id}
                      className={`${isCompleted ? "row-done" : ""} ${
                        isRunning ? "row-running" : ""
                      } ${task.alertPending ? "row-timeup" : ""}`}
                    >
                      <td className="col-sno" data-label="No.">{index + 1}</td>

                      <td className="cell-title" data-label="Task">{task.title}</td>

                      <td className="cell-desc-td" data-label="Description">
                        <p className="cell-desc" title={task.description}>
                          {task.description || "—"}
                        </p>
                      </td>

                      <td className="nowrap" data-label="Date">{formatDate(task.date)}</td>
                      <td className="nowrap" data-label="Time">{formatClock(task.time)}</td>
                      <td className="nowrap" data-label="Duration">{formatDuration(task.duration)}</td>

                      <td className="nowrap" data-label="Timer">
                        {task.alertPending ? (
                          <span className="timer-chip timer-timeup">
                            <Icon name="warning" size={14} />
                            Time's up
                          </span>
                        ) : (
                          <span
                            className={`timer-chip ${
                              isRunning ? "timer-running" : ""
                            }`}
                          >
                            {isRunning && <span className="pulse-dot" />}
                            {isCompleted ? "00:00" : formatTime(seconds)}
                          </span>
                        )}
                      </td>

                      <td className="nowrap" data-label="Status">
                        <span
                          className={`badge ${
                            isCompleted ? "badge-completed" : "badge-pending"
                          }`}
                        >
                          {isCompleted ? "Completed" : "Pending"}
                        </span>
                      </td>

                      <td className="col-actions" data-label="Action">
                        <div className="row-actions">
                          {isRunning ? (
                            <button
                              className="row-btn row-btn-pause"
                              onClick={() => pauseTimer(task.id)}
                            >
                              <Icon name="pause" size={14} />
                              Pause
                            </button>
                          ) : (
                            <button
                              className="row-btn row-btn-start"
                              onClick={() => startTimer(task.id)}
                              disabled={isCompleted || seconds === 0}
                              title={
                                isCompleted
                                  ? "Completed tasks can't be started"
                                  : "Start timer"
                              }
                            >
                              <Icon name="play" size={14} filled />
                              Start
                            </button>
                          )}

                          {!isCompleted && (
                            <button
                              className="icon-btn icon-btn-success"
                              onClick={() => markCompleted(task.id)}
                              title="Mark as completed"
                              aria-label={`Mark ${task.title} as completed`}
                            >
                              <Icon name="check" size={17} />
                            </button>
                          )}

                          <button
                            className="icon-btn"
                            onClick={() => resetTask(task.id)}
                            title={
                              isCompleted ? "Restart task" : "Reset timer"
                            }
                            aria-label={`Reset ${task.title}`}
                          >
                            <Icon name="reset" size={17} />
                          </button>

                          <button
                            className="icon-btn"
                            onClick={() => openEditModal(task)}
                            title="Edit task"
                            aria-label={`Edit ${task.title}`}
                          >
                            <Icon name="edit" size={17} />
                          </button>

                          <button
                            className="icon-btn icon-btn-danger"
                            onClick={() => setDeleteTarget(task)}
                            title="Delete task"
                            aria-label={`Delete ${task.title}`}
                          >
                            <Icon name="trash" size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        )}
      </main>

      {/* Floating create button */}
      <button
        className="floating-create"
        onClick={openCreateModal}
        aria-label="Create new task"
      >
        <Icon name="plus" size={26} />
        <span className="fab-tooltip">Create task</span>
      </button>

      {/* Toast */}
      {toast && (
        <div className="toast" role="status">
          <Icon name="check" size={16} />
          {toast}
        </div>
      )}

      {/* Create / edit task modal */}
      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div
            className="create-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <div className="modal-header">
              <div>
                <h2 id="modal-title">
                  {editingId !== null ? "Edit task" : "New task"}
                </h2>
                <p>Capture what you need to get done.</p>
              </div>

              <button
                className="close-modal"
                onClick={closeModal}
                aria-label="Close"
                type="button"
              >
                <Icon name="close" size={20} />
              </button>
            </div>

            <form onSubmit={onSubmit} noValidate>
              <Field
                id="task-title"
                label="Task title"
                error={showError("title")}
              >
                <input
                  type="text"
                  placeholder="What needs to be done?"
                  autoFocus
                  autoComplete="off"
                  {...inputProps("title")}
                />
              </Field>

              <Field
                id="task-description"
                label="Description (optional)"
                error={showError("description")}
                hint={
                  <span
                    className={`char-count ${
                      formdata.description.trim().length > MAX_DESCRIPTION
                        ? "char-count-over"
                        : ""
                    }`}
                  >
                    {formdata.description.trim().length}/{MAX_DESCRIPTION}
                  </span>
                }
              >
                <textarea
                  placeholder="Add some details"
                  {...inputProps("description")}
                />
              </Field>

              <div className="modal-row">
                <Field id="task-date" label="Date" error={showError("date")}>
                  <input
                    type="date"
                    min={editingTask ? undefined : getTodayString()}
                    {...inputProps("date")}
                  />
                </Field>

                <Field id="task-time" label="Time" error={showError("time")}>
                  <input type="time" {...inputProps("time")} />
                </Field>
              </div>

              <Field
                id="task-duration"
                label="Focus duration (minutes)"
                error={showError("duration")}
              >
                <input
                  type="number"
                  step="1"
                  inputMode="numeric"
                  placeholder="Example: 25"
                  onKeyDown={(e) => {
                    if (["e", "E", "+", "."].includes(e.key)) e.preventDefault();
                  }}
                  {...inputProps("duration")}
                />
              </Field>

              <div className="modal-footer">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={closeModal}
                >
                  Cancel
                </button>

                <button type="submit" className="save-btn">
                  {editingId !== null ? "Save changes" : "Add task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {deleteTarget && (
        <div className="modal-overlay" onClick={() => setDeleteTarget(null)}>
          <div
            className="confirm-modal"
            onClick={(e) => e.stopPropagation()}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
          >
            <h2 id="confirm-title">Delete this task?</h2>
            <p>
              "<strong className="confirm-name">{deleteTarget.title}</strong>"
              will be removed permanently. This can't be undone.
            </p>

            <div className="modal-footer">
              <button
                type="button"
                className="cancel-btn"
                onClick={() => setDeleteTarget(null)}
                autoFocus
              >
                Cancel
              </button>
              <button
                type="button"
                className="danger-btn"
                onClick={confirmDelete}
              >
                Delete task
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}