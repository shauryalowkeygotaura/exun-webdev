// The waitlist now sits behind auth (assignment requirement) —
// every route here goes through requireLogin first.

const express = require("express");
const { WaitlistEntry } = require("../models");
const { requireLogin } = require("./auth");

const router = express.Router();

// join the list
router.post("/waitlist", requireLogin, async (req, res) => {
  const email = (req.body.email || "").trim();
  const updates = req.body.updates === "No" ? "No" : "Yes";

  // simple shape check: something@something.something with no spaces
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: "ts email looks dum, try a real one" });
  }

  // one spot per account — if they already joined, just say so
  const existing = await WaitlistEntry.findOne({ user: req.session.userId });
  if (existing) {
    return res.status(409).json({ error: "ur already on the list, relax" });
  }

  const entry = await WaitlistEntry.create({ user: req.session.userId, email, updates });
  res.status(201).json({ entry });
});

// am i on the list already? (the page checks this on load)
router.get("/waitlist/me", requireLogin, async (req, res) => {
  const entry = await WaitlistEntry.findOne({ user: req.session.userId });
  res.json({ entry }); // entry is null if they have not joined yet
});

module.exports = { router };
