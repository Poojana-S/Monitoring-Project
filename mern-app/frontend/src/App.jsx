import React, { useEffect, useState } from "react";

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [health, setHealth] = useState(null);
  const [computeMsg, setComputeMsg] = useState("");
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
    setComputeMsg("Running CPU work on backend...");
    try {
      const res = await fetch("/compute");
      const data = await res.json();
      setComputeMsg(`Computed on container ${data.container} (result: ${data.total})`);
    } catch {
      setComputeMsg("Compute request failed.");
    }
  };

  const isHealthy = health?.status === "healthy";

  return (
    <div style={{ maxWidth: 680, margin: "40px auto", padding: 20 }}>
      <div style={{ background: "#1e293b", padding: 24, borderRadius: 12, boxShadow: "0 4px 16px rgba(0,0,0,0.35)" }}>
        <h1 style={{ marginTop: 0, color: "#38bdf8" }}>MERN Task &amp; Health Portal</h1>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 20 }}>
          <span style={{ background: isHealthy ? "#16a34a" : "#dc2626", padding: "5px 12px", borderRadius: 6, fontSize: 13 }}>
            Backend: {health ? health.status : "checking..."}
          </span>
          <span style={{ background: health?.database === "connected" ? "#0284c7" : "#dc2626", padding: "5px 12px", borderRadius: 6, fontSize: 13 }}>
            MongoDB: {health?.database || "checking..."}
          </span>
          {health?.container && (
            <span style={{ background: "#334155", padding: "5px 12px", borderRadius: 6, fontSize: 13 }}>
              Container: {health.container}
            </span>
          )}
        </div>

        {error && (
          <div style={{ background: "#7f1d1d", padding: 10, borderRadius: 6, marginBottom: 16, fontSize: 14 }}>
            {error}
          </div>
        )}

        <form onSubmit={addTask} style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Add a DevOps task..."
            style={{ flex: 1, padding: 10, borderRadius: 6, border: "none", fontSize: 15 }}
          />
          <button
            type="submit"
            style={{ padding: "10px 18px", background: "#22c55e", color: "#0f172a", fontWeight: "bold", border: "none", borderRadius: 6, cursor: "pointer" }}
          >
            Add Task
          </button>
        </form>

        <h3 style={{ marginBottom: 10 }}>Tasks Stored in MongoDB ({tasks.length})</h3>
        <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {tasks.map((task) => (
            <li
              key={task._id}
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#0f172a", padding: "10px 14px", borderRadius: 8, marginBottom: 8 }}
            >
              <span>{task.title}</span>
              <button
                onClick={() => deleteTask(task._id)}
                style={{ background: "#ef4444", color: "#fff", border: "none", borderRadius: 5, padding: "5px 10px", cursor: "pointer" }}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>

        <div style={{ marginTop: 22, paddingTop: 16, borderTop: "1px solid #334155" }}>
          <button
            onClick={runCompute}
            style={{ padding: "8px 14px", background: "#38bdf8", color: "#0f172a", fontWeight: "bold", border: "none", borderRadius: 6, cursor: "pointer" }}
          >
            Trigger Backend CPU Load (/compute)
          </button>
          <button
            onClick={loadData}
            style={{ marginLeft: 10, padding: "8px 14px", background: "#475569", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer" }}
          >
            Refresh Status
          </button>
          {computeMsg && <p style={{ fontSize: 13, color: "#94a3b8", marginTop: 10 }}>{computeMsg}</p>}
        </div>
      </div>
    </div>
  );
}
