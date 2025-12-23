# Orbit Backend API

FastAPI-based REST API for the Orbit productivity application with PostgreSQL database and JWT authentication.

## 🏗️ Tech Stack

- **FastAPI** - Modern, fast Python web framework
- **PostgreSQL** - Production database (Neon/Supabase recommended)
- **SQLModel** - SQL database ORM with Pydantic models
- **Alembic** - Database migration tool
- **psycopg3** - PostgreSQL driver
- **Google Auth** - OAuth 2.0 ID token verification
- **JWT** - JSON Web Tokens for sessions

## 📦 Installation

### Prerequisites

- Python 3.10 or higher
- PostgreSQL 14+ (or Neon/Supabase account)
- pip package manager

### Setup Steps

1. **Create virtual environment**
   ```bash
   python -m venv venv

   # Windows
   venv\Scripts\activate

   # macOS/Linux
   source venv/bin/activate
   ```

2. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

3. **Configure environment**
   ```bash
   cp .env.example .env
   # Edit .env with your settings
   ```

4. **Run migrations**
   ```bash
   alembic upgrade head
   ```

5. **Start server**
   ```bash
   uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   ```

## ⚙️ Configuration

### Environment Variables

Create a `.env` file with the following variables:

```bash
# Database Configuration
DATABASE_URL=postgresql://user:password@host:port/database

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this
JWT_ALGORITHM=HS256
JWT_EXPIRATION_HOURS=720  # 30 days

# Google OAuth
GOOGLE_CLIENT_ID=123456789-abcdefgh.apps.googleusercontent.com

# Environment
ENVIRONMENT=development

# CORS Origins
CORS_ORIGINS=http://localhost:3000,http://localhost:8081
```

### Generate Secure JWT Secret

```bash
# Using Python
python -c "import secrets; print(secrets.token_urlsafe(32))"

# Using OpenSSL
openssl rand -base64 32
```

## 📊 Database Schema

### Core Entities

All entities share common fields:
- `id` (UUID, primary key)
- `user_id` (UUID, foreign key to users)
- `created_at` (timestamp, default: now)
- `updated_at` (timestamp, auto-updated)
- `deleted_at` (timestamp, nullable - soft deletes)

### Tables

#### users
- `id` - UUID primary key
- `google_sub` - Google OAuth subject (unique)
- `email` - User email
- `name` - Display name
- `picture_url` - Profile picture URL
- `created_at` - Account creation timestamp
- `updated_at` - Last update timestamp

#### task_categories
- `id` - UUID primary key
- `user_id` - Owner user ID
- `name` - Category name (e.g., "Work", "Personal")
- `color` - Hex color code
- `icon` - Emoji or icon identifier
- `created_at`, `updated_at`, `deleted_at`

#### tasks
- `id` - UUID primary key
- `user_id` - Owner user ID
- `category_id` - Foreign key to task_categories
- `title` - Task title
- `description` - Task description (optional)
- `due_date` - Due date timestamp (optional)
- `reminder_time` - Reminder timestamp (optional)
- `completed_at` - Completion timestamp (optional)
- `sort_order` - Manual sort order (optional)
- `created_at`, `updated_at`, `deleted_at`

#### habits
- `id` - UUID primary key
- `user_id` - Owner user ID
- `name` - Habit name
- `description` - Habit description (optional)
- `reminder_time` - Daily reminder time (optional)
- `active_days` - Comma-separated days "0,1,2,3,4,5,6" (0=Sunday)
- `color` - Hex color code
- `icon` - Emoji or icon identifier
- `created_at`, `updated_at`, `deleted_at`

#### habit_entries
- `id` - UUID primary key
- `user_id` - Owner user ID
- `habit_id` - Foreign key to habits
- `entry_date` - Date of entry
- `completed` - Boolean completion status
- `notes` - Entry notes (optional)
- `created_at`, `updated_at`, `deleted_at`

#### lists
- `id` - UUID primary key
- `user_id` - Owner user ID
- `name` - List name
- `description` - List description (optional)
- `color` - Hex color code
- `icon` - Emoji or icon identifier
- `created_at`, `updated_at`, `deleted_at`

#### list_items
- `id` - UUID primary key
- `user_id` - Owner user ID
- `list_id` - Foreign key to lists
- `content` - Item text
- `checked` - Boolean checked status
- `sort_order` - Manual sort order (optional)
- `created_at`, `updated_at`, `deleted_at`

