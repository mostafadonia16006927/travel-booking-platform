# ✈️ TravelPlatform

A full-stack travel booking platform that allows users to search and book flights and hotels through a single application. The platform includes secure authentication, online payments, booking management, notifications, and administrative tools.

## 📌 Project Overview

TravelPlatform is designed to simplify the travel booking experience by bringing flight and hotel reservations together in one place.

Users can explore available hotels and flights, manage their reservations, make payments, and receive notifications about important account and booking activities.

The system also provides administrative and provider dashboards for managing platform operations.

## ✨ Features

### 👤 User Features
- User registration and login.
- Secure authentication using JWT.
- User profile management.
- Search for available hotels by destination and dates.
- Filter and sort hotel search results.
- View hotel details, amenities, ratings, and prices.
- Search and book flights.
- Manage hotel and flight reservations.
- Cancel eligible bookings.
- View booking history.
- Receive notifications about account and booking activities.

### 🏨 Hotel Management
- Hotel listings and details.
- Hotel availability search.
- Room availability management.
- Hotel pricing and ratings.
- Hotel booking and cancellation.
- Cancellation and refund policies.

### ✈️ Flight Management
- Flight search and availability.
- Flight booking management.
- Booking confirmation.
- Flight cancellation and refund handling.

### 💳 Payment System
- Stripe payment integration.
- Payment processing and verification.
- Payment status tracking.
- Refund processing.
- Payment records associated with bookings.

### 🔔 Notification System
- Account suspension notifications.
- Account reactivation notifications.
- Booking notifications.
- Notification history.
- Mark individual notifications as read.
- Mark all notifications as read.
- Unread notification counter and frontend popup alerts.

### 🛠️ Admin & Provider Features
- Administrative dashboard.
- User management.
- Account suspension and reactivation.
- Hotel and airline provider management.
- Booking and platform management.

## 🧰 Technologies Used

### Frontend
- Next.js
- React
- TypeScript
- Tailwind CSS
- Axios

### Backend
- NestJS
- Node.js
- TypeScript
- MongoDB
- Mongoose
- JWT Authentication
- Stripe API

### Development Tools
- Git & GitHub
- Swagger API Documentation
- Visual Studio Code
- Postman

## 🏗️ System Architecture

The application follows a frontend/backend architecture.

```text
                 USER
                  |
                  v
          NEXT.JS FRONTEND
          React + TypeScript
                  |
                  | REST API
                  v
            NESTJS BACKEND
                  |
        +---------+---------+
        |         |         |
        v         v         v
      AUTH     BOOKINGS   NOTIFICATIONS
        |         |         |
        v         v         v
     MongoDB   MongoDB    MongoDB
                  |
                  v
             STRIPE API
              Payments
```

## 📂 Project Structure

```text
TravelPlatform/
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   ├── context/
│   │   ├── api/
│   │   └── ...
│   └── package.json
│
├── backend/
│   ├── src/
│   │   ├── modules/
│   │   ├── common/
│   │   └── ...
│   └── package.json
│
└── README.md
```

*Folder names may vary depending on the final repository structure.*

## ⚙️ Installation & Setup

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd TravelPlatform
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in the backend directory and configure the required environment variables.

Example:

```env
PORT=3000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
STRIPE_SECRET_KEY=your_stripe_secret_key
```

Run the backend:

```bash
npm run start:dev
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env.local` file:

```env
NEXT_PUBLIC_API_URL=your_backend_api_url
```

Run the frontend:

```bash
npm run dev
```

### 4. Access the Application

Frontend:

```text
http://localhost:3001
```

Backend:

```text
http://localhost:3000
```

Swagger API documentation (if enabled):

```text
http://localhost:3000/api
```

*Update the ports and environment variable names to match your actual configuration.*

## 🔐 Security

- JWT-based authentication.
- Protected API endpoints.
- Role-based access control.
- Environment variables for sensitive credentials.
- Payment processing through Stripe.
- Server-side validation of booking operations.

## 👥 User Roles

The platform supports different roles:

| Role | Responsibility |
|---|---|
| User | Search and book hotels and flights |
| Admin | Manage users and platform operations |
| Airline Moderator | Manage airline-related operations |
| Hotel Moderator | Manage hotel-related operations |

## 💳 Payment Flow

1. User selects a flight or hotel.
2. User creates a booking.
3. The backend initiates payment through Stripe.
4. Stripe processes the payment.
5. The backend verifies the payment result.
6. The booking is confirmed after successful payment.
7. The user receives a notification.

## 🔔 Notification Flow

1. An event occurs, such as account suspension or booking creation.
2. The backend generates a notification.
3. The notification is stored in MongoDB.
4. The frontend retrieves notifications through the API.
5. Unread notifications are displayed in the navigation bar.
6. New notifications can appear as popup alerts.

## 🚀 Future Improvements

- Real-time notifications using WebSockets.
- Improved hotel image galleries.
- Enhanced flight and hotel filtering.
- More advanced analytics for administrators.
- Additional payment and booking options.

## 📄 License

This project was developed as an academic software engineering project.

---

**TravelPlatform — Making travel booking easier, faster, and more convenient.**
