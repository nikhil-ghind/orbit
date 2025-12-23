# Orbit Client - React Native App

Cross-platform mobile app for the Orbit productivity platform with offline-first sync and smart notifications.

## 🏗️ Tech Stack

- **React Native 0.83.1** - Cross-platform mobile framework
- **React 19.2.0** - UI library
- **TypeScript** - Type safety
- **React Navigation** - Navigation library
- **SQLite** - Local offline database (react-native-quick-sqlite)
- **Notifee** - Local notifications
- **Google Sign-In** - Authentication
- **Axios** - HTTP client
- **date-fns** - Date utilities

## 📦 Installation

### Prerequisites

- **Node.js 20+** with npm
- **React Native Development Environment** (see [React Native docs](https://reactnative.dev/docs/environment-setup))
- **Android Studio** with SDK 36 (for Android)
- **Xcode 14+** (for iOS, macOS only)
- **Java JDK 17** (for Android)

### Setup Steps

1. **Install dependencies**
   ```bash
   cd client
   npm install
   ```

2. **Configure Google OAuth**

   Edit `src/config.ts`:
   ```typescript
   export const GOOGLE_WEB_CLIENT_ID = 'YOUR_CLIENT_ID.apps.googleusercontent.com';
   ```

3. **Configure Backend URL**

   Edit `src/config.ts`:
   ```typescript
   export const API_URL = __DEV__
     ? 'http://10.0.2.2:8000'  // Android emulator
     : 'https://your-production-api.com';
   ```

4. **iOS Setup** (macOS only)
   ```bash
   cd ios
   pod install
   cd ..
   ```

5. **Android Setup**

   Get SHA-1 certificate for Google Sign-In:
   ```bash
   cd android
   ./gradlew signingReport
   # Copy SHA-1 and add to Google Cloud Console
   ```

## 🚀 Running the App

### Start Metro Bundler

```bash
npm start
```

### Run on Android

```bash
npm run android

# Or specify device
npx react-native run-android --deviceId=DEVICE_ID
```

### Run on iOS (macOS only)

```bash
npm run ios

# Or specify simulator
npx react-native run-ios --simulator="iPhone 15 Pro"
```

## 📱 App Structure

```
client/
├── src/
│   ├── navigation/           # Navigation setup
│   │   ├── RootNavigator.tsx # Root navigator
│   │   ├── AuthStack.tsx     # Auth screens
│   │   └── AppTabs.tsx       # Main tab navigation
│   │
│   ├── screens/              # App screens
│   │   ├── auth/             # Login, Splash
│   │   ├── home/             # Dashboard
│   │   ├── tasks/            # Tasks management
│   │   ├── habits/           # Habit tracking
│   │   ├── lists/            # List management
│   │   ├── notes/            # Note taking
│   │   └── settings/         # App settings
│   │
│   ├── components/           # Reusable components
│   │   ├── TaskCard.tsx
│   │   ├── TaskFormModal.tsx
│   │   ├── HabitCard.tsx
│   │   ├── HabitFormModal.tsx
│   │   ├── CategoryPicker.tsx
│   │   └── ...
│   │
│   ├── services/             # Business logic
│   │   ├── api/              # API client
│   │   │   ├── client.ts     # Axios instance
│   │   │   ├── auth.ts       # Auth endpoints
│   │   │   └── sync.ts       # Sync endpoints
│   │   │
│   │   ├── auth/             # Authentication
│   │   │   └── google.ts     # Google Sign-In
│   │   │
│   │   ├── db/               # SQLite operations
│   │   │   ├── database.ts   # DB connection
│   │   │   ├── schema.ts     # Table schemas
│   │   │   ├── tasks.ts      # Task queries
│   │   │   ├── habits.ts     # Habit queries
│   │   │   ├── lists.ts      # List queries
│   │   │   └── notes.ts      # Note queries
│   │   │
│   │   ├── sync/             # Sync engine
│   │   │   ├── SyncCoordinator.ts # Orchestrates sync
│   │   │   ├── OutboxProcessor.ts # Pushes changes
│   │   │   └── DeltaPuller.ts     # Pulls changes
│   │   │
│   │   └── notifications/    # Notifications
│   │       └── NotificationService.ts
│   │
│   ├── context/              # React contexts
│   │   ├── AuthContext.tsx   # Auth state
│   │   └── SyncContext.tsx   # Sync state
│   │
│   ├── types/                # TypeScript types
│   │   ├── entities.ts       # Entity types
│   │   └── api.ts           # API types
│   │
│   └── config.ts             # App configuration
│
├── android/                  # Android native code
├── ios/                      # iOS native code
├── package.json
└── App.tsx                   # App entry point
```

## ✨ Features

### Authentication

- ✅ Google Sign-In integration
- ✅ JWT token management
- ✅ Automatic token refresh
- ✅ Secure session storage

### Tasks

- ✅ Create, edit, delete tasks
- ✅ Task categories (Work, Personal, Shopping, etc.)
- ✅ Due dates
- ✅ One-time reminders (date + time)
- ✅ Mark as complete/incomplete
- ✅ Sort and filter
- ✅ Offline support

### Habits

- ✅ Create, edit, delete habits
- ✅ Daily check-in for completion
- ✅ Recurring notifications
- ✅ Active days configuration (weekdays, weekends, custom)
- ✅ Completion history
- ✅ Offline support

### Lists

- ✅ Create, edit, delete lists
- ✅ Add/remove items
- ✅ Check/uncheck items
- ✅ Color-coded lists
- ✅ Offline support

### Notes

- ✅ Create, edit, delete notes
- ✅ Pin important notes
- ✅ Color-code notes
- ✅ Search functionality
- ✅ Offline support

### Sync Engine

- ✅ Offline-first architecture
- ✅ Local SQLite database
- ✅ Outbox for pending mutations
- ✅ Cursor-based delta sync
- ✅ Conflict resolution (last-write-wins)
- ✅ Automatic sync on app start
- ✅ Manual "Sync Now" option
- ✅ Network reconnect detection

### Notifications

- ✅ Local device notifications (Notifee)
- ✅ Task reminders at specific date/time
- ✅ Habit reminders recurring on active days
- ✅ Permission management
- ✅ Notification reconciliation after sync

### Settings

- ✅ Theme preferences (system/light/dark)
- ✅ Notification toggle
- ✅ Start page selection
- ✅ Task ordering preferences
- ✅ Sync status display
- ✅ Account information

## 🗄️ Local Database

### SQLite Schema

The app uses SQLite for local persistence. All tables mirror the backend schema:

```sql
-- Main tables
tasks
task_categories
habits
habit_entries
lists
list_items
notes
user_settings

-- Sync tables
outbox           -- Pending mutations
sync_cursor      -- Last sync timestamp
```

### Database Operations

```typescript
// Example: Get all tasks
import { getTasks } from './services/db/tasks';
const tasks = getTasks(userId);

// Example: Create task
import { createTask } from './services/db/tasks';
const task = createTask({
  user_id: userId,
  title: 'New task',
  due_date: '2025-12-25T10:00:00Z',
  reminder_time: '2025-12-25T09:00:00Z',
});
```

## 🔄 Sync Architecture

### How It Works

1. **Offline Actions** - All user actions work offline and write to local SQLite
2. **Outbox** - Changes are queued in `outbox` table
3. **Push** - OutboxProcessor pushes queued changes to server
4. **Pull** - DeltaPuller fetches server changes since last cursor
5. **Apply** - Changes are applied to local DB with conflict resolution
6. **Reconcile** - Notifications are rescheduled for updated tasks/habits

### Conflict Resolution

**Last-write-wins** based on `updated_at` timestamps:
- If client timestamp > server → keep client change
- If server timestamp >= client → accept server version
- Conflicts are resolved automatically

### Sync Triggers

- App startup
- Network reconnection
- Manual "Sync Now" button
- After creating/updating entities

## 🔔 Notifications

### Task Reminders

- One-time notifications at specific date/time
- Scheduled using Notifee's timestamp trigger
- Cancelled when task is completed or deleted
- Rescheduled if task is uncompleted

### Habit Reminders

- Recurring notifications on active days
- Daily reminder at specified time
- Only fires on selected days (Mon-Fri, weekends, custom)
- Automatically rescheduled after completion
- Cancelled when habit is deleted

### Permission Handling

```typescript
// Request permission
await NotificationService.initialize();

// Check if enabled
const enabled = await NotificationService.areNotificationsEnabled();

// Schedule notification
await NotificationService.scheduleTaskNotification(task);
await NotificationService.scheduleHabitNotification(habit);
```

## 🎨 Theming & Styling

- Inline StyleSheet styling
- Consistent color palette
- Platform-specific adaptations (iOS/Android)
- Safe area handling

## 🧪 Testing

```bash
# Run tests
npm test

# Run with coverage
npm test -- --coverage

# Run specific test
npm test -- TaskCard.test.tsx
```

## 🐛 Debugging

### View Logs

```bash
# Android
npx react-native log-android

# iOS
npx react-native log-ios
```

### React Native Debugger

1. Shake device or press `Cmd+M` (Mac) / `Ctrl+M` (Windows)
2. Select "Debug"
3. Open Chrome DevTools at `localhost:8081/debugger-ui`

### Inspect SQLite Database

**Android:**
```bash
# Pull database file
adb pull /data/data/com.orbitclient/databases/orbit.db

# Or use ADB shell
adb shell "run-as com.orbitclient sqlite3 /data/data/com.orbitclient/databases/orbit.db 'SELECT * FROM tasks;'"
```

**iOS:**
- Use Simulator's file system
- Database location: `~/Library/Developer/CoreSimulator/Devices/{UUID}/...`

### Network Debugging

Use React Native Debugger or Flipper to inspect network requests:
- View API calls
- Check request/response payloads
- Monitor sync operations

## 🛠️ Troubleshooting

### Metro Bundler Issues

```bash
# Reset cache
npm start -- --reset-cache

# Clear watchman
watchman watch-del-all
```

### Android Build Issues

```bash
# Clean build
cd android
./gradlew clean
cd ..

# Rebuild
npm run android
```

### Google Sign-In Errors

1. **Verify GOOGLE_WEB_CLIENT_ID** in `src/config.ts`
2. **Check SHA-1 certificate** is added to Google Cloud Console
3. **Ensure OAuth consent screen** is configured
4. **Test users** are added (if in testing mode)

### Cannot Connect to Backend

- **Android emulator**: Use `10.0.2.2:8000` instead of `localhost:8000`
- **iOS simulator**: Use `localhost:8000`
- **Physical device**: Use computer's IP address (e.g., `192.168.1.100:8000`)
- **Check backend**: `curl http://localhost:8000/health`

### Notifications Not Showing

- **Android 13+**: Grant notification permission in Settings
- **Check initialization**: `NotificationService.initialize()` in `App.tsx`
- **Verify permissions**: Check `AndroidManifest.xml` / `Info.plist`
- **Test notification**: Create task with future reminder time

### SQLite Errors

```bash
# Android: Clear app data
adb shell pm clear com.orbitclient

# iOS: Delete and reinstall app
```

## 🚀 Building for Production

### Android Release Build

1. **Generate keystore**
   ```bash
   keytool -genkeypair -v -storetype PKCS12 -keystore my-release-key.keystore -alias my-key-alias -keyalg RSA -keysize 2048 -validity 10000
   ```

2. **Configure signing** in `android/app/build.gradle`

3. **Build APK**
   ```bash
   cd android
   ./gradlew assembleRelease
   ```

4. **Build AAB** (for Play Store)
   ```bash
   ./gradlew bundleRelease
   ```

### iOS Release Build

1. **Open Xcode**
   ```bash
   cd ios
   open OrbitClient.xcworkspace
   ```

2. **Configure signing** in Xcode project settings

3. **Archive**
   - Product → Archive
   - Upload to App Store Connect

## 📚 Additional Resources

- [React Native Documentation](https://reactnative.dev/)
- [React Navigation](https://reactnavigation.org/)
- [Notifee Documentation](https://notifee.app/)
- [react-native-quick-sqlite](https://github.com/ospfranco/react-native-quick-sqlite)
- [Google Sign-In for React Native](https://github.com/react-native-google-signin/google-signin)

## 🔗 Related Documentation

- [Main README](../README.md) - Project overview
- [SETUP.md](../SETUP.md) - Complete setup guide
- [Backend README](../backend/README.md) - API documentation
- [CLAUDE.md](../CLAUDE.md) - Architecture details

---

For questions or issues, please refer to the main [README.md](../README.md) or open an issue on GitHub.
