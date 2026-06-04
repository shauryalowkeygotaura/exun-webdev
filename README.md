# AUTOMATIC — Exun Web Dev Induction (Assignment 1)

> Covers the startup promo site (3 pages) and the live-API page. The 2 mockup
> recreations are added as `mockup1.html` / `mockup2.html` once finalised.

A promotional website for **AUTOMATIC**, a concept wearable that sees, hears, smells, and
tastes everything you do, and over time learns to run your life for you.

Built with plain **HTML, CSS, and JavaScript** — no frameworks, no templates.

## Pages
| Page | File | What it does |
|------|------|--------------|
| Home | `index.html` | Brand hero, tagline, pitch, and three feature cards |
| Contact | `contact.html` | Contact form (Name, Email, Message) with validation — no empty fields, valid email required |
| Waitlist | `waitlist.html` | Email + a Yes/No radio choice; shows your inputs in an `alert()` on submit |
| Tech | `tech.html` | Pulls live tech/science news from a public API and displays it, with a keyword filter |

## How to run
Open `index.html` in any web browser (double-click it). Use the nav bar to move between pages.

## Tech / API used
The Tech page fetches live articles from the free [Spaceflight News API](https://api.spaceflightnewsapi.net/)
(no API key required) and renders them as cards. The search box filters articles by keyword.

## Notes
- Filler/placeholder content is used where needed, as allowed by the prompt.
- All code is written from scratch for this induction. No templates were used.

## Files
```
index.html      Home page
contact.html    Contact form
waitlist.html   Waitlist form
tech.html       Live tech news (API)
styles.css      All styling (shared across pages)
script.js       Form validation, alert, and the API fetch
```
