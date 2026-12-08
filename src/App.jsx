import { useEffect, useMemo, useState } from 'react';
import { Check, CheckCheck, Circle, ListTodo, Plus, Sparkles, Trash2 } from 'lucide-react';

const STORAGE_KEY = 'daymark.tasks.v1';
const FILTERS = [
  { id: 'all', label: 'All tasks' },
  { id: 'active', label: 'To do' },
  { id: 'completed', label: 'Completed' },
];

function readTasks() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(stored)
      ? stored.filter((task) => task && typeof task.id === 'string' && typeof task.text === 'string' && typeof task.completed === 'boolean')
      : [];
  } catch {
    return [];
  }
}

function greetingForHour(hour) {
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function App() {
  const [tasks, setTasks] = useState(readTasks);
  const [filter, setFilter] = useState('all');
  const [draft, setDraft] = useState('');
  const [inputError, setInputError] = useState('');

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // The app remains usable when browser storage is unavailable or full.
    }
  }, [tasks]);

  const remaining = tasks.filter((task) => !task.completed).length;
  const completed = tasks.length - remaining;
  const visibleTasks = useMemo(() => tasks.filter((task) => {
    if (filter === 'active') return !task.completed;
    if (filter === 'completed') return task.completed;
    return true;
  }), [filter, tasks]);
  const today = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());
  const greeting = greetingForHour(new Date().getHours());

  function addTask(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) {
      setInputError('Write a task first, then add it to your list.');
      return;
    }
    setTasks((current) => [{ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, text, completed: false, createdAt: new Date().toISOString() }, ...current]);
    setDraft('');
    setInputError('');
  }

  function toggleTask(id) {
    setTasks((current) => current.map((task) => task.id === id ? { ...task, completed: !task.completed } : task));
  }

  function deleteTask(id) {
    setTasks((current) => current.filter((task) => task.id !== id));
  }

  function clearCompleted() {
    setTasks((current) => current.filter((task) => !task.completed));
  }

  const progress = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#home" aria-label="Daymark home">
          <span className="brand-mark"><CheckCheck size={20} strokeWidth={2.5} /></span>
          <span>daymark<span className="brand-period">.</span></span>
        </a>
        <div className="sidebar-caption">YOUR SPACE</div>
        <nav className="side-nav" aria-label="Task filters">
          {FILTERS.map((item) => {
            const count = item.id === 'all' ? tasks.length : item.id === 'active' ? remaining : completed;
            return (
              <button className={`nav-item ${filter === item.id ? 'selected' : ''}`} key={item.id} onClick={() => setFilter(item.id)}>
                {item.id === 'all' ? <ListTodo size={18} /> : item.id === 'active' ? <Circle size={18} /> : <Check size={18} />}
                <span>{item.label}</span><span className="nav-count">{count}</span>
              </button>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="focus-card">
            <div className="focus-icon"><Sparkles size={17} /></div>
            <p className="focus-title">Small steps count.</p>
            <p className="focus-copy">One thing at a time is still progress.</p>
            <div className="focus-progress"><span style={{ width: `${progress}%` }} /></div>
            <div className="focus-foot"><span>Today’s progress</span><strong>{progress}%</strong></div>
          </div>
          <div className="storage-note"><span className="storage-dot" /> Saved on this device</div>
        </div>
      </aside>

      <main className="main-content" id="home">
        <header className="topbar"><span className="date-label">{today}</span><span className="avatar" aria-label="Your workspace">D</span></header>
        <section className="content-wrap">
          <div className="welcome-row">
            <div><p className="eyebrow">A FRESH PAGE</p><h1>{greeting},<br /><span>let’s make today count.</span></h1></div>
            <div className="today-badge"><span className="sun">✳</span><span>{remaining === 0 ? 'You’re all caught up' : `${remaining} ${remaining === 1 ? 'thing' : 'things'} on your plate`}</span></div>
          </div>

          <form className="add-form" onSubmit={addTask}>
            <span className="add-icon"><Plus size={20} /></span>
            <input aria-label="New task" placeholder="What needs to get done?" value={draft} onChange={(event) => { setDraft(event.target.value); setInputError(''); }} maxLength={180} />
            <button type="submit" className="add-button">Add task <span>↵</span></button>
          </form>
          {inputError && <p className="input-error" role="alert">{inputError}</p>}

          <div className="list-header">
            <div><h2>{filter === 'all' ? 'Your tasks' : filter === 'active' ? 'To do' : 'Completed'}</h2><span className="list-subtitle">{tasks.length === 0 ? 'A little clarity goes a long way' : `${visibleTasks.length} ${visibleTasks.length === 1 ? 'task' : 'tasks'} ${filter === 'all' ? 'in your list' : ''}`}</span></div>
            <div className="list-actions">
              <div className="filter-tabs" role="tablist" aria-label="Filter tasks">
                {FILTERS.map((item) => <button key={item.id} role="tab" aria-selected={filter === item.id} className={filter === item.id ? 'tab-active' : ''} onClick={() => setFilter(item.id)} type="button">{item.label}</button>)}
              </div>
              {completed > 0 && <button className="clear-button" onClick={clearCompleted} type="button">Clear done</button>}
            </div>
          </div>

          <section className="task-list" aria-label="Tasks">
            {visibleTasks.length > 0 ? visibleTasks.map((task) => (
              <article className={`task-row ${task.completed ? 'is-completed' : ''}`} key={task.id}>
                <button className="check-button" aria-label={task.completed ? `Mark ${task.text} as to do` : `Complete ${task.text}`} onClick={() => toggleTask(task.id)}>
                  {task.completed && <Check size={15} strokeWidth={3} />}
                </button>
                <span className="task-text">{task.text}</span>
                <span className="task-created">{task.createdAt ? new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(new Date(task.createdAt)) : ''}</span>
                <button className="delete-button" aria-label={`Delete ${task.text}`} onClick={() => deleteTask(task.id)}><Trash2 size={16} /></button>
              </article>
            )) : (
              <div className="empty-state">
                <div className="empty-art"><span className="empty-spark">✳</span><CheckCheck size={27} /></div>
                <h3>{filter === 'completed' ? 'Nothing checked off yet' : filter === 'active' ? 'You’re all caught up' : 'A clear space to start'}</h3>
                <p>{filter === 'completed' ? 'Finished tasks will find a home here.' : filter === 'active' ? 'Take a breath. You’ve earned this moment.' : 'Add a task above and make it happen, one step at a time.'}</p>
                {filter !== 'all' && <button className="show-all-button" onClick={() => setFilter('all')}>See all tasks</button>}
              </div>
            )}
          </section>
          <footer className="page-footer"><span>Progress is progress, no matter the pace.</span><span>Made for your day <span className="footer-heart">♥</span></span></footer>
        </section>
      </main>
    </div>
  );
}

export default App;
