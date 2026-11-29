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

## Deploy to Vercel with GitHub and Atlas

This repository contains `vercel.json`, the `api/[...path].js` Express adapter, and a small build script that copies the root HTML pages plus `public/` assets into an allowlisted `dist/` directory. Import the GitHub repository into Vercel and use the repository root as the **Root Directory**. Keep the **Framework Preset** set to Other and do not override the build or output settings from `vercel.json`. Vercel installs the root `package.json`, builds the static output, and deploys the API function. Use a Node.js version at least 20.19.

Add these variables in Vercel **Project Settings → Environment Variables**. Set secrets for Production, and add Preview values only when you intend to test those flows:

| Key | Value |
| --- | --- |
| `MONGODB_URI` | Existing Atlas application database connection string (keep it private) |
| `JWT_SECRET` | A randomly generated secret of 32+ characters |
| `NODE_ENV` | `production` |
| `COOKIE_SECURE` | `true` |
| `TRUST_PROXY` | `1` |
| `ATLAS_FILE_STORAGE_LIMIT_MB` | Keep the existing limit, or `250` if unset |
| `MAX_FILE_SIZE_MB` | `4` for Vercel Hobby |
| `MAX_FILES_PER_UPLOAD` | `1` for Vercel Hobby |
| `APP_BASE_URL` | Your final HTTPS Vercel domain (custom domain if configured) |
| `SMTP_URL` | Nodemailer SMTP connection URL for verification and password reset email |
| `SMTP_FROM` | Verified sender address, for example `Document Manager <no-reply@your-domain>` |
| `GOOGLE_CLIENT_ID` | Google OAuth web client ID (optional if Google sign-in is not enabled) |
| `GOOGLE_CLIENT_SECRET` | Matching Google OAuth client secret |
| `GOOGLE_REDIRECT_URI` | Exact HTTPS callback URL: `<APP_BASE_URL>/api/auth/google/callback` |

The Vercel Hobby plan limits function request bodies to 4.5 MB. This app sends uploads through its API function, so the Vercel settings above keep each request below that cap. The dashboard reads the configured limits from the existing document summary response and displays them before upload. Files remain in the existing private Atlas GridFS bucket; this migration does not move stored documents or change the database schema. The trade-off is a 4 MB maximum file size and one file per request on Hobby. Vercel documents a 20 MiB larger-body beta for eligible 4 GB Performance functions, but that is not available as the default Hobby configuration and still cannot accept a 10-file batch larger than the request cap.

Vercel Hobby functions use dynamic outbound IP addresses. Check the Atlas **Network Access** allowlist before switching traffic: if it only allows Render IPs, Vercel cannot connect reliably from Hobby. Vercel static egress IPs require a paid plan. Keep the Atlas database user scoped to this database and keep `MONGODB_URI` and `JWT_SECRET` only in Vercel's encrypted environment settings. Do not open the Atlas network to all IPs as a production shortcut.

Before the first production deploy, set `APP_BASE_URL` to the final Vercel domain and add `<APP_BASE_URL>/api/auth/google/callback` to the Google OAuth client's authorized redirect URIs. Configure SMTP with a provider allowed to send as `SMTP_FROM`. Deploy a Preview first, then verify `/api/health` reports `database: "connected"`, and test login, registration email, file upload, preview, and download. Keep the Render service running until Vercel passes those checks; the same Atlas GridFS data can be used by both services during the transition.

For Google sign-in on Preview deployments, add each Preview callback URL to Google Cloud Console and set matching Preview environment variables. Otherwise, test Google sign-in on the production domain after it is configured.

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
