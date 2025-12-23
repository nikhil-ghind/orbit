# Orbit - Productivity App

A powerful offline-first productivity application combining tasks, habits, lists, and notes with real-time sync capabilities and smart reminders.

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)

## 📱 Overview

Orbit is a comprehensive productivity solution designed for modern users who need their data accessible anywhere, anytime. With a robust offline-first architecture and intelligent sync engine, your tasks, habits, and notes are always at your fingertips.

### Key Features

- **📝 Tasks Management** - Create, organize, and track tasks with categories, due dates, and reminders
- **🎯 Habit Tracking** - Build daily habits with customizable schedules and active days
- **📋 Lists** - Create custom lists for groceries, to-dos, or anything you need to track
- **📓 Notes** - Capture ideas with rich text notes, pinning, and color coding
- **🔄 Offline-First Sync** - Work offline, sync seamlessly when online
- **⏰ Smart Reminders** - Set one-time or recurring notifications for tasks and habits
- **📅 Active Days** - Schedule habits for specific days (weekdays, weekends, custom)
- **🔐 Secure Authentication** - Google OAuth integration
- **🌐 Cross-Platform** - React Native for iOS and Android

## 🏗️ Architecture

### Tech Stack

**Frontend (Client)**
- React Native 0.83.1 with TypeScript
- React Navigation for routing
- SQLite for local persistence
- Notifee for local notifications
- Google Sign-In SDK for authentication
- Axios for API communication

**Backend (API)**
- FastAPI (Python) for REST API
- PostgreSQL (Neon/Supabase) as system of record
- SQLModel + Alembic for ORM and migrations
- JWT for session management
- Google OAuth for authentication

### System Design

```
┌─────────────────┐
│  React Native   │
│     Client      │
│   (SQLite DB)   │
└────────┬────────┘
         │
    Sync Engine
    (Offline-First)
         │
┌────────▼────────┐
│   FastAPI       │
│   Backend       │
└────────┬────────┘
         │
┌────────▼────────┐
│   PostgreSQL    │
│  (Neon/Supabase)│
└─────────────────┘
```

### Offline-First Sync

The app implements a sophisticated sync engine with three main components:

1. **OutboxProcessor** - Pushes local changes to the server
2. **DeltaPuller** - Pulls server changes since last cursor
3. **Applier** - Applies server changes with conflict resolution

**Conflict Resolution:** Last-write-wins based on `updated_at` timestamps.

## 🚀 Getting Started

### Prerequisites

- **Python 3.10+** with pip
- **Node.js 20+** with npm
- **PostgreSQL 14+** (or Neon/Supabase account)
- **Android Studio** (for Android development)
- **Xcode 14+** (for iOS development, macOS only)

