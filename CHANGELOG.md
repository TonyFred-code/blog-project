# Changelog

All notable changes to the Blog Application will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Planned

- **Comments & Reactions**:
  - Post comment section with nested/threaded replies.
  - Likes and emoji reactions with real-time counters.
  - Comment moderation capabilities for post authors.
- **User Dashboard**:
  - Dedicated author dashboard to manage all published posts and drafts in one place.
  - Post performance metrics (views, read counts, engagement stats).
  - Profile customization and author bio settings.

---

## [1.1.0] - 2026-11-30

### Added

- **Post Status Workflow**:
  - Authors can transition posts between `DRAFT`, `PUBLISHED`, and `UNPUBLISHED` states
    via a dedicated `PATCH /api/posts/:slug/status` endpoint.
  - Server-side `isValidPostStatusTransition` guard enforces only legal status progressions.
  - Status badge display on the post management dashboard (Overview tab).
- **Draft & Unpublished Post Visibility**:
  - Authors can view their own draft and unpublished posts via the public post view route
    (`GET /api/posts/:slug`) — these remain hidden (404) to all other visitors.
  - New `getPostForView` DB function encapsulates the full visibility logic:
    published posts are public; draft/unpublished posts are author-only.
- **Semantic Post Guard Middleware**:
  - Replaced single `postOwnershipGuard` with two purpose-specific guards:
    - `postReadGuard` — for read-only author endpoints (`GET /:slug/manage`, `GET /:slug/edit`).
    - `postMutationGuard` — for write endpoints (`PATCH /:slug/status`, `PATCH /:slug`, `DELETE /:slug`).
  - Both guards use `getOwnPostBySlug` with full try/catch DB error handling.
- **Login Redirect After 401**:
  - When a route loader receives a 401, the user is redirected to `/login?redirectTo=<path>`.
  - After a successful login, `RestrictAuth` and `loginAction` honour the `redirectTo` param
    and return the user to their originally requested page.
  - `sessionStorage` flag (`fromProtected`) triggers a contextual "Please log in to continue."
    toast on the login page.
- **Cancel Navigation Consistency**:
  - Cancel button on `CreatePost` and `EditPost` now navigates back to the referring page when
    available (via `navigate(-1)`), and falls back to a logical default (`/` for create,
    `/:slug` for edit) when the page was opened fresh in a new tab.
  - `LinkButton` component extended to support the `state` prop for passing navigation context.
  - `ManagePost` and `Post` pages pass `state.from` when navigating to the editor so Cancel
    can return to the correct page.
  - **Theme Support**:
    - Dark mode, light mode, and system preference switcher.
    - Header theme toggle dropdown / button.

### Changed

- **Auth Session Separation (axios.js)**:
  - `restoreSession` is only called on first load (`!isSessionInitialized`) to avoid redundant
    `/token-refresh` calls.
  - The 401 response interceptor now skips token refresh when no session user exists
    (`!hasSession()`), preventing unnecessary refresh attempts for unauthenticated visitors.
  - `refreshAccessToken` is a separate, deduplication-guarded function used exclusively by
    the 401 interceptor — distinct from the initial `restoreSession` flow.
- **AuthProvider**:
  - Removed `onSessionExpired` callback; session expiry is now handled entirely by the
    `onAuthChange` handler in `clearAuthSession`.
  - `BroadcastChannel` listener reads `nextUser === null` to call `clearAuthSession()`,
    ensuring all in-memory state is wiped on cross-tab logout.
- **Login & Register Action Functions**:
  - Both actions now `redirect()` on success (instead of returning data), eliminating the
    double loader execution that caused two API requests in React Strict Mode.
  - `RestrictAuth` updated to use `navigate` with `replace: true` and a `hasRedirectedRef`
    guard to prevent duplicate redirects.
- **Centralized AuthChannel**:
  - `AuthChannel` class (extends `BroadcastChannel`) with a static `broadcastUser(user)` helper
    centralizes all cross-tab auth broadcasts.
  - `loginHelper`, `registerHelper`, and `AuthProvider.logout` all use `AuthChannel.broadcastUser`.
