const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const multer = require("multer");
const fs = require("fs");
const mysql = require("mysql2/promise");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] },
});

const PORT = process.env.PORT || 4000;

// =============================================
// IN-MEMORY FALLBACK (khi không có MySQL)
// =============================================
const memoryRooms = {
  general: { name: "general", created_at: new Date(), member_count: 0 },
};
const memoryMessages = {
  general: [
    { id: "1", sender: "NexusBot", content: "Welcome to Nexus Protocol. General channel initialized.", type: "text", created_at: new Date() },
    { id: "2", sender: "NexusBot", content: "Type @NexusBot [question] to invoke the AI assistant.", type: "text", created_at: new Date() },
    { id: "3", sender: "NexusBot", content: "Use /whisper [username] [message] for private communication.", type: "text", created_at: new Date() },
  ]
};

const users = {};        // socketId -> { username, room }
const userSockets = {};  // username -> socketId

function getMemoryRooms() {
  return Object.values(memoryRooms).map(r => ({
    ...r,
    member_count: Object.values(users).filter(u => u.room === r.name).length
  }));
}

function getMemoryMessages(room_name) {
  return (memoryMessages[room_name] || []).slice(-50).map(m => ({
    id: String(m.id),
    sender: m.sender,
    content: m.content,
    type: m.type,
    fileUrl: m.fileUrl || null,
    time: new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    isBot: m.sender === "NexusBot",
    reactions: {},
  }));
}

function saveMemoryMessage({ room_name, sender, content, type = "text", file_url = null, is_private = 0 }) {
  if (!memoryMessages[room_name]) memoryMessages[room_name] = [];
  const msg = { id: Date.now() + Math.random(), room_name, sender, content, type, fileUrl: file_url, is_private, created_at: new Date() };
  memoryMessages[room_name].push(msg);
  if (memoryMessages[room_name].length > 200) memoryMessages[room_name].shift();
  return msg;
}

// =============================================
// DATABASE CONNECTION
// =============================================
let db = null;
let dbConnected = false;

async function connectDB() {
  try {
    const pool = mysql.createPool({
      host: process.env.DB_HOST || "localhost",
      port: parseInt(process.env.DB_PORT || "3307"),
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASSWORD || "nexuspassword",
      database: process.env.DB_NAME || "nexus_chat",
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      charset: "utf8mb4",
      connectTimeout: 5000,
    });
    await pool.query("SELECT 1");
    db = pool;
    dbConnected = true;
    console.log("[DB] ✅ MySQL connected — dữ liệu lưu vĩnh viễn");
  } catch (err) {
    dbConnected = false;
    db = null;
    console.log("[DB] ⚠️  MySQL chưa sẵn sàng — chạy In-Memory mode");
    console.log("[DB] 💡 Chạy: docker-compose up -d  để bật MySQL");
    setTimeout(connectDB, 30000);
  }
}

// =============================================
// FILE UPLOAD
// =============================================
const uploadDir = path.join(__dirname, "public", "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + "-" + file.originalname);
  },
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// =============================================
// MIDDLEWARE
// =============================================
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "public", "uploads")));
app.use(express.static(path.join(__dirname, "client", "dist")));

// =============================================
// REST API
// =============================================

// Upload file
app.post("/upload", upload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  res.json({ url: `/uploads/${req.file.filename}`, filename: req.file.originalname, mimetype: req.file.mimetype });
});
app.use((err, req, res, next) => {
  if (err.code === "LIMIT_FILE_SIZE") return res.status(400).json({ error: "File quá lớn. Tối đa 10MB." });
  next(err);
});

// GET /rooms
app.get("/rooms", async (req, res) => {
  try {
    if (!dbConnected) return res.json(getMemoryRooms());
    const [rows] = await db.query(`
      SELECT r.name, COUNT(u.id) AS member_count, r.created_at
      FROM rooms r
      LEFT JOIN users u ON u.room_name = r.name
      GROUP BY r.name, r.created_at
      ORDER BY member_count DESC, r.created_at DESC
      LIMIT 20
    `);
    res.json(rows);
  } catch (err) {
    console.error("[API] GET /rooms error:", err.message);
    res.json(getMemoryRooms());
  }
});

