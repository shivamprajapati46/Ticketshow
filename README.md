# 🎟️ TicketShow – Full-Stack Movie Ticket Booking Platform

TicketShow is a full-stack movie ticket booking application built with **React + Vite + Tailwind CSS** on the frontend (`client/`) and **NestJS + MongoDB + Stripe** on the backend (`server/`). It supports movie discovery, interactive tiered seat selection, Stripe checkout & webhooks, cryptographically signed QR entry passes, AI-summarized audience reviews, personalized recommendations, in-app & email notifications, and an admin analytics dashboard.

Live: https://ticketshow-eight.vercel.app/

---

## 🚀 Features

### 🎬 Movie Discovery & Experience
- **Home & Browsing:** Hero showcase, Featured movies, **For You** personalized row, Trailers (`react-player`), and Experience sections.
- **Now Playing, Releases & Upcoming:** Browse active shows (`/releases`), search movies (`GET /shows/search`), and explore upcoming TMDB releases (`/upcoming`).
- **Movie Details:** View synopsis, cast, genres, runtime, trailers, showtimes by date, and toggle **Favorites**.
- **Theme Support:** Built-in light/dark mode toggle.

### 🪑 Interactive Seat Selection & Tiered Pricing
- **Real-Time Availability:** Live occupied-seat fetching (`GET /bookings/seats/:showId`) to prevent double-booking.
- **3 Seat Tiers:**
  - **Silver** (Rows `A–C`): `1.0x` base price
  - **Gold** (Rows `D–G`): `1.3x` base price
  - **Platinum** (Rows `H–J`): `1.6x` base price
  - Admins can also configure custom `tierPrices` per show (with a minimum ticket price of ₹60 to satisfy Stripe minimums).

### 💳 Stripe Payments & Booking Lifecycle
- **Checkout & Verification:** Creates Stripe Checkout sessions (`POST /bookings/create`) and verifies payment status (`POST /bookings/verify-payment`).
- **Idempotent Webhooks:** Handles `checkout.session.completed`, `checkout.session.expired`, and `payment_intent.succeeded` (`POST /stripe/webhook`).
- **Booking Management:** View past and upcoming bookings (`/my-bookings`) and cancel unpaid bookings (`DELETE /bookings/:bookingId`).

### 🎫 Digital Entry Pass (QR Code) & Check-In
- **Tamper-Proof Entry Codes:** Generates HMAC-SHA256 signed codes (`TSHOW1.<bookingId>.<signature>`) rendered as scannable QR codes (`qrcode.react`) on the user's Entry Pass.
- **Admin Check-In:** Venue staff/admins can validate and check in tickets via `POST /bookings/check-in`.

### ⭐ Audience Reviews & AI Summaries
- **Verified Reviews:** Users can rate and review movies they have booked (`POST /reviews`).
- **"Audiences Say" AI Summary:** Summarizes audience sentiment, liked highlights, and common complaints (`GET /reviews/movie/:movieId/summary`) using **Google Gemini** (`gemini-3.5-flash-lite` by default), with automatic fallback to a built-in heuristic digest when `GEMINI_API_KEY` is not configured or rate-limited.

### 🎯 Personalized Recommendations
- **Taste Profile:** Learns from preferred genres (`PUT /recommendations/genres`), paid bookings, favorites, and search history (`POST /recommendations/search`) to rank now-showing and upcoming movies (`GET /recommendations`).

### 🔔 Notifications & Email Confirmations
- **In-App Notification Center:** Unread badge, mark-as-read / mark-all-as-read (`GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`), and automatic post-show review prompts.
- **Email Confirmations:** Sends HTML booking confirmation emails via Nodemailer (`SMTP_*`).

### 🔐 Authentication & Security
- **JWT + Refresh Cookies:** Email/password registration and login with short-lived JWT access tokens and HTTP-only refresh token cookies (`/auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/me`).
- **Google OAuth 2.0:** Sign in with Google (`/auth/google`, `/auth/google/callback`, `/oauth-success`).
- **Protection:** Role-based `AuthGuard` & `AdminGuard`, DTO validation (`class-validator`), global rate limiting (`@nestjs/throttler`, 120 req/min), and HTTP request logging.

### 🧑‍💼 Admin Dashboard (`/admin`)
- **Analytics:** Revenue, total bookings, booked vs. remaining seat capacity, and breakdowns filterable by movie and date range (`GET /admin/analytics`, `GET /admin/dashboard`).
- **Show Management:** Import now-playing movies from TMDB (`GET /shows/now-playing`), schedule multi-date/time shows with tier pricing (`POST /shows/add`), and inspect all shows (`GET /admin/all-shows`) and bookings (`GET /admin/all-bookings`).

### 🩺 Operations & Performance
- **Caching:** Global in-memory caching (`@nestjs/cache-manager`).
- **Health Check:** MongoDB ping indicator at `GET /health` (`@nestjs/terminus`).
- **Deployment Ready:** Includes `vercel.json` configurations for both `client/` and `server/`.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 6, Tailwind CSS v4, React Router v7, Axios, Lucide React, React Hot Toast, QRCode.react, React Player |
| **Backend** | NestJS 11, TypeScript, Express, Mongoose, Zod, Class Validator |
| **Database** | MongoDB |
| **Auth** | JWT (`jsonwebtoken`), `bcryptjs`, Google OAuth 2.0, HTTP-only Cookies |
| **Payments** | Stripe Checkout & Webhooks |
| **AI & External APIs** | Google Gemini Interactions API, TMDB API, Nodemailer (SMTP) |

