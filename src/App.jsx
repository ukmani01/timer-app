import { useEffect, useState } from "react";
import "./App.css";

/* Lightweight inline SVG icons (no dependencies) */
const ICONS = {
  search: (<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>),
  calendar: (<><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M8 3v4M16 3v4M3.5 10h17" /></>),
  clock: (<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>),
  timer: (<><circle cx="12" cy="13.5" r="7.5" /><path d="M12 9.5v4l2.5 1.5M9.5 2.5h5" /></>),
  check: (<path d="m5 12.5 4.5 4.5L19 7.5" />),
  pending: (<><circle cx="12" cy="12" r="8.5" /><path d="M12 8v4" /><circle cx="12" cy="15.5" r=".6" /></>),
  play: (<path d="M8 5.5v13l11-6.5z" />),
  pause: (<><path d="M8.5 5.5v13M15.5 5.5v13" /></>),
  reset: (<><path d="M4 12a8 8 0 1 0 2.6-5.9" /><path d="M4 4v4.5h4.5" /></>),
  trash: (<><path d="M4.5 7h15M10 11v6M14 11v6" /><path d="M6.5 7l1 12a2 2 0 0 0 2 1.8h5a2 2 0 0 0 2-1.8l1-12M9.5 7V4.5h5V7" /></>),
  plus: (<path d="M12 5v14M5 12h14" />),
  close: (<path d="M6 6l12 12M18 6 6 18" />),
  notes: (<><rect x="5" y="3.5" width="14" height="17" rx="3" /><path d="M9 9h6M9 13h6M9 17h3" /></>)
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

export default function App() {
  const [formdata, setFormData] = useState({
    title: "",
    description: "",
    date: "",
    time: "",
    duration: ""
  });

  const [tasks, setTasks] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  // Check whether any timer is running
  const hasRunning = tasks.some((task) => task.isRunning);

  // Timer functionality
  useEffect(() => {
    if (!hasRunning) return;

    const interval = setInterval(() => {
      setTasks((prevTasks) =>
        prevTasks.map((task) => {
          if (!task.isRunning) return task;

          const remaining = Math.max(0, task.remainingSeconds - 1);

          return {
            ...task,
            remainingSeconds: remaining,
            isRunning: remaining > 0
          };
        })
      );
    }, 1000);

    return () => clearInterval(interval);
  }, [hasRunning]);

  // Close modal with a short exit animation
  function closeModal() {
    setIsClosing(true);
    setTimeout(() => {
      setShowModal(false);
      setIsClosing(false);
    }, 220);
  }

  // Close modal using Escape key
  useEffect(() => {
    if (!showModal) return;

    function handleEscape(e) {
      if (e.key === "Escape") {
        closeModal();
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [showModal]);

  // Handle form inputs
  function handleChange(e) {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  }

  // Create new task
  function onSubmit(e) {
    e.preventDefault();

    if (
      !formdata.title.trim() ||
      !formdata.duration ||
      Number(formdata.duration) <= 0
    ) {
      alert("Please enter a task title and valid duration");
      return;
    }

    const newTask = {
      ...formdata,
      id: Date.now(),
      remainingSeconds: Number(formdata.duration) * 60,
      isRunning: false,
      isCompleted: false
    };

    setTasks((prev) => [newTask, ...prev]);

    setFormData({
      title: "",
      description: "",
      date: "",
      time: "",
      duration: ""
    });

    closeModal();
  }

  // Start / Pause timer
  function toggleTimer(id) {
    setTasks((prevTasks) =>
      prevTasks.map((task) =>
        task.id === id
          ? {
              ...task,
              isRunning: task.remainingSeconds > 0 && !task.isRunning
            }
          : task
      )
    );
  }

  // Reset timer
  function resetTimer(id) {
    setTasks((prevTasks) =>
      prevTasks.map((task) =>
        task.id === id
          ? {
              ...task,
              remainingSeconds: Number(task.duration) * 60,
              isRunning: false
            }
          : task
      )
    );
  }

  // Mark Completed / Pending
  function toggleComplete(id) {
    setTasks((prevTasks) =>
      prevTasks.map((task) =>
        task.id === id
          ? {
              ...task,
              isCompleted: !task.isCompleted,
              isRunning: false
            }
          : task
      )
    );
  }

  // Delete task
  function deleteTask(id) {
    setTasks((prevTasks) => prevTasks.filter((task) => task.id !== id));
  }

  // Format timer
  function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(remaining).padStart(
      2,
      "0"
    )}`;
  }

  // Filter and search tasks
  const filteredTasks = tasks.filter((task) => {
    const matchesFilter =
      filter === "all" ||
      (filter === "pending" && !task.isCompleted) ||
      (filter === "completed" && task.isCompleted);

    const matchesSearch =
      task.title.toLowerCase().includes(search.toLowerCase()) ||
      task.description.toLowerCase().includes(search.toLowerCase());

    return matchesFilter && matchesSearch;
  });

  const completedCount = tasks.filter((task) => task.isCompleted).length;
  const pendingCount = tasks.length - completedCount;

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
          <span className="workspace-label">Personal</span>
          <div className="profile-avatar">M</div>
        </div>
      </header>

      <main className="workspace">
        {/* Greeting + stats */}
        <section className="welcome-section">
          <div className="welcome-text">
            <h1>My Tasks</h1>
            <p>Organize your thoughts. Focus on what matters.</p>
          </div>

          <div className="task-summary">
            <div className="stat stat-total">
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
            <Icon name="search" size={20} />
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
            <span className="count-pill">{filteredTasks.length}</span>
          </div>

          <span className="sort-label">Recently created</span>
        </section>

        {/* Task cards */}
        {filteredTasks.length === 0 ? (
          <section className="empty-state">
            <div className="empty-visual">
              <Icon name="notes" size={34} />
            </div>

            <h3>
              {search
                ? "No matching tasks"
                : filter === "completed"
                ? "No completed tasks yet"
                : filter === "pending"
                ? "All caught up!"
                : "Your workspace is ready"}
            </h3>

            <p>
              {search
                ? "Try searching with another keyword."
                : "Create your first task and start organizing your day."}
            </p>

            {!search && filter === "all" && (
              <button
                className="empty-create-btn"
                onClick={() => setShowModal(true)}
              >
                <Icon name="plus" size={18} />
                Create your first task
              </button>
            )}
          </section>
        ) : (
          <section className="task-grid">
            {filteredTasks.map((task) => {
              const total = Number(task.duration) * 60;
              const progress = total
                ? Math.round(((total - task.remainingSeconds) / total) * 100)
                : 0;

              return (
                <article
                  className={`task-card tone-${task.id % 6} ${
                    task.isCompleted ? "task-done" : ""
                  } ${task.isRunning ? "task-running" : ""}`}
                  key={task.id}
                >
                  <div className="card-top">
                    <span
                      className={`status-chip ${
                        task.isCompleted ? "chip-done" : "chip-pending"
                      }`}
                    >
                      <Icon
                        name={task.isCompleted ? "check" : "pending"}
                        size={14}
                      />
                      {task.isCompleted ? "Completed" : "In progress"}
                    </span>

                    <button
                      className="delete-icon"
                      onClick={() => deleteTask(task.id)}
                      aria-label={`Delete ${task.title}`}
                      title="Delete task"
                    >
                      <Icon name="trash" size={19} />
                    </button>
                  </div>

                  <div className="card-content">
                    <h3>{task.title}</h3>
                    {task.description && <p>{task.description}</p>}
                  </div>

                  <div className="task-meta">
                    {task.date && (
                      <span>
                        <Icon name="calendar" size={15} />
                        {task.date}
                      </span>
                    )}

                    {task.time && (
                      <span>
                        <Icon name="clock" size={15} />
                        {task.time}
                      </span>
                    )}

                    <span>
                      <Icon name="timer" size={15} />
                      {task.duration} min
                    </span>
                  </div>

                  <div className="timer-area">
                    <div className="timer-info">
                      <span className="timer-caption">
                        {task.remainingSeconds === 0
                          ? "Time finished"
                          : task.isRunning
                          ? "Timer running"
                          : "Time remaining"}
                      </span>

                      <strong className="timer-value">
                        {formatTime(task.remainingSeconds)}
                      </strong>
                    </div>

                    <div className="timer-actions">
                      <button
                        className={`timer-btn ${
                          task.isRunning ? "timer-btn-pause" : ""
                        }`}
                        onClick={() => toggleTimer(task.id)}
                        disabled={
                          task.remainingSeconds === 0 || task.isCompleted
                        }
                      >
                        <Icon
                          name={task.isRunning ? "pause" : "play"}
                          size={16}
                          filled={!task.isRunning}
                        />
                        {task.isRunning ? "Pause" : "Start"}
                      </button>

                      <button
                        className="reset-icon"
                        onClick={() => resetTimer(task.id)}
                        title="Reset timer"
                        aria-label="Reset timer"
                      >
                        <Icon name="reset" size={18} />
                      </button>
                    </div>
                  </div>

                  <div className="progress-track" aria-hidden="true">
                    <div
                      className="progress-fill"
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  <div className="card-footer">
                    <label className="complete-control">
                      <input
                        type="checkbox"
                        checked={task.isCompleted}
                        onChange={() => toggleComplete(task.id)}
                      />
                      <span className="check-box">
                        <Icon name="check" size={14} />
                      </span>
                      <span>
                        {task.isCompleted
                          ? "Mark as pending"
                          : "Mark as completed"}
                      </span>
                    </label>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>

      {/* Floating create button */}
      <button
        className="floating-create"
        onClick={() => setShowModal(true)}
        aria-label="Create new task"
      >
        <Icon name="plus" size={28} />
        <div className="fab-tooltip">Create task</div>
      </button>

      {/* Create task modal */}
      {showModal && (
        <div
          className={`modal-overlay ${isClosing ? "is-closing" : ""}`}
          onClick={closeModal}
        >
          <div
            className="create-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <div className="modal-grabber" aria-hidden="true" />

            <div className="modal-header">
              <div>
                <h2 id="modal-title">New task</h2>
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

            <form onSubmit={onSubmit}>
              <label htmlFor="task-title">Task title</label>
              <input
                id="task-title"
                type="text"
                name="title"
                placeholder="What needs to be done?"
                value={formdata.title}
                onChange={handleChange}
                autoFocus
                required
              />

              <label htmlFor="task-description">Description</label>
              <textarea
                id="task-description"
                name="description"
                placeholder="Add some details"
                value={formdata.description}
                onChange={handleChange}
              />

              <div className="modal-row">
                <div>
                  <label htmlFor="task-date">Date</label>
                  <input
                    id="task-date"
                    type="date"
                    name="date"
                    value={formdata.date}
                    onChange={handleChange}
                  />
                </div>

                <div>
                  <label htmlFor="task-time">Time</label>
                  <input
                    id="task-time"
                    type="time"
                    name="time"
                    value={formdata.time}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <label htmlFor="task-duration">Focus duration (minutes)</label>
              <input
                id="task-duration"
                type="number"
                name="duration"
                min="1"
                inputMode="numeric"
                placeholder="Example: 25"
                value={formdata.duration}
                onChange={handleChange}
                required
              />

              <div className="modal-footer">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={closeModal}
                >
                  Cancel
                </button>

                <button type="submit" className="save-btn">
                  Add task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}