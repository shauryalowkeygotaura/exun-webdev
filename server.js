// AUTOMATIC — backend, WEBSOCKET EDITION (the "ws" branch)
// Same server as master, except message UPDATES travel over a WebSocket
// instead of PUT /notes/:id. Edit a message in one tab and every open tab
// sees the change instantly — that push is the whole point of websockets:
// with plain REST the server can never start a conversation, it can only
// answer requests.

require("dotenv").config(); // reads .env into process.env (if the file exists)

const http = require("http");
const express = require("express");
const session = require("express-session");
const mongoose = require("mongoose");
const { WebSocketServer } = require("ws");
const { Message } = require("./models");

const auth = require("./routes/auth");
const messages = require("./routes/messages");
const waitlist = require("./routes/waitlist");

const app = express();
const PORT = process.env.PORT || 3000;

// ---------- middleware ----------
app.use(express.json()); // parses JSON request bodies into req.body

// Sessions: after login we store the user's id server-side and the browser
// keeps a signed cookie pointing at it. Every later request carries the
// cookie, so req.session.userId tells us who is asking.
// Kept in its own variable because the websocket upgrade below reuses it.
const sessionMiddleware = session({
  secret: process.env.SESSION_SECRET || "dev-only-secret-change-me",
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true, // page JS cannot read the cookie -> safer against XSS
    sameSite: "lax", // other sites cannot ride along on our cookie
    maxAge: 1000 * 60 * 60 * 24 * 7 // 7 days
  }
});
app.use(sessionMiddleware);

// the plain html/css/js files are served as-is from this same folder
app.use(express.static(__dirname));

// ---------- API routes ----------
app.use("/api/auth", auth.router); //  /api/auth/register, /login, /me ...
app.use("/api", messages.router); //   /api/message, /api/notes/:id
app.use("/api", waitlist.router); //   /api/waitlist

// quick health check, handy for debugging
app.get("/api/health", (req, res) => {
  res.json({ ok: true, db: mongoose.connection.readyState === 1 ? "up" : "down" });
});

// ---------- error handler ----------
// Express 5 forwards anything an async route throws straight here,
// so one place catches every database / unexpected error.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "something broke on our end, ts is on us. try again." });
});

// ---------- websockets (the assignment 2 bonus) ----------
// Express only handles normal HTTP, so we wrap it in a plain http server —
// that gives us the "upgrade" event a browser sends when it asks to switch
// from HTTP to the websocket protocol.
const server = http.createServer(app);
// maxPayload caps a single frame at 10kb so nobody can flood us with a
// giant message and eat the server's memory
const wss = new WebSocketServer({ noServer: true, maxPayload: 10 * 1024 });

// Only logged-in users may open a socket. The upgrade request is still a
// normal HTTP request with cookies, so we run the same session middleware
// over it and check who it belongs to before accepting the connection.
server.on("upgrade", (req, socket, head) => {
  sessionMiddleware(req, {}, () => {
    if (!req.session || !req.session.userId) {
      socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      ws.userId = req.session.userId.toString(); // remember who this socket is
      wss.emit("connection", ws, req);
    });
  });
});

// One connection per open page. Unlike REST there are no URLs here —
// the client sends little JSON envelopes and "type" says what it wants.
wss.on("connection", (ws) => {
  // without an error listener a single bad frame would crash the whole
  // process — log it and let the socket close instead
  ws.on("error", (err) => console.error("ws error:", err.message));

  ws.on("message", async (raw) => {
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      return ws.send(JSON.stringify({ type: "error", error: "ts wasnt valid json" }));
    }

    // "update-note" replaces PUT /notes/:id — same checks, different transport
    if (data.type === "update-note") {
      try {
        const text = (data.text || "").trim();
        if (text === "" || !mongoose.Types.ObjectId.isValid(data.id)) {
          return ws.send(JSON.stringify({ type: "error", error: "bad id or empty text" }));
        }

        const message = await Message.findById(data.id);
        if (!message) {
          return ws.send(JSON.stringify({ type: "error", error: "no such message" }));
        }
        if (message.user.toString() !== ws.userId) {
          return ws.send(JSON.stringify({ type: "error", error: "ts is not ur message to edit" }));
        }

        message.text = text;
        await message.save();

        // the websocket payoff: push the change to EVERY open page, not just
        // the one that asked — other tabs update live with no refresh.
        const payload = JSON.stringify({ type: "note-updated", message });
        wss.clients.forEach((client) => {
          if (client.readyState === 1) client.send(payload); // 1 = OPEN
        });
      } catch (err) {
        console.error(err);
        ws.send(JSON.stringify({ type: "error", error: "something broke on our end" }));
      }
    }
  });
});

// ---------- database + start ----------
// With MONGODB_URI set (e.g. an Atlas cluster) we use that. Without it we
// spin up mongodb-memory-server: a real local MongoDB that needs zero setup —
// perfect for trying the project out, but data resets when the server stops.
async function connectDB() {
  if (process.env.MONGODB_URI) {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("connected to mongo at " + process.env.MONGODB_URI.split("@").pop());
    return;
  }
  const { MongoMemoryServer } = require("mongodb-memory-server");
  const mem = await MongoMemoryServer.create();
  await mongoose.connect(mem.getUri("automatic"));
  console.log("no MONGODB_URI set -> using in-memory mongo (data resets on restart)");
}

connectDB()
  .then(() => {
    // note: server.listen, not app.listen — the websocket upgrade event
    // only exists on the http server wrapping Express
    server.listen(PORT, () => console.log("AUTOMATIC (ws edition) running on http://localhost:" + PORT));
  })
  .catch((err) => {
    console.error("could not start:", err);
    process.exit(1);
  });
