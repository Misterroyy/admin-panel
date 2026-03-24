# Admin Panel Backend Server

Backend API server for GullyBazar Admin Panel.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables:
Create a `.env` file with:
```
PORT=3004
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=gullybazar
JWT_SECRET=admin-secret-key-2024
```

3. Start the server:
```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

## API Endpoints

### Authentication
- `POST /api/v1/admin/login` - Admin login
- `GET /api/v1/admin/verify` - Verify JWT token

### Dashboard
- `GET /api/v1/admin/dashboard` - Get dashboard statistics

### Users
- `GET /api/v1/admin/users` - Get all users (with pagination)
- `POST /api/v1/admin/users` - Create new user
- `PUT /api/v1/admin/users/:id` - Update user
- `DELETE /api/v1/admin/users/:id` - Delete user

### Products
- `GET /api/v1/admin/products` - Get all products (with pagination)
- `PUT /api/v1/admin/products/:id` - Update product
- `DELETE /api/v1/admin/products/:id` - Delete product

### Orders
- `GET /api/v1/admin/orders` - Get all orders (with pagination)
- `PUT /api/v1/admin/orders/:id/status` - Update order status

### Businesses
- `GET /api/v1/admin/businesses` - Get all businesses (with pagination)

### Locations & Cities
- `GET /api/v1/admin/cities` - Get all cities
- `POST /api/v1/admin/cities` - Create city
- `PUT /api/v1/admin/cities/:id` - Update city
- `DELETE /api/v1/admin/cities/:id` - Delete city
- `GET /api/v1/admin/locations` - Get all locations
- `POST /api/v1/admin/locations` - Create location
- `PUT /api/v1/admin/locations/:id` - Update location
- `DELETE /api/v1/admin/locations/:id` - Delete location

### Categories
- `GET /api/v1/admin/categories` - Get all categories (with pagination)
- `POST /api/v1/admin/categories` - Create category
- `PUT /api/v1/admin/categories/:id` - Update category
- `DELETE /api/v1/admin/categories/:id` - Delete category

### Banners
- `GET /api/v1/admin/banners` - Get all banners
- `POST /api/v1/admin/banners` - Create banner
- `PUT /api/v1/admin/banners/:id` - Update banner
- `DELETE /api/v1/admin/banners/:id` - Delete banner

## Authentication

All endpoints except `/login` require JWT authentication. Include the token in the Authorization header:

```
Authorization: Bearer <token>
```

## Default Port

Server runs on port **3004** by default.
