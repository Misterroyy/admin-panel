# Admin Panel Backend - Quick Start Guide

## Prerequisites
- Node.js installed
- MySQL server running
- Database `gullybazar` exists with proper tables

## Setup Steps

### 1. Install Dependencies
```bash
cd d:\gullybazarlatest\admin-panel\server
npm install
```

### 2. Configure Environment
The `.env` file is already configured with:
```
PORT=3004
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=Mister@1235
DB_NAME=gullybazar
JWT_SECRET=admin-secret-key-2024
```

### 3. Start the Server

**Development Mode (with auto-reload):**
```bash
npm run dev
```

**Production Mode:**
```bash
npm start
```

### 4. Verify Server is Running

The server should display:
```
✅ Database connected successfully
🔧 Admin Panel Server running on port 3004
📊 Dashboard: http://localhost:3004/api/v1/admin/dashboard
🔐 Login: http://localhost:3004/api/v1/admin/login
🌍 Cities API: http://localhost:3004/api/v1/admin/cities
📍 Locations API: http://localhost:3004/api/v1/admin/locations
```

### 5. Test API Endpoints

**Health Check:**
```bash
curl http://localhost:3004/health
```

**Get Cities (requires authentication):**
```bash
curl http://localhost:3004/api/v1/admin/cities \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Get Locations (requires authentication):**
```bash
curl http://localhost:3004/api/v1/admin/locations \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Troubleshooting

### Database Connection Error
If you see a database connection error:
1. Verify MySQL is running
2. Check database credentials in `.env`
3. Ensure `gullybazar` database exists
4. Verify user has proper permissions

### Port Already in Use
If port 3004 is already in use:
1. Change `PORT` in `.env` to another port (e.g., 3005)
2. Update frontend API URLs to match new port

### Module Not Found
If you see "Cannot find module" errors:
```bash
npm install
```

## Frontend Integration

The admin-panel frontend is already configured to use this backend:
- Base URL: `http://localhost:3004/api/v1/admin`
- Cities API: `/cities`
- Locations API: `/locations`

The header dropdown will automatically fetch cities and locations from these endpoints.

## API Endpoints Available

### Public Routes
- `POST /api/v1/admin/login` - Admin login

### Protected Routes (require JWT token)
- `GET /api/v1/admin/verify` - Verify token
- `GET /api/v1/admin/dashboard` - Dashboard stats
- `GET /api/v1/admin/cities` - Get all cities
- `POST /api/v1/admin/cities` - Create city
- `PUT /api/v1/admin/cities/:id` - Update city
- `DELETE /api/v1/admin/cities/:id` - Delete city
- `GET /api/v1/admin/locations` - Get locations (filter by `city_id` param)
- `POST /api/v1/admin/locations` - Create location
- `PUT /api/v1/admin/locations/:id` - Update location
- `DELETE /api/v1/admin/locations/:id` - Delete location
- And many more...

## Database Tables Used

### cities
- `id`, `name`, `description`, `created_at`, `updated_at`

### locations
- `id`, `name`, `description`, `city_id`, `latitude`, `longitude`, `radius_km`, `created_at`, `updated_at`

## Next Steps

1. Start the backend server: `npm run dev`
2. Start the frontend: `cd ../` then `npm run dev`
3. Login to admin panel
4. Check header - city and location dropdowns should appear
5. Select a city to see locations for that city