// POST /rooms — TẠO PHÒNG MỚI
app.post("/rooms", async (req, res) => {
  const rawName = (req.body.name || "").toString().trim();

  if (!rawName) return res.status(400).json({ error: "Tên phòng không được để trống" });

  // Chuẩn hoá tên: lowercase, thay space bằng dấu -
  const roomName = rawName.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9\-_]/g, "");

  if (roomName.length < 2)  return res.status(400).json({ error: "Tên phòng phải có ít nhất 2 ký tự" });
  if (roomName.length > 50) return res.status(400).json({ error: "Tên phòng tối đa 50 ký tự" });

  try {
    if (!dbConnected) {
      // --- MEMORY MODE ---
      if (memoryRooms[roomName]) return res.status(409).json({ error: `Phòng "${roomName}" đã tồn tại` });
      memoryRooms[roomName] = { name: roomName, created_at: new Date(), member_count: 0 };
      memoryMessages[roomName] = [];
      console.log(`[ROOM] ✅ Tạo phòng (memory): ${roomName}`);
      // Thông báo realtime đến tất cả client
      io.emit("room_created", { name: roomName, member_count: 0, created_at: new Date() });
      return res.status(201).json({ name: roomName, created_at: new Date(), member_count: 0 });
    }

    // --- MYSQL MODE ---
    const [existing] = await db.query("SELECT name FROM rooms WHERE name = ?", [roomName]);
    if (existing.length > 0) return res.status(409).json({ error: `Phòng "${roomName}" đã tồn tại` });

    await db.query("INSERT INTO rooms (name) VALUES (?)", [roomName]);
    console.log(`[ROOM] ✅ Tạo phòng (MySQL): ${roomName}`);
    io.emit("room_created", { name: roomName, member_count: 0, created_at: new Date() });
    res.status(201).json({ name: roomName, created_at: new Date(), member_count: 0 });

  } catch (err) {
    console.error("[API] POST /rooms error:", err.message);
    if (err.code === "ER_DUP_ENTRY") return res.status(409).json({ error: `Phòng "${roomName}" đã tồn tại` });
    res.status(500).json({ error: "Không thể tạo phòng. Vui lòng thử lại." });
  }
});

// GET /db-status — Kiểm tra trạng thái DB
app.get("/db-status", (req, res) => {
  res.json({ connected: dbConnected, mode: dbConnected ? "MySQL" : "In-Memory" });
});

// =============================================
// DB HELPER FUNCTIONS
// =============================================
async function saveMessage({ room_name, sender, content, type = "text", file_url = null, is_private = 0 }) {
  if (!dbConnected) {
    saveMemoryMessage({ room_name, sender, content, type, file_url, is_private });
    return;
  }
  try {
    await db.query(
      "INSERT INTO messages (room_name, sender, content, type, file_url, is_private) VALUES (?, ?, ?, ?, ?, ?)",
      [room_name, sender, content, type, file_url, is_private]
    );
  } catch (err) {
    console.error("[DB] saveMessage error:", err.message);
    saveMemoryMessage({ room_name, sender, content, type, file_url, is_private });
  }
}

