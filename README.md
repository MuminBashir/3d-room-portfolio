# 3D Room Portfolio — Mumin Bashir

An interactive portfolio for **Mumin Bashir, Cloud and Platform Engineer**. The whole site is a single 3D room you explore
in the browser — every object in it is part of the story.

Built with **Next.js 16**, **React Three Fiber / Three.js**, **drei**, **Tailwind CSS v4**, **Framer Motion** and **Zustand**.

## The room

Click an object to walk up to it (or use the bar at the bottom, or keys `1`–`7`). `Esc` steps back.

| Object | What you can do |
| --- | --- |
| **Workstation PC** | Type on the 3D monitor with your own keyboard or by clicking the keys on the desk keyboard. A small terminal with a fixed set of safe commands (`help`, `about`, `experience`, `projects`, `skills`, …). |
| **Project folders** (coffee table) | Open a folder to read the project, the skills used, photos and links. An index card on the table jumps between projects. |
| **Career board** | Pick a note up to read a role; drag notes around the board by their pins — the string follows. |
| **Server rack** (skills) | The door swings open; slide out a drawer per skill group and pick a module. A display on an arm shows where that skill was used. |
| **Certificate shelves** (education) | Lift the degree or any course certificate off the shelf to read it. |
| **Framed portrait** (about) | Take it off the wall and flip it over for a short card on the back. |
| **Desk phone & business card** (contact) | Pick up the card — email, phone, LinkedIn and GitHub are clickable. |

Also in the room:

- **Wall clock** showing India Standard Time. Drag the hour or minute hand to change the time of day — the sky outside
  (stars, moon, sunrise, sun, sunset), the room lighting and the site's light/dark theme follow it.
- **Lamps** — flip the switch on the desk lamp, or pull the floor lamp's cord.
- A bed, a plant, and a cat asleep in its bed.

Navbar: Room · Contact · light/dark · music · `⌘K` command palette. A separate **`/contact`** page has contact details
and a message form (it opens the visitor's email app — there is no backend).

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
```

Production build:

```bash
npm run build
npm start
```

## Editing content

All text lives in [`lib/content.ts`](lib/content.ts) — profile and links, experience, projects (including their
`images` and `links`), skills and education.

- Portrait photo: `public/portrait.jpg`
- Resume: add `public/resume/mumin-bashir-resume.pdf` (the resume action shows a notice until it exists)
- Hide the phone number: set `profile.showPhone = false`

Project photos and links are placeholders for now (Lorem Picsum images, `example.com` links).

## Project structure

```
app/                     pages: / (the room) and /contact
components/
  room/                  3D room: canvas, camera rig, sky & lighting, and every interactive object
  terminal/              terminal command registry and history
  navigation/            top bar, command palette, keyboard shortcuts
  scenes/                shared 3D helpers and the contact-page beacon
lib/                     content, state stores, audio, time-of-day/theme
public/                  portrait, sounds and music
```

## Credits

Sound effects and background music are free CC0 assets from OpenGameArt (Kenney, Unicae Games, and others) — full
list in [`public/sounds/CREDITS.txt`](public/sounds/CREDITS.txt).
