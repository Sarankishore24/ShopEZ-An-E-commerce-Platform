# ShopEZ - Full-Stack E-Commerce Platform

A production-grade, full-stack e-commerce platform built with React, Vite, Node.js, Express, and MongoDB.

## Features

- **Modern UI**: Stunning, responsive design with Tailwind CSS, Framer Motion animations, and dark mode support.
- **Robust Backend**: Node.js & Express REST API with MongoDB/Mongoose.
- **Authentication**: JWT-based authentication with refresh tokens and Google OAuth 2.0 integration.
- **E-Commerce Flow**: Comprehensive product catalog, dynamic filtering, real-time cart management, and multi-step checkout.
- **Role-Based Access**: Dedicated portals for Customers, Sellers, and Administrators.
- **Payments & Invoicing**: Ready for Stripe/Razorpay integration with automated PDF invoice generation.
- **Order Tracking**: Detailed order lifecycle tracking from placement to delivery.
- **Reviews & Ratings**: Verified purchase reviews and automated rating calculations.

## Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Zustand, React Query, React Hook Form, Zod, Recharts, Framer Motion.
- **Backend**: Node.js, Express, MongoDB, Mongoose, Passport.js, Cloudinary (for image uploads), JWT, Multer.

## Getting Started

### Prerequisites

- Node.js (v18+)
- MongoDB (Running locally or MongoDB Atlas URI)

### Environment Configuration

1. Copy the `.env.example` file in the `server` directory to `.env`.
2. Update the environment variables, especially:
   - `MONGO_URI`: Your MongoDB connection string.
   - `JWT_SECRET` and `JWT_REFRESH_SECRET`: Secure random strings.
   - Cloudinary credentials (for image uploads).
   - Mailer credentials (SMTP) for sending emails (OTP, password reset).
   - Google OAuth credentials (if you want to enable Google Login).

### Installation & Setup

1. **Install Dependencies**
   ```bash
   # Install server dependencies
   cd server
   npm install

   # Install client dependencies
   cd ../client
   npm install
   ```

2. **Seed the Database** (Optional but recommended)
   This will populate the database with sample products, categories, coupons, and test users.
   ```bash
   cd server
   npm run seed
   ```
   *Test Credentials:*
   - Admin: `admin@shopez.com` / `Admin@123`
   - Seller: `seller@shopez.com` / `Seller@123`
   - Customer: `customer1@shopez.com` / `Customer@123`

### Running the Application

You will need two terminal windows:

**Terminal 1 (Backend)**
```bash
cd server
npm run dev
```
*(Server will start on http://localhost:5000)*

**Terminal 2 (Frontend)**
```bash
cd client
npm run dev
```
*(Frontend will start on http://localhost:5173)*

## Deployment

- **Backend**: Can be deployed on platforms like Render, Heroku, or Railway. Ensure all environment variables are properly set in the deployment dashboard.
- **Frontend**: Easily deployable on Vercel, Netlify, or Cloudflare Pages. Set the `VITE_API_URL` environment variable to point to your deployed backend URL.

## Architecture

- `client/src/api`: Centralized Axios instances with interceptors for token refresh.
- `client/src/store`: Zustand stores for global state (Auth, Cart, Theme).
- `client/src/pages`: Main application views.
- `server/src/models`: Mongoose schemas.
- `server/src/controllers`: Business logic for API endpoints.
- `server/src/routes`: API route definitions.
- `server/src/middleware`: Custom middleware for auth, error handling, etc.

## UI/UX Highlights

- Dynamic search with real-time suggestions.
- Smooth page transitions and micro-animations using Framer Motion.
- Fully responsive design optimized for mobile and desktop.
- Slide-over cart drawer with persistent guest cart syncing upon login.
- Comprehensive dashboard charts for sellers and admins using Recharts.
