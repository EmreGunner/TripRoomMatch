# TripRoomMatch

A small mobile web app for group trips. Travelers enter a group password, choose their roommates and, if needed, add their passport. The organizer sees everything in a dashboard and saves the rooming list as a PDF.

- `public/index.html`: the travelers' app (French and English)
- `public/dashboard.html`: the organizer's dashboard, at `/dashboard`
- `api/`: saves and reads answers

## Setup on Vercel

1. Connect a **private** Vercel Blob store to the project.
2. Upload `people.json` to that store:
   `{ "code": "group password", "hotel": "Hotel name", "people": { "Full Name": 1, "Other Name": 0 } }`
   Use 1 if you already have the passport, 0 if you still need it.
3. Open `/dashboard` and choose the organizer's password.

Never commit names, passports or passwords to this repository.