- **Error Handling Improvements**:
  - `updatePostStatus` controller: fixed `console.error()` missing argument; added `P2025`
    (record not found) → 404 response.
  - `updatePost` controller: added `Prisma.PrismaClientValidationError` to the caught error union.
  - `createPost` controller: added `P2002` (unique constraint / slug collision) → 409 response
    with a user-facing "title already exists" message.
  - `viewPost` controller: fixed incorrect `getOwnPostBySlug` branch (was returning 403 to
    logged-in non-authors on published posts); now uses `getPostForView`. Response now includes
    `success: true`.
  - `getOwnPostBySlug` DB function: wrapped in try/catch; unexpected errors log
    `[DB]: getOwnPostBySlug error` and throw a 500 `AppError`.

### Fixed

- **BOLA (Broken Object Level Authorization) on `viewPost`**: A logged-in non-author requesting
  a published post previously hit `getOwnPostBySlug` and received a 403. Now correctly returns
  the post since it is public. Draft/unpublished posts for non-authors correctly return 404
  (not 403) to avoid leaking post existence.
- **Double API request on login**: Successful login/register now redirects from the router
  action, preventing React Router from re-running loaders twice in Strict Mode.
- **`clearAuthSession` not resetting `isSessionInitialized`**: Fixed — logout now keeps
  `isSessionInitialized = true` so the next unauthenticated request does not trigger a
  superfluous `/token-refresh`.

---

## [1.0.0] - 2026-11-17

### Added

- **Post Management & CRUD Operations**:
  - Create posts with a rich text markdown editor powered by TipTap and `@editorcn/editor`.
  - Multi-stage post creation and edit flows (Title, Content, and Preview)
    with real-time character and word count statistics.
  - Automatic URL slug generation with collision resistance using nanoid dictionaries.
  - Public post view page with sanitized Markdown rendering, GitHub Flavored
    Markdown (GFM), and syntax-highlighted code blocks (`lowlight`).
  - Post edit page with author ownership verification and form hydration.
  - Post management page (`/post/:slug/manage`) featuring tabbed navigation
    (Overview, Analytics, Reports, Settings).
  - Safe post deletion with a confirmation prompt within a shadcn alert dialog.
- **Feed & Pagination**:
  - Home feed featuring cursor-based pagination and sentinel intersection prefetching.
  - Database queries that filter for published posts in the public feed.
- **Authentication & Security**:
  - User registration and login utilizing Passport.js local and JWT strategies.
  - Secure password hashing using bcrypt.
  - Short-lived JWT access tokens stored in memory and refresh tokens stored
    in httpOnly, secure cookies.
  - Refresh token rotation with token family tracking, revocation on token
    reuse, and grace expiration windows.
  - Multi-tab authentication state synchronization via the `BroadcastChannel` API.
  - CSRF mitigation enforcing the custom `X-Requested-With` header on API requests.
  - Route guards: `ProtectedRoute` for authenticated views and `RestrictAuth`
    for guest-only pages.
  - Post ownership middleware (`postOwnershipGuard`) restricting edits and
    deletions to author.
- **User Interface & Design System**:
  - Modern interface styled with Tailwind CSS v4 and shadcn/ui components
    (base-nova with Zinc palette).
  - Space Grotesk variable typography.
  - Top loading progress bar (`TopLoader`) using NProgress for route transitions.
  - Toast notification system with Sonner for actionable feedback (login, logout,
    flash messages).
  - Responsive header with user avatars (Dicebear) and profile dropdown menu.
  - Automatic scroll restoration on page navigation (`ScrollToTop`).
- **Error Handling & UX Polish**:
  - Custom `ErrorPage` providing contextual feedback for 404 (Not Found), 5xx
    server errors, and network disconnects with retry actions.
  - Route loaders configured to throw responses (`Response.json`) so server
    failures properly bubble to router error boundaries.
  - Offline server detection interceptor within Axios.
  - Dedicated `/api/health-check` endpoint for server status monitoring.
- **PWA & Branding**:
  - Web App Manifest (`site.webmanifest`) configured with theme color tokens and
    icons.
  - Complete favicon set and accessible application logo with descriptive alt text.

---

## [0.0.0] - Before Release V1

### Added

- Monorepo workspace scaffolding for client (Vite + React) and server (Express +
  Prisma).
- PostgreSQL database setup with Prisma ORM (`User` and `RefreshToken` models).
- Base Tailwind CSS and shadcn/ui initialization.
- Tooling setup: ESLint, Prettier, Husky, and lint-staged.
- Initial database seed scripts for development.
