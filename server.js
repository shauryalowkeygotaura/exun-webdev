// AUTOMATIC — backend (exun webdev assignment 2)
// One Express server that does two jobs:
//   1. serves the static site (the same html/css/js as before)
//   2. exposes a REST API under /api for messages, auth and the waitlist
// Data lives in MongoDB via mongoose.

require("dotenv").config(); // reads .env into process.env (if the file exists)

const path = require("path");
const express = require("express");
const session = require("express-session");
const mongoose = require("mongoose");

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
app.use(
  session({
    secret: process.env.SESSION_SECRET || "dev-only-secret-change-me",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true, // page JS cannot read the cookie -> safer against XSS
      sameSite: "lax", // other sites cannot ride along on our cookie
      maxAge: 1000 * 60 * 60 * 24 * 7 // 7 days
    }
  })
);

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
    app.listen(PORT, () => console.log("AUTOMATIC running on http://localhost:" + PORT));
  })
  .catch((err) => {
    console.error("could not start:", err);
    process.exit(1);
  });