#### notes
- `id` - UUID primary key
- `user_id` - Owner user ID
- `title` - Note title
- `content` - Note content (optional)
- `pinned` - Boolean pin status
- `color` - Hex color code
- `created_at`, `updated_at`, `deleted_at`

#### user_settings
- `id` - UUID primary key
- `user_id` - Owner user ID (unique)
- `theme` - Theme preference (system/light/dark)
- `notifications_enabled` - Boolean notification toggle
- `start_page` - Default start page
- `task_ordering` - Task sort preference
- `completed_tasks_placement` - Where to show completed tasks
- `created_at`, `updated_at`

## 🔐 Authentication

### Flow

1. Client obtains Google ID token via Google Sign-In
2. Client sends token to `POST /auth/google`
3. Backend verifies token with Google
4. Backend creates/updates user record
5. Backend issues JWT token
6. Client includes JWT in `Authorization: Bearer <token>` header

### Endpoints

#### POST /auth/google

Authenticate with Google ID token and receive JWT.

**Request:**
```json
{
  "id_token": "google_id_token_string"
}
```

**Response:**
```json
{
  "access_token": "jwt_token_string",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "User Name",
    "picture_url": "https://..."
  }
}
```

## 📡 API Endpoints

### Health Check

#### GET /health

Check API health status.

**Response:**
```json
{
  "status": "healthy"
}
```

### Tasks

#### GET /tasks
Get all tasks for authenticated user.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
[
  {
    "id": "uuid",
    "user_id": "uuid",
    "category_id": "uuid",
    "title": "Task title",
    "description": "Task description",
    "due_date": "2025-12-25T10:00:00Z",
    "reminder_time": "2025-12-25T09:00:00Z",
    "completed_at": null,
    "sort_order": 0,
    "created_at": "2025-12-23T00:00:00Z",
    "updated_at": "2025-12-23T00:00:00Z",
    "deleted_at": null
  }
]
```

#### POST /tasks
Create a new task.

#### PUT /tasks/{id}
Update a task.

#### DELETE /tasks/{id}
Soft delete a task.

### Habits

#### GET /habits
Get all habits for authenticated user.

#### POST /habits
Create a new habit.

#### PUT /habits/{id}
Update a habit.

#### DELETE /habits/{id}
Soft delete a habit.

#### POST /habits/{id}/entries
Record habit completion.

### Lists

#### GET /lists
Get all lists for authenticated user.

#### POST /lists
Create a new list.

#### GET /lists/{id}/items
Get all items for a list.

#### POST /lists/{id}/items
Add item to list.

### Notes

#### GET /notes
Get all notes for authenticated user.

#### POST /notes
Create a new note.

#### PUT /notes/{id}
Update a note.

#### PUT /notes/{id}/pin
Toggle note pin status.

### Sync

#### GET /sync/changes?since={cursor}

Pull changes since cursor timestamp.

**Parameters:**
- `since` - ISO datetime string (optional)

**Response:**
```json
{
  "changes": {
    "tasks": [...],
    "habits": [...],
    "lists": [...],
    ...
  },
  "next_cursor": "2025-12-23T01:00:00Z"
}
```

#### POST /sync/mutations

Push local mutations to server.

**Request:**
```json
{
  "mutations": [
    {
      "entity": "tasks",
      "operation": "upsert",
      "id": "uuid",
      "data": {
        "title": "New task",
        ...
      },
      "updated_at": "2025-12-23T00:00:00Z"
    }
  ]
}
```

**Response:**
```json
{
  "results": [
    {
      "id": "uuid",
      "status": "accepted",
      "server_version": null
    }
  ],
  "next_cursor": "2025-12-23T01:00:00Z"
}
```

**Mutation statuses:**
- `accepted` - Change applied successfully
- `conflict` - Server has newer version
- `rejected` - Invalid data or error

## 🔄 Sync Engine

### Conflict Resolution

**Last-write-wins** strategy based on `updated_at` timestamps:

1. Compare `updated_at` from client with server
2. If client timestamp > server timestamp → accept change
3. If server timestamp >= client timestamp → reject, return server version
4. Client applies server version on conflict

### Soft Deletes

All entities use soft deletes via `deleted_at` column:
- DELETE operations set `deleted_at` timestamp
- Queries filter out records where `deleted_at IS NOT NULL`
- Sync includes deleted records for client cleanup

## 🗄️ Database Migrations

### Create New Migration

```bash
# Auto-generate from model changes
alembic revision --autogenerate -m "description"

# Edit generated file if needed
# File location: alembic/versions/xxx_description.py
```

### Apply Migrations

```bash
# Upgrade to latest
alembic upgrade head

