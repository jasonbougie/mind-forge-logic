# Brighton Offers — desktop

Local-first internal tool for matching forwarded supplier offers to potential buyers, with end-to-end Outlook integration.

The flow:
1. Jency forwards supplier offer emails into a designated Outlook folder.
2. She opens this app, signs in with Microsoft, clicks **Refresh**.
3. The app pulls new messages, asks Claude to extract structured offer data, and matches each offer to candidate buyers from the embedded buyer/supplier sheet.
4. For each candidate, she adjusts margin and clicks **Draft** — a Microsoft Graph call lands a draft in her Outlook Drafts folder, ready to review and send.

No hosted server, no shared database. Tokens and parsed offers live in `~/.brighton/` on the machine running the app.

## One-time setup

You need: Node 20+, an Azure app registration, an Anthropic API key. ~20 minutes.

### 1. Azure app registration

1. Go to https://portal.azure.com → search **Microsoft Entra ID** → **App registrations** → **+ New registration**.
2. Name: `Brighton Offers`. Supported account types: **Accounts in any organizational directory and personal Microsoft accounts** (multi-tenant + personal).
3. Redirect URI: **Public client/native (mobile & desktop)** → `http://localhost:3000/api/auth/callback`.
4. Click **Register**. Copy the **Application (client) ID** — that's your `MS_CLIENT_ID`.
5. **API permissions** → **+ Add a permission** → **Microsoft Graph** → **Delegated permissions** → add:
   - `Mail.Read`
   - `Mail.ReadWrite`
   - `User.Read` (already there by default)
   - `offline_access`
6. Click **Grant admin consent** if you're an admin; otherwise the first sign-in will prompt for it.
7. **Authentication** tab → check **Allow public client flows: Yes** → Save.

### 2. Anthropic API key

1. https://console.anthropic.com/settings/keys → **Create Key** → name it `brighton-offers`.
2. Copy the key (you only see it once).

### 3. (Optional) Google Maps Distance Matrix API key

For realistic driving distances per buyer. Without it, the app falls back to a deterministic stub.

1. https://console.cloud.google.com → create project → enable **Distance Matrix API**.
2. **Credentials** → **+ Create credentials** → **API key**. Restrict it to the Distance Matrix API.

### 4. Configure and run

```sh
cp .env.example .env.local
# edit .env.local — set MS_CLIENT_ID, ANTHROPIC_API_KEY, optionally GOOGLE_MAPS_API_KEY and OUTLOOK_FOLDER

npm install
npm run dev
```

Open http://localhost:3000 in your browser. Click **Sign in with Microsoft**. After consent, you'll land back on the offers page.

## Day-to-day use

1. Click **Refresh** to pull recent messages from your configured Outlook folder (default: Inbox; set `OUTLOOK_FOLDER=Brighton Offers` to use a specific label).
2. Each parsed offer expands to show candidate buyers, ranked by freight cost.
3. Adjust margin per row if you want a different markup for this buyer/offer combo.
4. Click **Draft** on any row. The app calls Microsoft Graph to create a draft in your Outlook Drafts folder. It will open the draft in Outlook web for you to review and send.

## Where data lives

| What | Where |
| --- | --- |
| Microsoft OAuth tokens | `~/.brighton/ms-token-cache.json` (mode 600) |
| Parsed offers | `~/.brighton/offers.db` (SQLite) |
| Buyer/supplier data | `data/buyers.json`, `data/suppliers.json` in the repo |

To wipe everything and start over: delete the `~/.brighton/` directory and restart.

## Updating the buyer list

Edit `data/buyers.json` directly, or replace it with a fresh export from the Google Sheet. The buyers are loaded into memory at startup; restart the dev server after editing.

## Configuration knobs

All in `.env.local`:

- `MS_CLIENT_ID` — Azure app registration client ID (required).
- `MS_TENANT_ID` — `common` (any Microsoft account) by default. Use your tenant GUID to restrict.
- `ANTHROPIC_API_KEY` — Required for offer parsing.
- `GOOGLE_MAPS_API_KEY` — Optional. Without it, freight uses a deterministic stub.
- `OUTLOOK_FOLDER` — Display name of the folder to scan. Default `Inbox`.
- `OUTLOOK_FETCH_LIMIT` — How many recent messages to scan per refresh. Default 25.

## Architecture

```
Outlook (your inbox / Brighton Offers folder)
   │ Microsoft Graph (delegated, PKCE)
   ▼
Next.js API routes  ──►  Claude (claude-haiku-4-5) parses each new email
   │
   ├─►  SQLite (~/.brighton/offers.db) caches parsed offers + message IDs
   │
   ▼
React UI  ──►  match buyers by product group + quality
              ──►  freight via Google Maps Distance Matrix (or stub)
              ──►  user adjusts margin, clicks Draft
              ──►  Microsoft Graph POST /me/messages → draft in Outlook
```

Single Next.js process. No background polling — refreshing pulls messages on demand.

## Troubleshooting

**"AADSTS650053: ... resource doesn't exist"** — your app registration is missing the `Mail.Read` permission. Re-do step 1.5.

**"AADSTS50011: redirect URI ... does not match"** — your Azure redirect URI must be exactly `http://localhost:3000/api/auth/callback` and registered under **Public client/native (mobile & desktop)**, not Web.

**Claude returns weird parses** — drop the raw email into `parseOfferEmail` directly; check the system prompt in `src/lib/claude/parseOffer.ts`. The keyword/category list is editable.

**"AnthropicAPIError"** — usually an API key issue. Verify `ANTHROPIC_API_KEY` in `.env.local`.

**Freight numbers look off** — without `GOOGLE_MAPS_API_KEY`, distances are deterministic stubs based on hashing city names. Add the key for real driving miles.

## What's not built yet

- Automatic polling / inbox watch (right now it's manual refresh)
- Margin overrides aren't persisted across page reloads
- No "skip this offer" or "archive" action — drafted offers are marked but stay visible
- Single-user only (token cache assumes one Microsoft account)
- Buyer data is in-repo JSON; a future version could sync from the Google Sheet
