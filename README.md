# AUTOMATIC — exun webdev induction

yo. ts is a promo site for AUTOMATIC, a wearable that sees hears smells and
tastes everything u do until it can liek run ur whole life for u. sounds dum?
thats the point, its a concept dw.

frontend is plain html/css/js, no frameworks. backend (assignment 2) is
node + express + mongodb.

## Quick start

```bash
git clone https://github.com/shauryalowkeygotaura/exun-webdev && cd exun-webdev && npm install && npm start
```

## run it

```
npm install
npm start
```

then open http://localhost:3000 and thats it fr. no config needed — it spins up
an in-memory mongo by itself (real mongo, data just resets on restart). if u
want persistent data copy `.env.example` to `.env` and drop a MongoDB Atlas
`MONGODB_URI` in there.

## whats what

- `index.html` / `contact.html` / `waitlist.html` — the actual site (task 2). contact + waitlist talk to the api now
- `account.html` — register / login / edit profile / delete account (assignment 2 auth)
- `tech.html` — live hacker news feed with category + keyword filters (task 3)
- `mockup1.html` / `mockup2.html` — the 2 mockup recreations, self contained (task 1)
- `styles.css` + `script.js` — shared styling n logic
- `server.js`, `models.js`, `routes/` — the backend

## the api

everything lives under `/api` and speaks json. login state is a session cookie.

messages (contact page):

- `POST /api/message` — send one
- `GET /api/message/:id` — all messages sent by user `:id`
- `PUT /api/notes/:id` — edit one (yes /notes — route name is straight from the assignment)
- `DELETE /api/message/:id` — delete one

auth (u need an account for messages + waitlist):

- `POST /api/auth/register` — username, email, password + optional bio/gender
- `POST /api/auth/login` / `POST /api/auth/logout` — session in, session out
- `GET /api/auth/me` — ur profile, `PUT` it to update, `DELETE` it to nuke the account + everything it owns

waitlist (members only):

- `POST /api/waitlist` — join (one spot per account)
- `GET /api/waitlist/me` — check if ur already on it

passwords are bcrypt hashed, sessions are httpOnly cookies, and update/delete
check ownership so u can only touch ur own stuff.

## bonus: websockets

the `ws` branch does message updates over a websocket instead of `PUT /notes/:id` —
edit a message in one tab and watch it change live in another. `git checkout ws`
n run it the same way.

api used for tech.html: hacker news / algolia (https://hn.algolia.com/api), free, no key needed.