---

## 📁 Project Structure

```text
Ticketshow/
├── client/                 # React + Vite frontend
│   ├── src/
│   │   ├── components/     # UI components (Navbar, EntryPass, AuthModal, AudienceReviews, etc.)
│   │   ├── context/        # AppContext (auth, theme, global state)
│   │   ├── lib/            # Seat tiers, currency, date/time formatters, booking alerts
│   │   └── pages/          # Home, Movies, MovieDetails, SeatLayout, MyBookings, Admin/*
│   └── vercel.json
├── server/                 # NestJS backend
│   ├── src/
│   │   ├── admin/          # Dashboard & analytics
│   │   ├── auth/           # JWT, refresh cookies, Google OAuth
│   │   ├── bookings/       # Booking lifecycle, QR entry codes, check-in
│   │   ├── health/         # Terminus MongoDB health check
│   │   ├── mail/           # Nodemailer confirmation emails
│   │   ├── notifications/  # In-app notifications
│   │   ├── payments/       # Stripe webhook controller & service
│   │   ├── recommendations/# Taste profile & personalized recommendations
│   │   ├── reviews/        # Reviews & Gemini AI / heuristic summarizer
│   │   ├── shows/          # Movies, shows & TMDB integration
│   │   ├── upcoming/       # Upcoming TMDB movies
│   │   └── users/          # User bookings & favorites
│   └── vercel.json
└── README.md
```

---

## 📦 Installation & Local Setup

### 1️⃣ Clone the repository
```bash
git clone https://github.com/Shivamprajapati844505/TicketShow.git
cd TicketShow
```

### 2️⃣ Backend Setup (`server/`)
```bash
cd server
npm install
```

Create a `server/.env` file with the following variables:

```env
# Server & Database
PORT=3000
NODE_ENV=development
MONGO_URI=your_mongodb_connection_string
CLIENT_URL=http://localhost:5173

# Auth & Security
JWT_SECRET=your_jwt_access_secret
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=your_jwt_refresh_secret
JWT_REFRESH_EXPIRES_IN=7d
TICKET_QR_SECRET=your_qr_hmac_secret

# Default Admin (optional seeding)
ADMIN_NAME=Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your_admin_password

# Google OAuth 2.0
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_CALLBACK_URL=http://localhost:3000/auth/google/callback

# Stripe
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret

# TMDB
TMDB_API_KEY=your_tmdb_bearer_token

# AI Review Summaries (optional - falls back to built-in digest if omitted)
GEMINI_API_KEY=your_gemini_api_key
REVIEW_SUMMARY_MODEL=gemini-3.5-flash-lite

# Email (optional - Nodemailer SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_smtp_email
SMTP_PASS=your_smtp_app_password
SMTP_FROM=your_sender_email
```

Start the backend server:
```bash
npm run start:dev
```

### 3️⃣ Frontend Setup (`client/`)
Open a new terminal:
```bash
cd client
npm install
```

Create a `client/.env` file:
```env
VITE_CURRENCY="$"
VITE_BASE_URL=http://localhost:3000
VITE_TMDB_IMAGE_BASE_URL=https://image.tmdb.org/t/p/original
```

Start the frontend dev server:
```bash
npm run dev
```

---

## 🔌 Key API Endpoints

| Module | Endpoints |
| :--- | :--- |
| **Auth** | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me`, `GET /auth/google`, `GET /auth/google/callback` |
| **Shows & Movies** | `GET /shows/all`, `GET /shows/search?q=`, `GET /shows/:movieId`, `GET /movies/upcoming`, `GET /shows/now-playing` *(Admin)*, `POST /shows/add` *(Admin)* |
| **Bookings & Check-in** | `POST /bookings/create`, `POST /bookings/verify-payment`, `DELETE /bookings/:bookingId`, `GET /bookings/seats/:showId`, `POST /bookings/check-in` *(Admin)* |
| **Payments** | `POST /stripe/webhook` |
| **Users** | `GET /users/bookings`, `GET /users/favorites`, `POST /users/update-favorite` |
| **Reviews** | `POST /reviews`, `GET /reviews/mine`, `GET /reviews/movie/:movieId`, `GET /reviews/movie/:movieId/summary` |
| **Recommendations** | `GET /recommendations`, `PUT /recommendations/genres`, `POST /recommendations/search` |
| **Notifications** | `GET /notifications`, `PATCH /notifications/read-all`, `PATCH /notifications/:id/read` |
| **Admin** | `GET /admin/is-admin`, `GET /admin/dashboard`, `GET /admin/analytics`, `GET /admin/all-shows`, `GET /admin/all-bookings` |
| **Health** | `GET /health` |

---

## 🤝 Contributing
```bash
git checkout -b feature/YourFeature
git commit -m "Added YourFeature"
git push origin feature/YourFeature
```

## 📧 Contact
- **Email:** shivamprajapati.code@gmail.com
- **Portfolio:** https://shivam-portfolio-njqd.onrender.com
