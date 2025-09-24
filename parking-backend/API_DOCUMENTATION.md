# Parking Backend API Documentation

## Overview
This is a comprehensive parking management system backend with user authentication, booking management, real-time updates, and admin functionality.

## Base URL
```
http://localhost:4000
```

## Authentication
The API uses JWT (JSON Web Tokens) for authentication. Include the token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

## Rate Limiting
- General endpoints: 100 requests per 15 minutes per IP
- Authentication endpoints: 5 requests per 15 minutes per IP
- Booking endpoints: 10 requests per minute per IP

## API Endpoints

### Authentication

#### POST /signup
Register a new user.
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "securepassword"
}
```

#### POST /login
Authenticate user and get tokens.
```json
{
  "email": "john@example.com",
  "password": "securepassword"
}
```

#### POST /refresh-token
Refresh access token using refresh token.
```json
{
  "refreshToken": "your_refresh_token"
}
```

#### POST /confirm-email
Confirm user email with token.
```json
{
  "token": "confirmation_token"
}
```

### User Management

#### PUT /update-role
Update user role (requires authentication).
```json
{
  "role": "owner" // "user", "owner", or "admin"
}
```

### Parking Lots

#### GET /parking-lots
Get all active parking lots (requires authentication).

#### GET /parking-lots/:id
Get specific parking lot details (requires authentication).

#### POST /parking-lots
Create new parking lot (requires authentication).
```json
{
  "name": "Downtown Parking",
  "location": "123 Main St",
  "total_spaces": 50,
  "price_per_hour": 5.00,
  "image": "image_url",
  "photos": ["photo1_url", "photo2_url"]
}
```

#### PATCH /parking-lots/:id/spaces
Update available spaces (admin only).
```json
{
  "available_spaces": 25
}
```

### Bookings

#### POST /bookings
Create a new booking.
```json
{
  "parking_lot_id": 1,
  "start_time": "2024-01-15T10:00:00.000Z",
  "end_time": "2024-01-15T14:00:00.000Z"
}
```

#### GET /bookings/user
Get current user's bookings.
Query parameters:
- `status`: Filter by status (active, completed, cancelled)

#### GET /bookings/user/stats
Get user's booking statistics.

#### GET /bookings/search
Search user's bookings.
Query parameters:
- `start_date`: Filter from date
- `end_date`: Filter to date
- `status`: Filter by status
- `parking_lot_id`: Filter by parking lot

#### GET /bookings/:id
Get specific booking details.

#### PUT /bookings/:id
Update booking times.
```json
{
  "start_time": "2024-01-15T11:00:00.000Z",
  "end_time": "2024-01-15T15:00:00.000Z"
}
```

#### DELETE /bookings/:id
Cancel a booking.

#### GET /bookings/parking-lot/:parking_lot_id
Get all bookings for a parking lot (admin only).
Query parameters:
- `status`: Filter by status
- `date`: Filter by date (YYYY-MM-DD)

### Admin Booking Management

#### GET /bookings/admin/all
Get all bookings with pagination (admin only).
Query parameters:
- `status`: Filter by status
- `date`: Filter by date
- `parking_lot_id`: Filter by parking lot
- `limit`: Number of results (default: 50)
- `offset`: Pagination offset (default: 0)

#### PATCH /bookings/admin/:id/status
Update booking status (admin only).
```json
{
  "status": "completed" // "active", "completed", or "cancelled"
}
```

### Other Routes

#### GET /admin/*
Admin-specific routes (admin role required).

#### POST /payments/*
Payment processing routes (authenticated users).

#### GET /notifications/*
User notification routes (authenticated users).

#### GET /realtime/*
Real-time update routes (authenticated users).

#### GET /profiles/*
User profile management routes (authenticated users).

#### GET /owners/*
Parking owner management routes (authenticated users).

#### GET /map/*
GPS mapping and directions routes.

## Response Format

### Success Response
```json
{
  "success": true,
  "data": { ... }
}
```

### Error Response
```json
{
  "success": false,
  "error": "Error message",
  "details": "Additional error details"
}
```

## Status Codes
- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `409` - Conflict
- `429` - Too Many Requests
- `500` - Internal Server Error

## Real-time Features
The API includes WebSocket support for real-time updates:
- Booking status changes
- Parking lot availability updates
- Notifications

## Security Features
- JWT authentication with refresh tokens
- Rate limiting
- CORS protection
- Input validation
- Error handling middleware
- Role-based access control

## Environment Variables
```
PORT=4000
JWT_SECRET=your_jwt_secret
FRONTEND_URL=http://localhost:3000
NODE_ENV=development
```

## Database Schema
The system uses Supabase with the following main tables:
- `users` - User accounts and roles
- `parking_lots` - Parking lot information
- `bookings` - Booking records
- `payments` - Payment transactions
- `notifications` - User notifications
- `user_profiles` - Extended user information