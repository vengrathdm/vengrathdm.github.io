# closely — CoupleApp

A mobile-first PWA prototype for two people. Designed for GitHub Pages at:

https://vengrathdm.github.io/CoupleApp/

## Current status

The first commit is a **front-end preview**, not yet a live two-device messaging service. It includes:
- responsive mobile-first interface;
- four message colour themes;
- title, body and automatically generated appreciation line;
- local message history (browser localStorage);
- pairing-code preview;
- installable PWA shell and basic offline caching.

The pairing preview and messages are stored only in the current browser. They do not sync to another phone. Push notifications are not active yet.

## Deploy

The repository is a GitHub Pages site. Commit this folder to the default branch and enable Pages for the repository if it is not already enabled. The app should be served at `/CoupleApp/`.

## Production backend plan

Use Supabase for anonymous identities, Postgres, Realtime and row-level security. Suggested tables:
- `pairs`: one private space for exactly two members;
- `pair_members`: the two auth users and display names;
- `messages`: title, body, theme, sender and timestamps;
- `devices`: push subscription / device registration.

Before public use, implement:
1. Anonymous Supabase Auth and persistent session recovery.
2. Server-generated, single-use invite codes with expiry and attempt limits.
3. RLS policies enforcing pair membership on every read/write.
4. Realtime subscription scoped to the current pair.
5. Web Push registration and server-side delivery (VAPID), including iOS Home Screen installation requirements.
6. Delivery receipts, invalid-token cleanup, rate limits and data deletion.

**Important:** GitHub Pages is static hosting. It cannot run the database, secure invite-code generation, or push-delivery backend. Do not put Supabase service-role keys or VAPID private keys in browser code.

## PWA notes

- HTTPS is required for service workers and notifications.
- On iPhone, users need a compatible iOS version and must add the PWA to the Home Screen before web push can be enabled.
- On Android, installability and notification permission depend on the browser and OS.
- A PWA is not an App Store / Play Store native binary. If store distribution is required later, consider Expo / React Native with the same Supabase backend.

## Local development

Serve this directory over HTTP (not by opening index.html as a file). For example:

```bash
python3 -m http.server 8080
```

Then visit http://localhost:8080/CoupleApp/ if serving from the repository root.
