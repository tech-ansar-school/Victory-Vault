# Victory Vault

Student achievement and research portal for Ansar School: awards, Star of the Month, research papers, and an admin panel.

Built with React 19, Vite, TanStack Router, Tailwind CSS, and Supabase (database + login).

## Setup

```bash
npm ci
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:8080
```

### Environment variables (`.env.local`)

| Variable | Where to find it |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase → Project Settings → API → `anon` public key |
| `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_API_KEY` | Optional. Firebase → Project settings → Your apps. Leave empty to store uploaded images in the database instead. |

Never commit `.env.local`, and never put the Supabase `service_role` key in this app.

## Build and deploy

```bash
npm run build     # outputs static files to dist/
```

`dist/` is a single-page app: any static host works if it rewrites all paths to `/index.html`. `firebase.json` is already set up for Firebase Hosting (`firebase use --add`, then `firebase deploy --only hosting`).

## Database

The live schema already exists in Supabase. The SQL files in `docs/` are the history of how it was built; `docs/SECURE_ADMIN_POLICIES.sql` is the current access-control setup and is safe to re-run.

Access rules:
- The public can read awards, students, stars, and approved research, and can submit research papers.
- Only people listed in the `admin_users` table can change data. Signing up on your own grants nothing.
- Only `admin` and `super_admin` roles can add, edit, or remove admin users. `teacher` can manage content.

## Supabase settings to check

- **Authentication → URL Configuration:** set the Site URL to the live domain.
- **Authentication → Sign In / Providers → Email:** turn off "Confirm email" unless you have set up SMTP, otherwise new admin logins cannot sign in until they confirm.
