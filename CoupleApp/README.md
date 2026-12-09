# closely — CoupleApp

A mobile-first PWA for two people, hosted at https://vengrathdm.github.io/CoupleApp/.

## Included in this repository

- Responsive PWA interface and four message themes.
- Supabase anonymous authentication.
- One-time pair invite codes (24-hour expiry).
- Shared message history and realtime delivery.
- Row-level security for pair membership and messages.
- Browser Web Push subscription UI and service-worker notification handling.
- Supabase Edge Function for sending Web Push to the other member.

## 1. Create and configure Supabase

Create a project at https://supabase.com/dashboard. In **Authentication → Providers**, enable **Anonymous Sign-Ins**.

Open **SQL Editor** and run the complete file:
`supabase/migrations/0001_initial_schema.sql`

This creates the tables, RLS policies and RPC functions. Do not disable RLS.

In **Project Settings → API**, copy the Project URL and the publishable/anon key. Put those two public values in `config.js`:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`

These are browser-side public values. Never put the `service_role` key in `config.js`, HTML, JavaScript or any public GitHub file.

## 2. Configure Web Push

Generate a VAPID key pair on a trusted local machine:

```bash
npx web-push generate-vapid-keys
```

Put only the **Public Key** in `config.js` as `VAPID_PUBLIC_KEY`.

Set the private key and server credentials as Supabase Edge Function secrets (never commit them):

```bash
supabase secrets set VAPID_PUBLIC_KEY="YOUR_PUBLIC_KEY" VAPID_PRIVATE_KEY="YOUR_PRIVATE_KEY" VAPID_SUBJECT="mailto:you@example.com"
supabase secrets set SUPABASE_URL="YOUR_PROJECT_URL" SUPABASE_ANON_KEY="YOUR_ANON_KEY" SUPABASE_SERVICE_ROLE_KEY="YOUR_SERVICE_ROLE_KEY"
```

Deploy the function from the repository root after linking the Supabase project:

```bash
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy send-web-push
```

The function verifies the caller, fetches the message from the database, finds the other member's subscriptions, and sends a push. Expired subscriptions (404/410) are removed.

## 3. Deploy the site

Commit the folder to the default branch and enable GitHub Pages for the repository. The app URL is `https://vengrathdm.github.io/CoupleApp/`.

After changing `config.js`, allow GitHub Pages to redeploy. Open the URL over HTTPS.

## 4. Pair two phones

1. Open the app on phone A and enter both display names.
2. Select **Create shared space** and share the generated invite code privately.
3. Open the app on phone B, enter phone B's own name in the first name field and paste the invite code under **Join their space**.
4. Both devices now use the same pair and message history.
5. On each device, install/add the PWA to the Home Screen, then open Settings → **Enable push notifications**.

The invite code is single-use and expires after 24 hours. Anonymous auth sessions are stored by the browser. Clearing site data or changing browser/device can lose that anonymous identity; there is no account recovery in this MVP.

## Platform notes

- **Android:** install the PWA in a supported browser and grant notification permission.
- **iOS:** Web Push requires a compatible iOS version and the web app added to the Home Screen before requesting permission.
- GitHub Pages is static hosting; Supabase provides the database, authentication, realtime and server-side push function.

## Security notes / production checklist

- Keep RLS enabled. The app is designed for exactly two members per pair.
- The invite code is stored hashed in the database, is single-use and expires.
- The public anon key is expected to be visible in browser code; RLS is the security boundary.
- Keep service-role and VAPID private keys only in Supabase secrets.
- Add rate limiting / abuse monitoring, user data deletion and account recovery before a wider public launch.
- Test push delivery on real iOS and Android devices; browser/OS notification behavior varies.
