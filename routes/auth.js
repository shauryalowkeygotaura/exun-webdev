// Full CRUD for user accounts.
// Create  = POST   /auth/register
// Read    = GET    /auth/me
// Update  = PUT    /auth/me
// Delete  = DELETE /auth/me
// (plus login/logout, which manage the session cookie)

const express = require("express");
const bcrypt = require("bcryptjs");
const { User, Message, WaitlistEntry } = require("../models");

const router = express.Router();

// tiny middleware: lets a route say "u must be logged in for this one"
function requireLogin(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ error: "u gotta log in first" });
  }
  next();
}

// what we send back about a user (never the password hash)
function publicUser(u) {
  return { id: u._id, username: u.username, email: u.email, bio: u.bio, gender: u.gender };
}

// ---------- CREATE: register a new account ----------
router.post("/register", async (req, res) => {
  const { username, password, bio, gender } = req.body;
  // emails are case-insensitive, so normalise once up front and use the
  // lowercased version everywhere (validation, dup check, storage)
  const email = (req.body.email || "").trim().toLowerCase();

  if (!username || !email || !password) {
    return res.status(400).json({ error: "need a username, email and password. liek all three." });
  }
  // simple shape check: something@something.something with no spaces
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: "ts email looks dum, try a real one" });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: "password too short, 6 chars minimum fr" });
  }

  // refuse duplicates before mongo does, so the error message is nicer
  const taken = await User.findOne({ $or: [{ email }, { username }] });
  if (taken) {
    return res.status(409).json({ error: "ts username or email is already taken" });
  }

  // bcrypt.hash salts + hashes the password. 10 "rounds" is the usual default.
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ username, email, passwordHash, bio: bio || "", gender: gender || "" });

  // log them in right away by remembering the id in the session
  req.session.userId = user._id;
  res.status(201).json({ user: publicUser(user) });
});

// ---------- login ----------
router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "need an email and a password" });
  }

  const user = await User.findOne({ email: email.toLowerCase() });
  // same error for "no such user" and "wrong password" on purpose —
  // that way nobody can use the login form to check which emails exist.
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ error: "wrong email or password, ts aint it" });
  }

  req.session.userId = user._id;
  res.json({ user: publicUser(user) });
});

// ---------- logout ----------
router.post("/logout", (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

// ---------- READ: who am i? ----------
// The gated pages (contact / waitlist) call this on load to check the session.
router.get("/me", requireLogin, async (req, res) => {
  const user = await User.findById(req.session.userId);
  if (!user) return res.status(404).json({ error: "account not found" });
  res.json({ user: publicUser(user) });
});

// ---------- UPDATE: edit my profile ----------
router.put("/me", requireLogin, async (req, res) => {
  const user = await User.findById(req.session.userId);
  if (!user) return res.status(404).json({ error: "account not found" });

  // only these fields are editable — email/password changes would need
  // re-verification, so they are out of scope here.
  if (typeof req.body.username === "string" && req.body.username.trim() !== "") {
    const clash = await User.findOne({ username: req.body.username.trim(), _id: { $ne: user._id } });
    if (clash) return res.status(409).json({ error: "ts username is taken" });
    user.username = req.body.username.trim();
  }
  if (typeof req.body.bio === "string") user.bio = req.body.bio;
  if (typeof req.body.gender === "string") user.gender = req.body.gender;

  await user.save();
  res.json({ user: publicUser(user) });
});

// ---------- DELETE: remove my account ----------
// Also cleans up everything the account owns, so no orphan data is left behind.
router.delete("/me", requireLogin, async (req, res) => {
  const id = req.session.userId;
  await Message.deleteMany({ user: id });
  await WaitlistEntry.deleteMany({ user: id });
  await User.findByIdAndDelete(id);
  req.session.destroy(() => res.json({ ok: true }));
});

module.exports = { router, requireLogin };
