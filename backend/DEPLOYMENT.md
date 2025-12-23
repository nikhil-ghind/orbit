# Orbit Backend Deployment Guide

## Prerequisites

1. **Neon PostgreSQL Database**
   - Sign up at https://neon.tech
   - Create a new project
   - Copy your connection string

2. **Google OAuth Credentials**
   - Go to https://console.cloud.google.com
   - Create a new project (or use existing)
   - Enable Google+ API
   - Create OAuth 2.0 credentials
   - Copy your Client ID

3. **Koyeb Account** (for deployment)
   - Sign up at https://koyeb.com
   - Free tier includes one web service

## Local Development

### 1. Setup Environment

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate

# macOS/Linux
source venv/bin/activate

pip install -r requirements.txt
```

### 2. Configure Environment Variables

Edit `.env` file:

```env
DATABASE_URL=postgresql://user:password@host/database  # Your Neon connection string
JWT_SECRET=your-random-secret-key-min-32-chars
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
```

### 3. Run Migrations

```bash
alembic upgrade head
```

### 4. Start Development Server

```bash
uvicorn app.main:app --reload
```

API will be available at:
- http://localhost:8000
- Docs: http://localhost:8000/docs

## Deployment to Koyeb

### Option 1: Deploy from GitHub (Recommended)

1. **Push code to GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/your-username/orbit-backend.git
   git push -u origin main
   ```

2. **Create Koyeb App**
   - Go to Koyeb dashboard
   - Click "Create Service"
   - Select "GitHub" as source
   - Authorize GitHub and select your repository
   - Select branch: `main`
   - Koyeb will auto-detect Dockerfile

3. **Configure Environment Variables**
   In Koyeb service settings, add:
   - `DATABASE_URL`: Your Neon connection string
   - `JWT_SECRET`: Random secret (use: `openssl rand -hex 32`)
   - `GOOGLE_CLIENT_ID`: Your Google OAuth client ID
   - `ENVIRONMENT`: `production`

4. **Deploy**
   - Click "Deploy"
   - Wait for build and deployment
   - Your API will be live at: `https://your-app.koyeb.app`

### Option 2: Docker Build

1. **Build Docker image**
   ```bash
   docker build -t orbit-backend .
   ```

2. **Run locally with Docker**
   ```bash
   docker run -p 8000:8000 \
     -e DATABASE_URL="your-neon-url" \
     -e JWT_SECRET="your-secret" \
     -e GOOGLE_CLIENT_ID="your-client-id" \
     orbit-backend
   ```

3. **Push to Docker Hub (optional)**
   ```bash
   docker tag orbit-backend your-dockerhub-username/orbit-backend
   docker push your-dockerhub-username/orbit-backend
   ```

## Post-Deployment

### 1. Verify Health

```bash
curl https://your-app.koyeb.app/health
```

Should return: `{"status":"healthy"}`

### 2. Test Authentication

Use your deployed URL in your mobile app or Postman:
- POST https://your-app.koyeb.app/auth/google

### 3. Update CORS Origins

If deploying client to a different domain, update `.env`:
```env
CORS_ORIGINS=https://your-frontend.com,http://localhost:8081
```

## Database Migrations

### Create New Migration

After modifying models in `app/db/models.py`:

```bash
alembic revision --autogenerate -m "description of changes"
alembic upgrade head
```

### Production Migration

Migrations run automatically on container start via Dockerfile CMD:
```dockerfile
CMD alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port 8000
```

## Monitoring

### View Logs (Koyeb)
- Go to Koyeb dashboard
- Select your service
- Click "Logs" tab

### Health Checks
Koyeb automatically monitors `/health` endpoint

## Troubleshooting

### Database Connection Fails
- Verify DATABASE_URL is correct
- Check Neon dashboard for connection limits
- Ensure SSL mode is included: `?sslmode=require`

### Migrations Not Running
- Check Koyeb logs for Alembic errors
- Manually run: `alembic current` to check migration state

### CORS Errors
- Update CORS_ORIGINS in environment variables
- Include protocol (http/https) in origins

## API Endpoints

### Authentication
- `POST /auth/google` - Authenticate with Google

### Tasks
- `GET /tasks` - List tasks
- `POST /tasks` - Create task
- `PATCH /tasks/{id}` - Update task
- `DELETE /tasks/{id}` - Delete task

### Habits
- `GET /habits` - List habits
- `POST /habits` - Create habit
- `GET /habits/{id}/entries` - Get habit entries
- `POST /habits/{id}/entries` - Create/update entry

### Lists
- `GET /lists` - List all lists
- `POST /lists` - Create list
- `GET /lists/{id}/items` - Get list items
- `POST /lists/{id}/items` - Create item

### Notes
- `GET /notes` - List notes
- `POST /notes` - Create note
- `GET /notes?pinned=true` - Get pinned notes

### Settings
- `GET /settings` - Get user settings
- `PATCH /settings` - Update settings

### Sync
- `GET /sync/changes?since={cursor}` - Get delta changes
- `POST /sync/mutations` - Apply batch mutations

## Security Notes

1. **JWT Secret**: Use a strong random key (min 32 characters)
2. **Environment Variables**: Never commit `.env` to git
3. **Database**: Enable SSL for Postgres connections
4. **CORS**: Only allow necessary origins
5. **Rate Limiting**: Consider adding rate limiting middleware for production

## Cost Optimization

### Neon Free Tier
- 0.5 GB storage
- 100 CU-hours/month
- Sufficient for development and small user base

### Koyeb Free Tier
- 512MB RAM
- 0.1 vCPU
- 2GB SSD
- One free web service

Both tiers are generous for initial development and testing!
