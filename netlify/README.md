# UnityCare Netlify App

This folder is the Netlify-ready version of UnityCare. It uses only HTML, CSS, and JavaScript at runtime.

## Deploy

1. Push this repository to GitHub.
2. In Netlify, create a new site from the repository.
3. Netlify will read `netlify.toml` at the repository root.
4. Publish directory: `netlify`.

No Python or Django server is required for this version.

## Demo Accounts

- Patient: `john.patient` / `DemoPass123`
- Doctor: `dr.sarah` / `DemoPass123`
- Admin: `unity-admin` / `DemoPass123`

## Local Preview Without Python

From the repository root:

```bash
node netlify/dev-server.cjs
```

Then open:

```text
http://127.0.0.1:8080/
```

## Data

The app stores demo data in `localStorage` so the demo works on static hosting. The SQL model for a production database is in:

```text
netlify/database/schema.sql
```

For a production app on Netlify, connect the JavaScript API layer in `assets/app.js` to a hosted SQL service such as Supabase, Neon, PlanetScale, or another managed database behind Netlify Functions.
