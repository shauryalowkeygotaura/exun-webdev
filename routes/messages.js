// CRUD for contact-page messages, matching the assignment spec:
// CREATE  POST   /message       — create a message
// READ    GET    /message/:id   — all messages sent by user :id
// UPDATE  PUT    /notes/:id     — edit message :id  (spec names this route /notes)
// DELETE  DELETE /message/:id   — remove message :id

const express = require("express");
const mongoose = require("mongoose");
const { Message } = require("../models");
const { requireLogin } = require("./auth");

const router = express.Router();

// mongo ids are 24 hex chars — anything else makes findById throw,
// so we check first and give a clean 400 instead of a crash.
function badId(id) {
  return !mongoose.Types.ObjectId.isValid(id);
}

// ---------- CREATE ----------
router.post("/message", requireLogin, async (req, res) => {
  const text = (req.body.text || "").trim();
  if (text === "") {
    return res.status(400).json({ error: "u sent an empty message... say something fr" });
  }

  const message = await Message.create({ user: req.session.userId, text });
  res.status(201).json({ message });
});

// ---------- READ ----------
// :id here is a USER id — returns everything that account has sent.
router.get("/message/:id", requireLogin, async (req, res) => {
  if (badId(req.params.id)) return res.status(400).json({ error: "ts id looks dum" });

  const messages = await Message.find({ user: req.params.id }).sort({ createdAt: -1 });
  res.json({ messages });
});

// ---------- UPDATE ----------
// :id here is a MESSAGE id. The ownership check matters: without it any
// logged-in user could rewrite anyone else's messages just by guessing ids.
router.put("/notes/:id", requireLogin, async (req, res) => {
  if (badId(req.params.id)) return res.status(400).json({ error: "ts id looks dum" });

  const text = (req.body.text || "").trim();
  if (text === "") {
    return res.status(400).json({ error: "the new text cant be empty" });
  }

  const message = await Message.findById(req.params.id);
  if (!message) return res.status(404).json({ error: "no such message" });
  if (message.user.toString() !== req.session.userId.toString()) {
    return res.status(403).json({ error: "ts is not ur message to edit" });
  }

  message.text = text;
  await message.save();
  res.json({ message });
});

// ---------- DELETE ----------
router.delete("/message/:id", requireLogin, async (req, res) => {
  if (badId(req.params.id)) return res.status(400).json({ error: "ts id looks dum" });

  const message = await Message.findById(req.params.id);
  if (!message) return res.status(404).json({ error: "no such message" });
  if (message.user.toString() !== req.session.userId.toString()) {
    return res.status(403).json({ error: "ts is not ur message to delete" });
  }

  await message.deleteOne();
  res.json({ ok: true });
});

module.exports = { router };
