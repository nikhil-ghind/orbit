# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Orbit is a productivity app combining tasks, habits, lists, and notes with offline-first sync capabilities. The project consists of:

- **Client**: React Native/TypeScript mobile app with local SQLite persistence
- **Backend**: Python FastAPI microservice providing REST API
- **Database**: Hosted Postgres (Neon or Supabase) as system of record

## Architecture Principles

### Offline-First Design

The client maintains local SQLite tables mirroring server entities. All user interactions work offline and are queued in an "outbox" table for later sync.

**Sync Engine Components:**
- `OutboxProcessor`: Pushes queued mutations to API
- `DeltaPuller`: Pulls server changes since last cursor (cursor-based delta sync)
- `Applier`: Applies server changes to local DB with upsert + tombstone handling
- Sync triggers: app start, network reconnect, manual "Sync now"

### Conflict Resolution

**Last updated wins** based on `updated_at` timestamp. When applying updates:
- If incoming `updated_at` > stored `updated_at` → accept
- Otherwise → reject and return authoritative server version

### Data Model Pattern

All entities share common columns:
- `id uuid pk`
- `user_id text/uuid not null` (row-level scoping)
- `created_at timestamptz not null default now()`
- `updated_at timestamptz not null` (server-enforced for conflict handling)
- `deleted_at timestamptz null` (soft deletes/tombstones)

Core entities: `users`, `task_categories`, `tasks`, `habits`, `habit_entries`, `lists`, `list_items`, `notes`, `user_settings`

## Backend Structure (FastAPI/Python)

**Recommended module layout:**
- `auth/`: Google ID token verification, JWT session issuance
- `domain/`: Use-cases and validation (pure business logic)
- `db/`: SQLAlchemy/SQLModel models, Alembic migrations, repository layer
- `sync/`: Mutation application, delta query builders
- `observability/`: Structured logging, request IDs

**Controllers:** `AuthController`, `TasksController`, `HabitsController`, `ListsController`, `NotesController`, `SyncController`

## Authentication Flow

1. Client obtains Google ID token via Google Sign-In
2. Client calls `POST /auth/google` with ID token
3. Backend verifies token (signature, issuer, audience, expiry)
4. Backend maps Google `sub` to `users` table and issues app JWT
5. Client uses JWT in `Authorization: Bearer ...` header
6. Backend enforces `user_id` scoping in all queries

## API Sync Pattern

**Delta-based sync (cursor approach):**

`GET /sync/changes?since=<cursor>`
- Returns all rows changed (updated/deleted) after cursor
- Response includes `next_cursor` (server timestamp)

`POST /sync/mutations`
- Body: list of mutations (create/update/delete) with client IDs and `updated_at`
- Server applies idempotently, returns per-mutation status
- Conflicts return authoritative server versions
- Response includes updated `next_cursor`

## Client Navigation Structure

**Main tabs:** Home, Tasks, Habits, Lists, Notes, Settings

**Entry flow:** Splash/Session Restore → Login (Google) → App

**Key screens:**
- Home (Dashboard): Today's tasks, habits needing check-in, quick actions
- Tasks: Category filter, CRUD, reorder (if enabled), reminder scheduling
- Habits: Habit list, daily completion, reminders, analytics (heatmap)
- Lists: List overview → List detail (item management)
- Notes: Grid view with tiles, pin/search functionality
- Settings: Appearance, Notifications, Start Page, Task Preferences, Data & Sync, Backup/Export, Account

## Notifications

Device-local notification scheduling for task/habit reminders. After sync, reconcile scheduled reminders on-device.

## Hosting Recommendations

- **Database**: Neon (0.5 GB storage, 100 CU-hours free)
- **API**: Koyeb Hobby plan (512MB RAM, 0.1 vCPU, 2GB SSD, one free service)
- Alternative DB: Supabase (500 MB, paused after 1 week inactivity)
- Alternative API: Google Cloud Run or Vercel Python Functions (serverless)
