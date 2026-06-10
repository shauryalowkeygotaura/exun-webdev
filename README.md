# AUTOMATIC — Exun Web Dev Induction

yo. ts is a promo site for **AUTOMATIC**, a wearable that sees, hears, smells and
tastes everything u do until it can liek... run ur whole life for u. sounds dum?
thats the point. its a concept, dw.

frontend: plain **HTML / CSS / JS**, zero frameworks. backend (assignment 2):
**Node + Express + MongoDB** REST API.

## whats inside
| file | what it does |
|------|--------------|
| `index.html` `contact.html` `waitlist.html` | the startup site (task 2) — contact + waitlist now talk to the API |
| `account.html` | register / login / edit profile / delete account (assignment 2 auth) |
| `tech.html` | live hacker news feed w/ category + keyword filters (task 3) |
| `mockup1.html` `mockup2.html` | the 2 mockup recreations, self-contained (task 1) |
| `styles.css` + `script.js` | all the shared styling n logic |
| `server.js` `models.js` `routes/` | the Express + mongoose backend |

## run it
```
npm install
npm start
```
then open **http://localhost:3000**. thats it fr — with no config it spins up an
in-memory MongoDB (real mongo, zero setup, data resets on restart). want
persistent data? copy `.env.example` to `.env` and drop in a MongoDB Atlas
`MONGODB_URI`.

## the API
everything lives under `/api` and speaks JSON. login state is a session cookie.

### messages (contact page)
| route | what |
|-------|------|
| `POST /api/message` | **C**reate a message |
| `GET /api/message/:id` | **R**ead all messages sent by user `:id` |
| `PUT /api/notes/:id` | **U**pdate message `:id` (route name straight from the assignment) |
| `DELETE /api/message/:id` | **D**elete message `:id` |

### auth (account page) — required for messages + waitlist
| route | what |
|-------|------|
| `POST /api/auth/register` | **C**reate an account (username, email, password + optional bio/gender) |
| `POST /api/auth/login` / `POST /api/auth/logout` | session in / session out |
| `GET /api/auth/me` | **R**ead ur profile |
| `PUT /api/auth/me` | **U**pdate username / bio / gender |
| `DELETE /api/auth/me` | **D**elete the account + everything it owns |

### waitlist (members only now)
| route | what |
|-------|------|
| `POST /api/waitlist` | join the list (one spot per account) |
| `GET /api/waitlist/me` | check if ur already on it |

passwords are bcrypt-hashed, sessions are httpOnly cookies, and update/delete
check ownership so u can only touch ur own stuff.

## bonus: websockets
the `ws` branch does message updates over a WebSocket instead of `PUT /notes/:id`
— edit a message in one tab and watch it change live in another. `git checkout ws`
n run it the same way.

apis used: [hacker news (algolia)](https://hn.algolia.com/api) — free, no key needed.
