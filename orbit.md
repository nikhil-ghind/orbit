## **Proposed architecture (high level)**

### **Client (React Native / TypeScript)**

* UI \+ navigation

* Local persistence (offline-first)

* Sync engine (push local changes, pull remote changes)

* Notifications (local device scheduling for reminders)

### **Backend (Python microservice)**

* REST API (versioned)

* Google authentication verification

* Business logic \+ validation

* Data access layer (Postgres)

* Sync endpoints (delta-based)

### **Database (hosted Postgres)**

* Primary system of record for cross-device data

* Timestamp-based conflict handling (last updated wins)

---

## **Hosting choices (free-tier friendly)**

### **Recommended free Postgres hosting**

**Neon (serverless Postgres) – Free plan**

* Published Free plan includes **0.5 GB storage per project**, **100 CU-hours per project**, and **5 GB public network transfer** (as of the pricing model introduced Aug 14, 2025). [Neon](https://neon.com/docs/introduction/plans)

**Alternative: Supabase used only as hosted Postgres (not as your backend)**

* Free plan shows **500 MB database size** and notes: “Free projects are paused after 1 week of inactivity.” [Supabase](https://supabase.com/pricing)

### **Recommended free hosting for the Python microservice**

**Koyeb Hobby plan (container/web service)**

* Provides **one free web service** (512MB RAM, 0.1 vCPU, 2GB SSD) and describes how the free allowance works. [Koyeb](https://www.koyeb.com/docs/faqs/pricing)

* Note: some regions may require a card for anti-abuse verification. [Koyeb](https://www.koyeb.com/docs/faqs/pricing)

**Alternatives**

* **Google Cloud Run**: has a free tier but generally requires a billing account; pricing is pay-per-use after free tier. [Google Cloud+1](https://cloud.google.com/run/pricing?utm_source=chatgpt.com)

* **Vercel Python Functions**: supports Python runtimes, but this is “functions” rather than a long-running microservice; workable only if you reframe the backend as serverless endpoints. [Vercel](https://vercel.com/docs/functions/runtimes/python?utm_source=chatgpt.com)

**Suggested default pairing for “free \+ simple”:** Neon (DB) \+ Koyeb (API). [Neon+1](https://neon.com/docs/introduction/plans)

---

## **Page flow and what lives where**

### **Entry**

1. **Splash / Session Restore**

   * Load cached session token

   * If valid → App

   * Else → Login

2. **Login**

   * Continue with Google

   * On success: obtain Google ID token, exchange for app session token via backend

### **Main tabs (recommended)**

* **Home**

* **Tasks**

* **Habits**

* **Lists** (new)

* **Notes** (new)

* **Settings**

### **Home (Dashboard)**

* Today’s due tasks / upcoming reminders

* Habits needing check-in today

* Quick actions: Add task, Add habit, Add note, Add list

### **Tasks**

* Category filter

* Create/edit/delete tasks

* Mark complete

* Reorder tasks (if enabled in Settings)

* Reminder time per task (device local notification scheduling)

### **Habits**

* Habit list

* Mark completion for today

* Habit reminders (device local notifications)

* Analytics entry (heatmap)

### **Habit analytics (subpage)**

* Heatmap / habit map visualization

* Streak/stat summary (if you include it)

### **Lists (new)**

* Lists overview: create/rename/delete lists

* Tap list → List detail

### **List detail**

* Add/edit/delete list items

* Check/uncheck items

* Optional reorder items

### **Notes (new)**

* Notes grid (tiles)

* Create/edit/delete note

* Pin, search (recommended)

### **Settings (Grid)**

Include tiles that drive actual app behavior:

1. **Appearance**

   * Theme: System/Light/Dark

2. **Notifications**

   * Master enable/disable reminders

3. **Start Page**

   * Choose default landing tab

4. **Task Preferences**

   * Task ordering behavior (manual order vs date-based, completed tasks placement)

5. **Data & Sync**

   * Last sync time, sync status, “Sync now”

6. **Backup / Export**

   * Export JSON, import JSON (still valuable even with cloud sync)

7. **Account**

   * Signed-in user info, sign out

---

## **Major components (proposed design)**

### **5.1 Client-side components**

**A) UI / Navigation**

* `RootNavigator` → `AuthStack` \+ `AppTabs`

* Reusable components: cards/rows, filters, bottom sheets, empty states

**B) Local persistence**

* SQLite tables mirroring server entities

* “Outbox” table for pending mutations (offline writes)

**C) Sync engine**

* `OutboxProcessor`: push queued mutations to API

* `DeltaPuller`: pull server changes since last cursor

* `Applier`: apply changes to local DB (upserts \+ tombstones)

* Triggers sync on app start, network reconnect, manual “Sync now”

**D) Notifications service**

* Schedule/cancel local notifications for task/habit reminders

* After sync, reconcile reminders on-device

### **5.2 Backend microservice components (Python)**

Recommended framework: **FastAPI** (OpenAPI-first), with:

* `AuthController`

* `TasksController`

* `HabitsController`

* `ListsController`

* `NotesController`

* `SyncController`

**Internal modules**

* `auth/`

  * Google token verification

  * Session token issuance (JWT)

* `domain/`

  * Use-cases and validation (pure logic)

* `db/`

  * SQLAlchemy models (or SQLModel)

  * Alembic migrations

  * Repository layer

* `sync/`

  * Mutation application

  * Delta query builders

* `observability/`

  * Structured logging, request IDs, basic metrics

---

## **Data model (Postgres)**

Core tables (all rows scoped to a `user_id`):

* `users`

* `task_categories`

* `tasks`

* `habits`

* `habit_entries` (unique: habit\_id \+ date)

* `lists` (new)

* `list_items` (new)

* `notes` (new)

* `user_settings`

* `outbox_ack` (optional server-side idempotency support)

Common columns:

* `id uuid pk`

* `user_id text/uuid not null`

* `created_at timestamptz not null default now()`

* `updated_at timestamptz not null`

* `deleted_at timestamptz null` (tombstone deletes)

Recommendation: enforce `updated_at` on the server (and optionally with DB triggers) to keep conflict handling consistent.

---

## **Authentication and authorization**

### **Client flow**

1. Client signs in with Google and obtains a **Google ID token**

2. Client calls backend: `POST /auth/google` with the ID token

3. Backend verifies token and returns an **app session JWT**

4. Client uses app JWT in `Authorization: Bearer ...` for API calls

### **Backend responsibilities**

* Verify Google ID token signature and claims (issuer, audience, expiry)

* Map Google `sub` to your `users` table

* Issue your app JWT containing `user_id` and expiry

* Enforce `user_id` scoping in every query

---

## **Sync and conflict handling (Postgres \+ microservice)**

### **Conflict handling rule (as requested)**

**Last updated wins based on the `updated_at` timestamp.**

* When applying an update, the server compares timestamps:

  * If incoming `updated_at` is newer than stored `updated_at` → accept

  * Otherwise → reject/ignore the stale mutation and return server version

### **Recommended API sync pattern**

Use a cursor-based delta approach:

* `GET /sync/changes?since=<cursor>`

  * Returns all rows changed (updated or deleted) after `since`

  * Response includes `next_cursor` (server timestamp)

* `POST /sync/mutations`

  * Body: list of mutations (create/update/delete) with client-generated IDs and `updated_at`

  * Server applies idempotently and returns:

    * per-mutation status

    * authoritative server versions when conflicts occur

    * updated `next_cursor`

This supports offline-first behavior cleanly without requiring realtime subscriptions.