### Quick Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd orbit
   ```

2. **Backend Setup**
   ```bash
   cd backend
   python -m venv venv
   source venv/bin/activate  # Windows: venv\Scripts\activate
   pip install -r requirements.txt
   cp .env.example .env
   # Edit .env with your database URL and secrets
   alembic upgrade head
   uvicorn app.main:app --reload
   ```

3. **Client Setup**
   ```bash
   cd client
   npm install
   # Edit src/config.ts with your API URL and Google Client ID
   npm run android  # or npm run ios
   ```

For detailed setup instructions, see [SETUP.md](SETUP.md)

## 📚 Documentation

- **[SETUP.md](SETUP.md)** - Complete setup and installation guide
- **[CLAUDE.md](CLAUDE.md)** - Architecture and development guidelines
- **[backend/README.md](backend/README.md)** - Backend API documentation
- **[client/README.md](client/README.md)** - Client app documentation

## 🗂️ Project Structure

```
orbit/
├── backend/              # FastAPI backend
│   ├── app/
│   │   ├── auth/        # Authentication & JWT
│   │   ├── controllers/ # API endpoints
│   │   ├── db/          # Models & migrations
│   │   └── main.py      # App entry point
│   ├── alembic/         # Database migrations
│   └── requirements.txt
│
├── client/              # React Native app
│   ├── src/
│   │   ├── components/  # Reusable UI components
│   │   ├── screens/     # App screens
│   │   ├── services/    # API, DB, Sync, Notifications
│   │   ├── context/     # React contexts
│   │   └── types/       # TypeScript types
│   ├── android/         # Android native code
│   ├── ios/             # iOS native code
│   └── package.json
│
├── .gitignore
├── README.md            # This file
├── SETUP.md             # Setup guide
└── CLAUDE.md            # Architecture docs
```

## 🎯 Core Features

### Tasks

- ✅ Create tasks with title, description, and category
- ✅ Set due dates and reminder times
- ✅ Mark tasks as complete/incomplete
- ✅ Organize with custom categories (Work, Personal, Shopping, etc.)
- ✅ One-time notifications at specified date/time

### Habits

- ✅ Track daily habits with completion status
- ✅ Set daily reminder times
- ✅ Configure active days (all days, weekdays, weekends, custom)
- ✅ View completion history and streaks
- ✅ Recurring notifications on active days only

### Lists

- ✅ Create custom lists for any purpose
- ✅ Add/remove items with checkboxes
- ✅ Reorder items with drag-and-drop
- ✅ Color-code lists for easy identification

### Notes

- ✅ Create rich text notes
- ✅ Pin important notes to the top
- ✅ Color-code notes
- ✅ Search and filter notes
- ✅ Markdown support (planned)

### Sync & Offline

- ✅ Full offline functionality
- ✅ Automatic sync on app start and network reconnect
- ✅ Manual "Sync Now" option
- ✅ Conflict resolution (last-write-wins)
- ✅ Cursor-based delta sync for efficiency

### Notifications

- ✅ Local device notifications (no server required)
- ✅ Task reminders at specific date/time
- ✅ Habit reminders recurring on active days
- ✅ Notification permission management
- ✅ Reconciliation after sync

## 🔧 Configuration

### Backend Environment Variables

Create `backend/.env`:

```bash
# Database
DATABASE_URL=postgresql://user:password@host:port/database

# JWT
JWT_SECRET=your-secret-key
JWT_ALGORITHM=HS256
JWT_EXPIRATION_HOURS=720

# Google OAuth
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com

# Environment
ENVIRONMENT=development

# CORS
CORS_ORIGINS=http://localhost:3000,http://localhost:8081
```

### Client Configuration

Edit `client/src/config.ts`:

```typescript
export const API_URL = __DEV__
  ? 'http://10.0.2.2:8000'  // Android emulator
  : 'https://your-app.koyeb.app';  // Production

export const GOOGLE_WEB_CLIENT_ID = 'YOUR_CLIENT_ID.apps.googleusercontent.com';
```

## 🧪 Testing

```bash
# Backend tests
cd backend
pytest

# Client tests
cd client
npm test
```

## 📦 Deployment

### Backend (Koyeb)

1. Create account at https://koyeb.com
2. Deploy from GitHub repository
3. Set environment variables
4. Deploy service

### Database (Neon)

1. Create account at https://neon.tech
2. Create new project
3. Copy connection string to `DATABASE_URL`

### Client (App Stores)

**Android:**
```bash
cd client/android
./gradlew assembleRelease
# Upload to Google Play Store
```

**iOS:**
```bash
# Open in Xcode
cd client/ios
open OrbitClient.xcworkspace
# Archive and upload to App Store Connect
```

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- FastAPI for the excellent Python web framework
- React Native for cross-platform mobile development
- Notifee for local notifications
- Neon for serverless PostgreSQL

## 📞 Support

For issues, questions, or feature requests:
- Open an issue on GitHub
- Check existing documentation
- Review SETUP.md for common problems

## 🗺️ Roadmap

- [ ] Dark mode support
- [ ] Markdown support in notes
- [ ] Export data (JSON, CSV)
- [ ] Calendar view for tasks
- [ ] Habit analytics and heatmaps
- [ ] Collaboration features
- [ ] Web app version
- [ ] Desktop apps (Electron)

---

Made with ❤️ by the Orbit Team
