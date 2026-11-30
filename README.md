# Document Manager

Document Manager is a multi-user document manager with an HTML/CSS/JavaScript frontend, an Express API, MongoDB/Mongoose metadata, and private file storage in MongoDB Atlas GridFS. It reuses the existing `Assets/document-manager-mark.svg` and midnight-blue workspace design.

## Requirements

- Node.js 20.19 or newer and npm
- MongoDB 7+ (Atlas recommended)
- A long random `JWT_SECRET` (at least 32 characters)

## Run locally

1. Copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI` and `JWT_SECRET`. The Atlas URI should name the application database, for example `mongodb+srv://<user>:<password>@<cluster>/<database>?retryWrites=true&w=majority`. URL-encode special characters in credentials. Never commit `.env` or share the URI.
2. In PowerShell:

```powershell
cd backend
npm install
npm start
```

Open [http://localhost:5000](http://localhost:5000). Set `SMTP_URL`, `SMTP_FROM`, and `APP_BASE_URL` to enable verification and password reset emails.

## Deploy the frontend to Vercel with the existing Render backend

The Vercel project serves the static frontend and rewrites `/api/*` and `/vendor/pdfjs/*` to the existing Render service at `https://docu-manager-update.onrender.com`. Render remains the API and database owner. Import the GitHub repository into Vercel and use the repository root as the **Root Directory**. Keep the **Framework Preset** set to Other and do not override the build or output settings from `vercel.json`. Vercel builds the static output into `dist/`; use Node.js 20.19 or newer. If the Render service URL changes, update the external rewrite destinations in `vercel.json`.

Set backend runtime variables on the Render service under **Environment**. These values belong on Render because it handles API requests and connects to Atlas:

| Key | Value |
| --- | --- |
| `MONGODB_URI` | Existing Atlas application database connection string (keep it private) |
| `JWT_SECRET` | A randomly generated secret of 32+ characters |
| `NODE_ENV` | `production` |
| `COOKIE_SECURE` | `true` |
| `TRUST_PROXY` | `1` |
| `ATLAS_FILE_STORAGE_LIMIT_MB` | Keep the existing limit, or `250` if unset |
| `APP_BASE_URL` | Your HTTPS Vercel domain, such as `https://personaldocument.vercel.app` |
| `SMTP_URL` | Nodemailer SMTP connection URL for verification and password reset email |
| `SMTP_FROM` | Verified sender address, for example `Document Manager <no-reply@your-domain>` |
| `GOOGLE_CLIENT_ID` | Google OAuth web client ID (optional if Google sign-in is not enabled) |
| `GOOGLE_CLIENT_SECRET` | Matching Google OAuth client secret |
| `GOOGLE_REDIRECT_URI` | Exact HTTPS callback URL: `<APP_BASE_URL>/api/auth/google/callback` |

The dashboard reads upload limits from the existing document summary response. Files remain in the existing private Atlas GridFS bucket; this deployment does not move stored documents or change the database schema. Keep Atlas Network Access restricted to the existing Render service. Vercel Hobby functions have dynamic outbound IPs, so the app avoids making direct Vercel-to-Atlas connections.

In Google Cloud Console, add `<APP_BASE_URL>/api/auth/google/callback` to the OAuth client's authorized redirect URIs. Configure SMTP with a provider allowed to send as `SMTP_FROM`. After deploying, verify the Vercel URL's `/api/health` reports `database: "connected"`, then test login, registration email, file upload, preview, and download.

## First administrator

Register the administrator account through the app, then promote it from a trusted terminal using the same Atlas URI:

```powershell
cd backend
npm install
node scripts/promoteAdmin.js account@example.com
```

Registration cannot assign an administrator role. Admin routes are authorized by the backend.

## Features

- User registration/login/logout, bcrypt password hashes, expiring JWT cookies, account profile, single-use password reset links, and suspended-account enforcement.
- MongoDB models for users, documents, folders, document versions, shares, reports, password reset tokens, and audit logs.
- Private GridFS uploads, per-user and global capacity limits, size and file-signature checks, authorized preview/download, replacement version history, recycle/restore/permanent delete, search, sorting, favorites, categories, and folders.
- A dedicated Digital Vault with separate upload and explore experiences, six MIME-type collections, category search and sorting, grid/list layouts, PDF page thumbnails, and photo previews.
- Drag-and-drop multi-file upload with supported-type/size validation, category and folder selection, and transfer progress. PDF.js supports page navigation, zoom, fit-to-width, and print; images can be zoomed and printed, CSV gets a table preview, and unsupported Office formats remain downloadable originals with an honest preview fallback.
- Explicit document shares with view-only or download permission. Admin statistics and user management do not grant access to private files.
- Rate limiting, Helmet security headers, HttpOnly SameSite cookies, server-side ownership checks, and private object keys.

## Verification

Run `npm run check` and `npm test` from `backend/`. The included tests cover document ownership and sharing policy. Cloud persistence and browser workflows require a configured Atlas account and must be verified in the deployed environment; they are not claimed as tested here.
