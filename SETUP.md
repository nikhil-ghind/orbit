# Orbit - Complete Setup Guide

This guide provides step-by-step instructions to set up and run the Orbit productivity app (backend + React Native client).

## Table of Contents

- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Backend Setup](#backend-setup)
- [Client Setup](#client-setup)
- [Google OAuth Setup](#google-oauth-setup)
- [Running the Application](#running-the-application)
- [Database Management](#database-management)
- [Troubleshooting](#troubleshooting)
- [API Documentation](#api-documentation)

---

## Prerequisites

### Required Software

1. **Python 3.10+** with pip
   - Download: https://www.python.org/downloads/

2. **Node.js 20+** with npm
   - Download: https://nodejs.org/

3. **PostgreSQL 14+** (for backend database)
   - Option 1: Local installation - https://www.postgresql.org/download/
   - Option 2: **Recommended** - Cloud database (Neon or Supabase)
     - Neon: https://neon.tech (Free tier: 0.5 GB storage)
     - Supabase: https://supabase.com (Free tier: 500 MB)

4. **React Native Development Environment**
   - **For Android:**
     - Android Studio with Android SDK
     - Java JDK 17
     - Follow: https://reactnative.dev/docs/environment-setup

   - **For iOS (macOS only):**
     - Xcode 14+
     - CocoaPods: `sudo gem install cocoapods`
     - Follow: https://reactnative.dev/docs/environment-setup

### Optional Tools

- **Git** - Version control
- **Postman/Insomnia** - API testing
- **DBeaver/pgAdmin** - PostgreSQL GUI client

---

## Quick Start

For the impatient, here's the TL;DR:

```bash
# 1. Clone and navigate
cd orbit

# 2. Backend setup
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your database URL and secrets
alembic upgrade head
uvicorn app.main:app --reload

# 3. Client setup (new terminal)
cd client
npm install
# Edit src/config.ts with your Google Client ID
# For Android emulator, update API_URL if needed
npm run android  # or npm run ios
```

---

## Backend Setup

### 1. Set Up PostgreSQL Database

#### Option A: Cloud Database (Recommended)

**Using Neon (Serverless Postgres):**
1. Sign up at https://neon.tech
2. Create a new project
3. Copy the connection string (looks like: `postgresql://user:password@ep-xyz.us-east-2.aws.neon.tech/neondb`)

**Using Supabase:**
1. Sign up at https://supabase.com
2. Create a new project
3. Go to Settings → Database
4. Copy the connection string (URI format)

#### Option B: Local PostgreSQL

```bash
# Install PostgreSQL, then create database
psql -U postgres
CREATE DATABASE orbit;
CREATE USER orbit_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE orbit TO orbit_user;
\q
```

Your DATABASE_URL will be: `postgresql://orbit_user:your_password@localhost:5432/orbit`

### 2. Install Backend Dependencies

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

**Note:** The project uses `psycopg[binary]` (psycopg3) instead of `psycopg2-binary` for better cross-platform compatibility.

### 3. Configure Environment Variables

```bash
# Copy example environment file
cp .env.example .env

# Edit .env with your settings
nano .env  # or use any text editor
```

**Required environment variables in `.env`:**

```bash
# Database - Use your PostgreSQL connection string
DATABASE_URL=postgresql://user:password@host:port/database
# Examples:
# Neon: postgresql://user:password@ep-xyz.us-east-2.aws.neon.tech/neondb
# Supabase: postgresql://postgres:password@db.xyz.supabase.co:5432/postgres
# Local: postgresql://orbit_user:your_password@localhost:5432/orbit

# JWT Configuration - Generate a secure secret
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_ALGORITHM=HS256
JWT_EXPIRATION_HOURS=720  # 30 days

# Google OAuth - From Google Cloud Console (see Google OAuth Setup section)
GOOGLE_CLIENT_ID=123456789-abcdefgh.apps.googleusercontent.com

# Environment
ENVIRONMENT=development

# CORS - Add your client URLs (Metro bundler runs on 8081)
CORS_ORIGINS=http://localhost:3000,http://localhost:8081
```

**Generate a secure JWT secret:**
```bash
# Python
python -c "import secrets; print(secrets.token_urlsafe(32))"

# OpenSSL
openssl rand -base64 32
```

### 4. Run Database Migrations

```bash
# Make sure you're in backend directory with venv activated
alembic upgrade head
```

This creates all necessary tables:
- `users` - User accounts (Google OAuth)
- `task_categories` - Task organization
- `tasks` - Todo items
- `habits` - Daily habits tracking
- `habit_entries` - Habit completion records
- `lists` - Custom lists
- `list_items` - List items
- `notes` - Note taking
- `user_settings` - User preferences

### 5. Verify Backend Setup

```bash
# Start the server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Test in another terminal
curl http://localhost:8000/health
# Should return: {"status":"healthy"}
```

**API Documentation:** Once running, visit http://localhost:8000/docs for interactive Swagger UI

---

## Client Setup

### 1. Install Node Dependencies

```bash
cd client

# Install all npm packages
npm install
```

This installs:
- React Native 0.83.1 with React 19.2.0
- Navigation libraries
- Google Sign-In SDK
- Notifee (notifications)
- SQLite database
- UI libraries

### 2. Configure Client Settings

Edit `client/src/config.ts`:

```typescript
// API Configuration
export const API_URL = __DEV__
  ? 'http://10.0.2.2:8000' // Android emulator (points to host machine)
  : 'https://your-app.koyeb.app'; // Production URL

// For iOS Simulator, use:
// ? 'http://localhost:8000'

// For physical device, use your computer's IP:
// ? 'http://192.168.1.100:8000'

// Google OAuth - Your Web Client ID from Google Cloud Console
export const GOOGLE_WEB_CLIENT_ID = 'YOUR_CLIENT_ID.apps.googleusercontent.com';
```

**Find your computer's IP address:**
- Windows: `ipconfig` (look for IPv4 Address)
- macOS/Linux: `ifconfig` or `ip addr show`

### 3. Android Setup

#### A. Configure Permissions (Already Done)

Permissions are already added to `android/app/src/main/AndroidManifest.xml`:
- `POST_NOTIFICATIONS` - For Android 13+ notification permission
- `VIBRATE` - Notification vibration
- `SCHEDULE_EXACT_ALARM` - Scheduled reminders
- `USE_EXACT_ALARM` - Exact timing for alarms

#### B. Android Build Configuration

The project is configured for Android SDK 36 with minimum SDK 24:
- `compileSdk`: 36
- `targetSdk`: 36
- `minSdk`: 24 (Android 7.0+)

No additional configuration needed - autolinking handles native dependencies.

#### C. Get Debug Signing Certificate SHA-1 (for Google Sign-In)

```bash
cd android

# Windows
gradlew signingReport

# macOS/Linux
./gradlew signingReport

# Look for SHA-1 under "Variant: debug"
# Example: SHA1: A1:B2:C3:D4:E5:F6:...
# Copy this for Google Cloud Console setup
```

### 4. iOS Setup (macOS only)

#### A. Install CocoaPods Dependencies

```bash
cd ios
pod install
cd ..
```

#### B. Configure Permissions

Edit `ios/OrbitClient/Info.plist` and add notification permissions:

```xml
<key>UIBackgroundModes</key>
<array>
    <string>remote-notification</string>
</array>
```

#### C. Configure Google Sign-In URL Scheme

After setting up Google OAuth (see next section), add to `Info.plist`:

```xml
<key>CFBundleURLTypes</key>
<array>
    <dict>
        <key>CFBundleURLSchemes</key>
        <array>
            <string>com.googleusercontent.apps.YOUR_CLIENT_ID_REVERSED</string>
        </array>
    </dict>
</array>
```

Example: If your client ID is `123-abc.apps.googleusercontent.com`, use `com.googleusercontent.apps.123-abc`

---

## Google OAuth Setup

The app uses Google Sign-In for authentication. You need to set up OAuth credentials in Google Cloud Console.

### 1. Create Google Cloud Project

1. Go to https://console.cloud.google.com
2. Create a new project (or select existing)
3. Project name: "Orbit" (or your choice)

### 2. Enable Google Sign-In API

1. In Cloud Console, go to **APIs & Services → Library**
2. Search for "Google+ API" or "Google Sign-In"
3. Click **Enable**

### 3. Configure OAuth Consent Screen

1. Go to **APIs & Services → OAuth consent screen**
2. Choose **External** (unless you have Google Workspace)
3. Fill in required fields:
   - App name: "Orbit"
   - User support email: your email
   - Developer contact: your email
4. Click **Save and Continue**
5. Skip Scopes (default is fine)
6. Add test users (your email) if in testing mode
7. Click **Save and Continue**

### 4. Create OAuth 2.0 Credentials

#### A. Web Client ID (for backend verification)

1. Go to **APIs & Services → Credentials**
2. Click **Create Credentials → OAuth 2.0 Client ID**
3. Application type: **Web application**
4. Name: "Orbit Web Client"
5. Authorized redirect URIs: (leave empty for now)
6. Click **Create**
7. **Copy the Client ID** - this goes in:
   - `backend/.env` → `GOOGLE_CLIENT_ID`
   - `client/src/config.ts` → `GOOGLE_WEB_CLIENT_ID`

#### B. Android Client ID

1. Click **Create Credentials → OAuth 2.0 Client ID**
2. Application type: **Android**
3. Name: "Orbit Android"
4. Package name: `com.orbitclient` (from AndroidManifest.xml)
5. SHA-1 certificate fingerprint: **Paste the SHA-1 from step 3.C above**
6. Click **Create**

#### C. iOS Client ID (if deploying to iOS)

1. Click **Create Credentials → OAuth 2.0 Client ID**
2. Application type: **iOS**
3. Name: "Orbit iOS"
4. Bundle ID: `org.reactjs.native.example.OrbitClient` (from Xcode project)
5. Click **Create**

### 5. Download google-services.json (Android)

**Note:** For Google Sign-In, `google-services.json` is **optional** (not required for basic OAuth flow). If you want Firebase features:

1. Go to Firebase Console: https://console.firebase.google.com
2. Add your Google Cloud project
3. Add Android app with package name `com.orbitclient`
4. Download `google-services.json`
5. Place in `client/android/app/google-services.json`

---

## Running the Application

### 1. Start Backend Server

```bash
cd backend
source venv/bin/activate  # Windows: venv\Scripts\activate

# Start with uvicorn (development)
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Or use Python directly
python -m app.main
```

**Backend runs on:** http://localhost:8000

**API Docs:** http://localhost:8000/docs

### 2. Start React Native Metro Bundler

```bash
# Open a new terminal
cd client

# Start Metro bundler
npm start

# Or with reset cache if needed
npm start -- --reset-cache
```

**Metro runs on:** http://localhost:8081

### 3. Run on Android

```bash
# Open another terminal (keep Metro running)
cd client

# Run on connected device/emulator
npm run android

# Or specify device
npx react-native run-android --deviceId=DEVICE_ID
```

**First run** takes 5-10 minutes to build. Subsequent runs are faster.

**Debugging:**
- Shake device or press `Cmd+M` (Mac) / `Ctrl+M` (Windows) for dev menu
- Enable **Hot Reloading** for instant updates
- View logs: `npx react-native log-android`

### 4. Run on iOS (macOS only)

```bash
cd client

# Run on simulator
npm run ios

# Or specify simulator
npx react-native run-ios --simulator="iPhone 15 Pro"

# Run on physical device (requires Apple Developer account)
npx react-native run-ios --device
```

**Debugging:**
- Shake device or press `Cmd+D` for dev menu
- View logs: `npx react-native log-ios`

### 5. Access the App

1. **First Launch:** App creates local SQLite database automatically
2. **Login:** Tap "Sign in with Google"
3. **Select Google Account:** Choose your account (must be in OAuth test users if in testing mode)
4. **Grant Permissions:** Allow notification access when prompted
5. **Start Using:** You're in! Try creating a task, habit, list, or note

---

## Database Management

### Backend (PostgreSQL)

#### View Tables
```bash
# Connect to your database
psql "postgresql://user:password@host/database"

# List tables
\dt

# View table structure
\d tasks

# Query data
SELECT * FROM users;
SELECT * FROM tasks WHERE deleted_at IS NULL;
```

#### Create New Migration

```bash
cd backend

# Auto-generate migration from model changes
alembic revision --autogenerate -m "description of changes"

# Apply migration
alembic upgrade head

# Rollback migration
alembic downgrade -1
```

#### Reset Database

```bash
# Downgrade all migrations
alembic downgrade base

# Re-apply all migrations
alembic upgrade head
```

### Client (SQLite)

**Database location:**
- Android: `/data/data/com.orbitclient/databases/orbit.db`
- iOS: `~/Library/Developer/CoreSimulator/Devices/{UUID}/data/Containers/Data/Application/{UUID}/Documents/orbit.db`

**View with ADB (Android):**
```bash
adb shell "run-as com.orbitclient sqlite3 /data/data/com.orbitclient/databases/orbit.db 'SELECT * FROM tasks;'"
```

**Clear local data:**
- Android: Settings → Apps → Orbit → Storage → Clear Data
- iOS: Delete and reinstall app

---

## Troubleshooting

### Backend Issues

#### "sqlalchemy.exc.OperationalError: could not connect to server"
- **Fix:** Check DATABASE_URL is correct in `.env`
- Verify PostgreSQL is running (cloud databases should always be up)
- Test connection: `psql "your_database_url"`

#### "google.auth.exceptions.GoogleAuthError: Invalid token"
- **Fix:** Verify GOOGLE_CLIENT_ID in `.env` matches your Web Client ID from Google Cloud Console
- Ensure token is from correct Google Cloud project

#### "ModuleNotFoundError: No module named 'app'"
- **Fix:** Make sure you're running from `backend` directory
- Check virtual environment is activated
- Reinstall: `pip install -r requirements.txt`

#### Port 8000 already in use
```bash
# Windows
netstat -ano | findstr :8000
taskkill /PID <PID> /F

# macOS/Linux
lsof -i :8000
kill -9 <PID>
```

### Client Issues

#### "Unable to resolve module" errors
```bash
cd client
rm -rf node_modules
npm install
npm start -- --reset-cache
```

#### Android build fails
```bash
cd android
./gradlew clean
cd ..
npm run android
```

#### "Google Sign-In failed"
- **Android:** Verify SHA-1 certificate is added to Google Cloud Console
- **Both:** Check GOOGLE_WEB_CLIENT_ID in `config.ts` is correct Web Client ID
- **Both:** Ensure your email is in OAuth consent screen test users (if in testing mode)

#### Notifications not showing
- **Android 13+:** Grant notification permission in Settings
- **Both:** Check `NotificationService.initialize()` is called in App.tsx
- **Both:** Verify permissions in AndroidManifest.xml / Info.plist

#### Metro bundler connection issues
```bash
# Check your IP configuration
# Update config.ts with correct API_URL

# For Android emulator: http://10.0.2.2:8000
# For iOS simulator: http://localhost:8000
# For physical device: http://YOUR_COMPUTER_IP:8000

# Clear Metro cache
npm start -- --reset-cache
```

#### SQLite errors
```bash
# Android: Clear app data
adb shell pm clear com.orbitclient

# iOS: Delete and reinstall app
```

### Google OAuth Issues

#### "idpiframe_initialization_failed" (Web)
- This error is browser-specific and doesn't affect mobile
- Mobile uses native Google Sign-In flow

#### "API not enabled"
- Go to Google Cloud Console → APIs & Services → Library
- Enable "Google+ API" or "Google Sign-In API"

#### "Access blocked: This app's request is invalid"
- OAuth consent screen not configured
- Follow "Google OAuth Setup" section above

---

## API Documentation

### Authentication

**POST /auth/google**
```json
Request:
{
  "id_token": "google_id_token_from_client"
}

Response:
{
  "access_token": "jwt_token",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "User Name"
  }
}
```

### Tasks

- `GET /tasks` - List all tasks
- `POST /tasks` - Create task
- `PUT /tasks/{id}` - Update task
- `DELETE /tasks/{id}` - Delete task (soft delete)

### Habits

- `GET /habits` - List all habits
- `POST /habits` - Create habit
- `PUT /habits/{id}` - Update habit
- `POST /habits/{id}/entries` - Record habit completion

### Lists

- `GET /lists` - List all lists
- `POST /lists` - Create list
- `GET /lists/{id}/items` - Get list items
- `POST /lists/{id}/items` - Add item to list

### Notes

- `GET /notes` - List all notes
- `POST /notes` - Create note
- `PUT /notes/{id}` - Update note
- `PUT /notes/{id}/pin` - Toggle pin status

### Sync

- `GET /sync/changes?since={cursor}` - Get changes since cursor
- `POST /sync/mutations` - Push local changes to server

**Full API documentation:** http://localhost:8000/docs (when backend is running)

---

## Production Deployment

### Backend Deployment (Koyeb)

1. Sign up at https://www.koyeb.com
2. Create new service → Deploy from GitHub
3. Add environment variables (DATABASE_URL, JWT_SECRET, etc.)
4. Deploy
5. Update `client/src/config.ts` with production URL

### Database (Neon/Supabase)

Already production-ready if using cloud databases.

### Client Distribution

**Android:**
1. Generate release keystore
2. Update `android/app/build.gradle` with release signing config
3. Build APK: `cd android && ./gradlew assembleRelease`
4. Publish to Google Play Store

**iOS:**
1. Configure signing in Xcode
2. Archive and upload to App Store Connect
3. Submit for review

---

## Features Implemented

- ✅ **Tasks** - Todo items with categories, due dates, and reminders
- ✅ **Task Categories** - Organize tasks (Work 💼, Personal 🏠, Shopping 🛒)
- ✅ **Habits** - Daily habit tracking with streaks
- ✅ **Lists** - Custom lists with checkable items
- ✅ **Notes** - Note-taking with pinning and colors
- ✅ **Home Dashboard** - Overview of tasks, habits, and notes
- ✅ **Offline-First** - Works without internet, syncs when online
- ✅ **Sync Engine** - Bidirectional sync with conflict resolution
- ✅ **Notifications** - Local notifications for task/habit reminders
- ✅ **Google Authentication** - Secure OAuth login
- ✅ **Settings** - Theme, notification preferences, start page

---

## Support

For issues or questions:
- Check this SETUP.md guide
- Review [CLAUDE.md](CLAUDE.md) for architecture details
- Check backend API docs at http://localhost:8000/docs
- Review React Native troubleshooting: https://reactnative.dev/docs/troubleshooting

---

## Tech Stack

**Backend:**
- FastAPI (Python web framework)
- PostgreSQL (Database)
- SQLModel + Alembic (ORM + migrations)
- psycopg3 (PostgreSQL driver)
- Google Auth + JWT (Authentication)

**Client:**
- React Native 0.83.1
- TypeScript
- React Navigation (Routing)
- SQLite (Local storage)
- Notifee (Notifications)
- Google Sign-In SDK
- Axios (HTTP client)

**Deployment:**
- Backend: Koyeb, Google Cloud Run, or Vercel
- Database: Neon, Supabase, or self-hosted PostgreSQL
- Client: Google Play Store, Apple App Store

---

**Last Updated:** December 2025
**Version:** 1.0.0