# Upgrade one version
alembic upgrade +1

# Downgrade one version
alembic downgrade -1

# Downgrade all
alembic downgrade base
```

### Migration Status

```bash
# Show current version
alembic current

# Show migration history
alembic history
```

## 🧪 Testing

```bash
# Run all tests
pytest

# Run with coverage
pytest --cov=app

# Run specific test file
pytest tests/test_auth.py

# Run with verbose output
pytest -v
```

## 🐛 Debugging

### View SQL Queries

SQLAlchemy logs all queries when running with `--reload`.

### Interactive API Docs

Visit http://localhost:8000/docs for Swagger UI documentation.

### Database Connection

```bash
# Connect to PostgreSQL
psql "your_database_url"

# List tables
\dt

# View table structure
\d tasks

# Query data
SELECT * FROM users;
```

## 📝 Code Structure

```
backend/
├── alembic/                 # Database migrations
│   └── versions/           # Migration files
├── app/
│   ├── auth/               # Authentication
│   │   ├── google.py      # Google OAuth verification
│   │   ├── jwt.py         # JWT token handling
│   │   └── middleware.py  # Auth middleware
│   ├── controllers/        # API endpoints
│   │   ├── auth_controller.py
│   │   ├── tasks_controller.py
│   │   ├── habits_controller.py
│   │   ├── lists_controller.py
│   │   ├── notes_controller.py
│   │   └── sync_controller.py
│   ├── db/                 # Database
│   │   ├── database.py    # Connection & session
│   │   └── models.py      # SQLModel models
│   └── main.py            # App entry point
├── .env                    # Environment variables
├── .env.example           # Example env file
├── alembic.ini            # Alembic config
├── requirements.txt       # Python dependencies
└── README.md             # This file
```

## 🚀 Deployment

### Production Checklist

- [ ] Set secure `JWT_SECRET`
- [ ] Use production database (Neon/Supabase)
- [ ] Set `ENVIRONMENT=production`
- [ ] Configure proper `CORS_ORIGINS`
- [ ] Enable HTTPS
- [ ] Set up error monitoring
- [ ] Configure backup strategy
- [ ] Set up logging

### Koyeb Deployment

1. Create Koyeb account at https://koyeb.com
2. Connect GitHub repository
3. Configure environment variables
4. Set build command: `pip install -r requirements.txt`
5. Set run command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
6. Deploy

### Environment Variables for Production

```bash
DATABASE_URL=postgresql://...
JWT_SECRET=<generate-secure-secret>
JWT_ALGORITHM=HS256
JWT_EXPIRATION_HOURS=720
GOOGLE_CLIENT_ID=...
ENVIRONMENT=production
CORS_ORIGINS=https://your-app.com
```

## 📊 Performance

### Database Indexes

Key indexes are automatically created on:
- All `user_id` columns (for filtering)
- `google_sub` on users (for login)
- `habit_id` and `entry_date` on habit_entries

### Query Optimization

- All queries include `user_id` filter for row-level security
- Soft deletes use `WHERE deleted_at IS NULL`
- Sync queries use `updated_at > cursor` for efficiency

## 🔒 Security

### Best Practices

- ✅ All endpoints require authentication
- ✅ Row-level security via `user_id` filtering
- ✅ Google OAuth token verification
- ✅ JWT tokens with expiration
- ✅ CORS configuration
- ✅ SQL injection protection (SQLModel)
- ✅ Environment variable secrets

### Authentication Flow

1. Client gets Google ID token
2. Backend verifies with Google servers
3. Backend checks signature, issuer, audience, expiry
4. Backend creates/updates user record
5. Backend issues app JWT token
6. All subsequent requests include JWT

## 🛠️ Troubleshooting

### Database Connection Error

```bash
# Check DATABASE_URL format
postgresql://user:password@host:port/database

# Test connection
psql "your_database_url"
```

### Google Auth Error

```bash
# Verify GOOGLE_CLIENT_ID
# Check token is from correct Google Cloud project
# Ensure OAuth consent screen is configured
```

### Migration Error

```bash
# Reset database (CAUTION: destroys data)
alembic downgrade base
alembic upgrade head
```

## 📚 Additional Resources

- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [SQLModel Documentation](https://sqlmodel.tiangolo.com/)
- [Alembic Documentation](https://alembic.sqlalchemy.org/)
- [Google OAuth Documentation](https://developers.google.com/identity/protocols/oauth2)

---

For questions or issues, please refer to the main [README.md](../README.md) or open an issue on GitHub.
