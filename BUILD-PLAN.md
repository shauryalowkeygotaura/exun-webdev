# Exun Web Dev — Induction Task 1 (build plan)

**Deadline:** 11:59pm, 5 June 2026
**Submit:** GitHub repo link in Google Classroom (Vercel deploy recommended)
**Judged on:** HTML/CSS + Design & Creativity
**Rule that matters:** No templates, no stolen code. Googling + LLM debugging is allowed. Write it yourself.

> You write the code. I teach each step and review what you write. This file is the map, not the submission.

---

## The three tasks

### Task 1 — Recreate 2 mockups (HTML + CSS)
The actual mockup images were links in the original doc that I couldn't read.
👉 **You need to send me the 2 mockups** (screenshots or the links) before we build this.

### Task 2 — 3-page startup promo site  ← we start HERE (fully specified)
You're the founder of a tech startup. Invent the details (name, tagline, mission).

Pages:
1. **Home** — logo/name, tagline, short pitch, nav to other pages
2. **Contact** — form: Name, Email (must be a valid email), Message. No field can be empty.
3. **Waitlist** — form: Email field + a radio choice ("receive updates?" — one option always selected). On submit, show the user's inputs with `alert()`.

Must-haves: smooth navigation between pages, some transitions/polish.
Bonus points: a tiny backend or a database (optional, skip unless time).

### Task 3 — 4th page: fetch from an API
A 4th page that makes a GET request to an API the doc specified, and displays the data.
👉 **The API URL was a link I couldn't read — send it to me.**
Bonus points: add filters.

---

## File structure (what your repo will look like)
```
exun-webdev/
├── index.html        (Home)
├── contact.html      (Contact form)
├── waitlist.html     (Waitlist form)
├── tech.html         (Task 3 API page)
├── styles.css        (shared styles for all pages)
└── script.js         (form validation, alert, API fetch)
```

## Order we'll build (each is a checkpoint — you write, I review)
- [ ] 1. Make the folder + `index.html` skeleton, see it open in a browser
- [ ] 2. Home page content + nav links
- [ ] 3. `styles.css` — make Home look good
- [ ] 4. `contact.html` — the form fields
- [ ] 5. Contact validation (no empty fields, real email)
- [ ] 6. `waitlist.html` — email + radio
- [ ] 7. Waitlist `alert()` on submit
- [ ] 8. Polish + transitions across pages
- [ ] 9. (need mockups) Task 1
- [ ] 10. (need API link) Task 3
- [ ] 11. Push to GitHub + deploy on Vercel + submit

#exun #webdev
