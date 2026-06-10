// All three database "shapes" (schemas) live in this one file.
// A schema tells MongoDB what fields a document is allowed to have.

const mongoose = require("mongoose");

// ---------- USER ----------
// One document per account. The password is never stored as plain text —
// routes/auth.js hashes it with bcrypt before it ever reaches the database.
const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    passwordHash: { type: String, required: true },

    // extra profile fields the assignment suggested
    bio: { type: String, default: "" },
    gender: { type: String, default: "" }
  },
  { timestamps: true } // adds createdAt + updatedAt automatically
);

// ---------- MESSAGE ----------
// A message from the contact page. "user" points at the account that sent it
// (an ObjectId is mongo's built-in unique id type), so we can look up
// everything one person sent with a single find().
const messageSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true, trim: true }
  },
  { timestamps: true }
);

// ---------- WAITLIST ENTRY ----------
// unique:true on "user" means one account = one spot on the list,
// the database itself refuses duplicates.
const waitlistSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    updates: { type: String, enum: ["Yes", "No"], default: "Yes" }
  },
  { timestamps: true }
);

module.exports = {
  User: mongoose.model("User", userSchema),
  Message: mongoose.model("Message", messageSchema),
  WaitlistEntry: mongoose.model("WaitlistEntry", waitlistSchema)
};