async function getMessageHistory(room_name) {
  if (!dbConnected) return getMemoryMessages(room_name);
  try {
    const [rows] = await db.query(
      `SELECT * FROM messages WHERE room_name = ? AND is_private = 0 ORDER BY created_at DESC LIMIT 50`,
      [room_name]
    );
    return rows.reverse().map(row => ({
      id: String(row.id),
      sender: row.sender,
      content: row.content,
      type: row.type,
      fileUrl: row.file_url,
      time: new Date(row.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      isBot: row.sender === "NexusBot",
      reactions: {},
    }));
  } catch (err) {
    console.error("[DB] getMessageHistory error:", err.message);
    return getMemoryMessages(room_name);
  }
}

async function ensureRoomExists(room_name) {
  if (!dbConnected) {
    if (!memoryRooms[room_name]) {
      memoryRooms[room_name] = { name: room_name, created_at: new Date(), member_count: 0 };
      memoryMessages[room_name] = [];
    }
    return;
  }
  try {
    await db.query("INSERT IGNORE INTO rooms (name) VALUES (?)", [room_name]);
  } catch (err) {
    console.error("[DB] ensureRoomExists error:", err.message);
  }
}

async function addUserToDB(username, room_name, socket_id) {
  if (!dbConnected) return;
  try {
    await db.query(
      "INSERT INTO users (username, room_name, socket_id) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE socket_id=VALUES(socket_id)",
      [username, room_name, socket_id]
    );
  } catch (err) {
    console.error("[DB] addUserToDB error:", err.message);
  }
}

async function removeUserFromDB(socket_id) {
  if (!dbConnected) return;
  try {
    await db.query("DELETE FROM users WHERE socket_id = ?", [socket_id]);
  } catch (err) {
    console.error("[DB] removeUserFromDB error:", err.message);
  }
}

async function isUsernameTaken(username, room_name) {
  // Kiểm tra trong memory trước
  const takenInMemory = Object.values(users).some(u => u.username === username && u.room === room_name);
  if (takenInMemory) return true;
  if (!dbConnected) return false;
  try {
    const [rows] = await db.query("SELECT id FROM users WHERE username = ? AND room_name = ?", [username, room_name]);
    return rows.length > 0;
  } catch (err) {
    return false;
  }
}

async function getActiveUsers(room_name) {
  // Luôn lấy từ memory (chính xác hơn vì theo socket)
  return Object.values(users).filter(u => u.room === room_name).map(u => u.username);
}

// =============================================
// SOCKET.IO EVENTS
// =============================================
io.on("connection", (socket) => {
  console.log(`[CONNECT] ${socket.id}`);

  socket.on("join_room", async ({ username, room }, callback) => {
    try {
      const taken = await isUsernameTaken(username, room);
      if (taken) {
        const message = `Username "${username}" đã được dùng trong phòng "${room}". Hãy chọn tên khác.`;
        socket.emit("username_taken", { message });
        if (typeof callback === "function") callback({ ok: false, error: message });
        return;
      }

      await ensureRoomExists(room);
      await addUserToDB(username, room, socket.id);

      socket.join(room);
      users[socket.id] = { username, room };
      userSockets[username] = socket.id;

      console.log(`[JOIN] ${username} → ${room}`);

      const history = await getMessageHistory(room);
      socket.emit("message_history", history);

      socket.emit("system_message", { message: `Welcome to ${room}, Agent ${username}.`, type: "welcome" });
      socket.to(room).emit("system_message", { message: `Agent ${username} has entered the session.`, type: "join" });

      const activeUsers = await getActiveUsers(room);
      io.to(room).emit("room_info", { room, count: activeUsers.length, activeUsers });

      if (typeof callback === "function") callback({ ok: true, room });
    } catch (err) {
      console.error("[JOIN] Error:", err.message);
      if (typeof callback === "function") callback({ ok: false, error: "Could not join room." });
    }
  });

  socket.on("send_message", async (data) => {
    const messageData = {
      id: data.id,
      room: data.room,
      sender: data.sender,
      content: data.content,
      type: data.type || "text",
      fileUrl: data.fileUrl || null,
      time: data.time,
    };

    io.to(data.room).emit("receive_message", messageData);

    await saveMessage({
      room_name: data.room,
      sender: data.sender,
      content: data.content,
      type: data.type || "text",
      file_url: data.fileUrl || null,
    });

    // AI Bot
    if (data.content && data.content.startsWith("@NexusBot")) {
      const question = data.content.replace("@NexusBot", "").trim();
      setTimeout(async () => {
        let botResponse = `I am NexusBot. I have processed your input: "${question}". All systems nominal.`;
        if (question.toLowerCase().includes("ping")) botResponse = "PONG. Server uptime operating within parameters.";
        if (question.toLowerCase().includes("help")) botResponse = "Available commands: /clear, /ping, /whisper [user] [msg]. Mention @NexusBot for AI assistance.";
        if (question.toLowerCase().includes("time")) botResponse = `Current server time: ${new Date().toLocaleString()}`;
        if (question.toLowerCase().includes("users")) {
          const activeUsers = await getActiveUsers(data.room);
          botResponse = `Active users in this room: ${activeUsers.join(", ")}`;
        }
        if (question.toLowerCase().includes("rooms")) {
          const roomList = Object.keys(memoryRooms).join(", ");
          botResponse = `Available rooms: ${roomList}`;
        }

        const botMsg = {
          id: Math.random().toString(36).substr(2, 9),
          room: data.room,
          sender: "NexusBot",
          content: botResponse,
          type: "text",
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
          isBot: true,
        };
        io.to(data.room).emit("receive_message", botMsg);
        await saveMessage({ room_name: data.room, sender: "NexusBot", content: botResponse, type: "text" });
      }, 1200);
    }
  });

  socket.on("private_message", async (data) => {
    const targetSocketId = userSockets[data.target];
    if (targetSocketId) {
      io.to(targetSocketId).emit("private_message_receive", data);
      socket.emit("private_message_receive", data);
      await saveMessage({
        room_name: users[socket.id]?.room || "unknown",
        sender: data.sender,
        content: `[WHISPER to ${data.target}] ${data.content}`,
        type: "text",
        is_private: 1,
      });
    } else {
      socket.emit("system_message", { message: `ERROR: Target user [${data.target}] not found or offline.`, type: "error" });
    }
  });

  socket.on("typing", ({ room, isTyping }) => {
    const user = users[socket.id];
    if (user) socket.to(room).emit("user_typing", { username: user.username, isTyping });
  });

  socket.on("reaction", (data) => {
    socket.to(data.room).emit("message_reaction", data);
  });

  socket.on("disconnect", async () => {
    console.log(`[DISCONNECT] ${socket.id}`);
    const user = users[socket.id];
    if (user) {
      const { username, room } = user;
      delete userSockets[username];
      delete users[socket.id];
      await removeUserFromDB(socket.id);
      socket.to(room).emit("system_message", { message: `Agent ${username} disconnected.`, type: "leave" });
      const activeUsers = await getActiveUsers(room);
      io.to(room).emit("room_info", { room, count: activeUsers.length, activeUsers });
    }
  });
});

// SPA fallback
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "client", "dist", "index.html"), (err) => {
    if (err) res.status(404).send("Page not found.");
  });
});

// =============================================
// START
// =============================================
async function start() {
  await connectDB();
  server.listen(PORT, () => {
    console.log(`[SERVER] 🚀 Nexus Core running at http://localhost:${PORT}`);
    console.log(`[SERVER] 📊 DB Mode: ${dbConnected ? "MySQL ✅" : "In-Memory 💾"}`);
  });
}

start();