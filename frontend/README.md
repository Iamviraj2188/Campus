# QuadPulse frontend

React and Vite frontend for the Campus Connect event API.

## Run locally

```sh
npm install
npm run dev
```

The frontend calls `https://campus-connect-1-qn9d.onrender.com` directly. It has
no authentication flow. Use the navigation dropdown to switch between Student,
Organizer, and Admin views; this changes the displayed page only. Enter a
Open the header's `users.id` dropdown to load IDs and email addresses from all
event registration lists, then select an ID to view its registrations or create
a registration. The event roster also includes a partial-match filter over
attendee `user_id` values for the selected event. The available API exposes users
through registration records, so IDs for users who have never registered cannot
appear in this dropdown.

## Build

```sh
npm run build
```
