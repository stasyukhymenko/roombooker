# RoomBooker

RoomBooker is a simple diploma web project for booking rooms with planning and access control. Regular users can browse rooms, create booking requests, view their own bookings, and cancel them. Administrators can manage rooms, users, and all bookings.

## Technology Stack

- Frontend: React, JavaScript, HTML, CSS, Vite
- Backend: Node.js, Express.js
- Database: MongoDB
- ODM: Mongoose
- Authentication: JWT
- Password hashing: bcrypt
- Image storage: Supabase Storage
- API style: REST API

## Project Structure

```text
room-booker/
  client/
    src/
      components/
      pages/
      services/
      utils/
      App.jsx
      main.jsx
  server/
    config/
    controllers/
    middleware/
    models/
    routes/
    utils/
    server.js
  README.md
```

## Backend Setup

```bash
cd server
npm install
cp .env.example .env
npm run dev
```

The API runs on `http://localhost:5001` by default.

## Frontend Setup

```bash
cd client
npm install
npm run dev
```

The React app runs on `http://localhost:5173` by default.

## Environment Example

Backend `server/.env`:

```env
PORT=5001
MONGO_URI=mongodb://localhost:27017/room-booker
JWT_SECRET=change_this_secret
ADMIN_PASSWORD=
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
SUPABASE_BUCKET=room-images
CLIENT_URL=http://localhost:5173
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your_gmail@gmail.com
EMAIL_PASS=your_google_app_password
EMAIL_FROM_NAME=RoomBooker
EMAIL_FROM=your_gmail@gmail.com
```

Frontend `client/.env`:

```env
VITE_API_URL=http://localhost:5001/api
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_SUPABASE_BUCKET=room-images
```

Do not commit real secrets. Keep `JWT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, and `EMAIL_PASS` private in the real `server/.env` file. Never put service keys or email passwords into `client/.env`.

## Admin Account

Set `ADMIN_PASSWORD` in `server/.env` to a unique password of at least 8 characters. Then run the seed script from the project root.

```bash
cd server
npm run seed:admin
```

The default email is `admin@roombooker.local`. You can set `ADMIN_EMAIL` and `ADMIN_NAME` in `server/.env` before running the script. The script leaves existing accounts unchanged.

## Room Images with Supabase

Room images are uploaded from the admin room form to Supabase Storage. MongoDB stores only the public image URLs in the room document.

In Supabase:

- create a Storage bucket named `room-images`;
- make the bucket public for simple demo access;
- add an insert policy for the bucket so the frontend anon key can upload images;
- copy the project URL and anon key into `client/.env`;
- copy the project URL, service role key, and bucket name into `server/.env` so the backend can delete room photos when a room is deleted;
- restart the frontend dev server after changing `client/.env`.
- restart the backend dev server after changing `server/.env`.

## User Roles

- `user`: can register, login, browse rooms, view room details, create booking requests, view own bookings, and cancel own bookings.
- `admin`: can do everything a regular user can do, plus create/edit/delete rooms, view all bookings, change booking statuses, and view all users.

Backend middleware checks JWT authentication and admin role permissions. The frontend only hides admin navigation for convenience; the backend is the source of truth.

## Main API Endpoints

Auth:

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/verify-email`
- `POST /api/auth/resend-verification`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`
- `GET /api/auth/me`
- `PUT /api/auth/me`
- `PUT /api/auth/me/password`

Rooms:

- `GET /api/rooms`
- `GET /api/rooms/:id`
- `POST /api/rooms` - admin only
- `PUT /api/rooms/:id` - admin only
- `DELETE /api/rooms/:id` - admin only

Bookings:

- `GET /api/bookings/my` - current user's bookings
- `GET /api/bookings` - admin only
- `GET /api/bookings/room/:roomId/availability?month=YYYY-MM` - busy dates and intervals for a room
- `POST /api/bookings`
- `PUT /api/bookings/:id/cancel`
- `PUT /api/bookings/:id/status` - admin only

Users:

- `GET /api/users` - admin only

## Password and Profile Management

Registration requires a password of at least 8 characters and a matching repeated password.

Authenticated users can update their own `name` and `email`, and can change their password by entering the current password plus a new repeated password.

## Email Notifications

RoomBooker can send transactional emails through Gmail SMTP:

- email verification after registration;
- password reset link;
- booking request confirmation for the user;
- new booking request notification for room managers;
- booking status notification after approval, rejection, or cancellation.
- cancellation notifications when a user cancels a booking, a manager cancels it, or a room is deleted.

If email variables are missing, the backend does not crash. It prints development links in the terminal so the project can still be demonstrated locally.

## Booking Availability Algorithm

RoomBooker blocks conflicting active bookings for the same room. A booking is active when its status is `pending` or `approved`.

The conflict condition is:

```js
newStart < existingEnd && newEnd > existingStart
```

Bookings with status `cancelled` or `rejected` do not block new bookings.

The backend also validates that:

- start time is earlier than end time;
- the room exists;
- the authenticated user exists;
- only the booking owner can cancel their own booking;
- only admins can manage rooms, users, and all bookings.

## Future Improvements

- Add week/day timeline view for more precise time-slot planning.
- Add pagination and filters for large booking lists.
- Add automated tests for controllers and booking conflict rules.
