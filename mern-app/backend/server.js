const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const os = require("os");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://mongo:27017/devops_tasks";

let totalRequests = 0;
app.use((req, res, next) => {
  if (req.path !== "/metrics") totalRequests++;
  next();
});

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});
const Task = mongoose.model("Task", taskSchema);

const connectDB = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("Connected to MongoDB");
  } catch (err) {
    console.error("MongoDB connection failed, retrying in 3s...", err.message);
    setTimeout(connectDB, 3000);
  }
};
connectDB();

app.get("/health", (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({
    status: dbReady ? "healthy" : "degraded",
    database: dbReady ? "connected" : "disconnected",
    container: os.hostname()
  });
});

app.get("/metrics", (req, res) => {
  const dbReady = mongoose.connection.readyState === 1 ? 1 : 0;
  res.set("Content-Type", "text/plain; version=0.0.4");
  res.send(
    `# HELP mern_http_requests_total Total HTTP requests to MERN backend\n` +
    `# TYPE mern_http_requests_total counter\n` +
    `mern_http_requests_total ${totalRequests}\n` +
    `# HELP mern_mongodb_connected MongoDB connection status (1=connected, 0=disconnected)\n` +
    `# TYPE mern_mongodb_connected gauge\n` +
    `mern_mongodb_connected ${dbReady}\n`
  );
});

app.get("/tasks", async (req, res) => {
  try {
    const tasks = await Task.find().sort({ createdAt: -1 });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/tasks", async (req, res) => {
  try {
    const title = (req.body.title || "").trim();
    if (!title) return res.status(400).json({ error: "Task title is required" });
    const task = await Task.create({ title });
    res.status(201).json(task);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/tasks/:id", async (req, res) => {
  try {
    await Task.findByIdAndDelete(req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/compute", (req, res) => {
  let total = 0;
  for (let i = 0; i < 15000000; i++) {
    total += (i % 7);
  }
  res.json({ status: "computed", total, container: os.hostname() });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Backend listening on port ${PORT}`);
});
