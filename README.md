# Where Were We?

A tiny shared tracker for the shows we're halfway through. Which episode, which
service, when we last watched. Both of us open it on our phones. There are no
accounts, just one shared passcode.

## Stack

- **Next.js** (App Router, TypeScript, Tailwind) hosted on **Vercel**
- **Supabase** (Postgres) for the data

## Environment variables

Copy `.env.example` to `.env.local` and fill it in:

| Variable           | What it is                                                                 |
| ------------------ | -------------------------------------------------------------------------- |
| `APP_PASSCODE`     | The shared passcode typed on the login screen                              |
| `SUPABASE_URL`     | Your Supabase project URL                                                  |
| `SUPABASE_KEY`     | Supabase API key used by the server                                        |
| `SUPABASE_APP_KEY` | Sent as the `x-app-key` header; must match the value in `private.app_config` |

On Vercel, set the same four under Project → Settings → Environment Variables.

## Run it locally

```bash
npm install
cp .env.example .env.local   # then fill in real values
npm run dev
```

Open http://localhost:3000 and enter the passcode.

## Changing the passcode

Edit `APP_PASSCODE` in Vercel (Project → Settings → Environment Variables), then
redeploy. The login cookie comes from the passcode, so changing it logs everyone
out. Just log in again with the new one. To log out by hand, visit `/logout`.

## Making it yours

- **Colors**: the `THEME` block at the top of `app/globals.css`.
- **Streaming services, show types and statuses**: the lists in `lib/constants.ts`.
  Adding a new service `id` also means updating the database check constraint on
  `shows`, or saving will fail. Changing only a label or color is fine.
- **"It's been a while" tag**: `STALE_AFTER_DAYS` in `lib/constants.ts`.
- **Card layout**: `components/ShowCard.tsx`.
- **Add/edit form**: `components/ShowForm.tsx`.

## Database notes

- Everything lives in one table: `shows`.
- Row Level Security is on. Requests must send an `x-app-key` header matching
  the value stored in `private.app_config`. The server sends `SUPABASE_APP_KEY`
  for this, so the two must match.
- How the site is gated: `proxy.ts` sends anyone without a valid session cookie
  to `/login`, and the server actions check the cookie again before touching
  data.
