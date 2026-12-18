import React, { useEffect, useState } from "react";

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [health, setHealth] = useState(null);
  const [computeMsg, setComputeMsg] = useState("");
  const [computing, setComputing] = useState(false);
  const [error, setError] = useState("");

  const loadData = async () => {
    try {
      setError("");
      const [tasksRes, healthRes] = await Promise.all([
        fetch("/tasks"),
        fetch("/health")
      ]);
      if (!tasksRes.ok) throw new Error("Backend unavailable");
      setTasks(await tasksRes.json());
      setHealth(await healthRes.json());
    } catch (err) {
      setHealth({ status: "offline", database: "unreachable" });
      setError("Cannot reach backend API (/tasks). Check backend or MongoDB container.");
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const addTask = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      const res = await fetch("/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title })
      });
      if (!res.ok) throw new Error("Failed to add task");
      setTitle("");
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteTask = async (id) => {
    await fetch(`/tasks/${id}`, { method: "DELETE" });
    loadData();
  };

  const runCompute = async () => {
    setComputing(true);
    setComputeMsg("Running CPU workload on Express backend...");
    try {
      const res = await fetch("/compute");
      const data = await res.json();
      setComputeMsg(`Computed on container ${data.container} (result: ${data.total})`);
    } catch {
      setComputeMsg("Compute request failed.");
    } finally {
      setComputing(false);
    }
  };

  const isHealthy = health?.status === "healthy";
  const dbConnected = health?.database === "connected";

  return (
    <div className="bg-scene">
      <div className="orb orb-1" />
      <div className="orb orb-2" />
      <div className="orb orb-3" />

      <div className="glass-card">
        <div className="header-block">
          <span className="eyebrow">Dockerized Observability Stack</span>
          <h1 className="gradient-title">MERN Task &amp; Health Portal</h1>
          <p className="subtitle">
            Real-time MongoDB task manager monitored by Prometheus, cAdvisor &amp; Grafana
          </p>
        </div>

        <div className="status-row">
          <span className={`status-pill ${isHealthy ? "pill-green" : "pill-red"}`}>
            <span className="pulse-dot" />
            Backend: {health ? health.status : "checking..."}
          </span>
          <span className={`status-pill ${dbConnected ? "pill-blue" : "pill-red"}`}>
            <span className="pulse-dot" />
            MongoDB: {health?.database || "checking..."}
          </span>
          {health?.container && (
            <span className="status-pill pill-neutral">
              Container: {health.container}
            </span>
          )}
        </div>

        {error && <div className="error-banner">{error}</div>}

        <form onSubmit={addTask} className="task-form">
          <input
            type="text"
            className="task-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Add a DevOps task..."
          />
          <button type="submit" className="btn btn-primary">
            + Add Task
          </button>
        </form>

        <div className="section-heading">
          <span>Tasks Stored in MongoDB</span>
          <span className="count-badge">{tasks.length}</span>
        </div>

        {tasks.length === 0 ? (
          <div className="empty-state">
            No tasks yet — add your first DevOps task above!
          </div>
        ) : (
          <ul className="task-list">
            {tasks.map((task) => (
              <li key={task._id} className="task-item">
                <span>{task.title}</span>
                <button
                  onClick={() => deleteTask(task._id)}
                  className="btn btn-delete"
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="actions-footer">
          <div className="actions-row">
            <button
              onClick={runCompute}
              disabled={computing}
              className="btn btn-compute"
            >
              {computing ? "Running CPU Load..." : "Trigger Backend CPU Load (/compute)"}
            </button>
            <button onClick={loadData} className="btn btn-refresh">
              Refresh Status
            </button>
          </div>
          {computeMsg && <p className="compute-result">{computeMsg}</p>}
        </div>
      </div>
    </div>
  );
}
