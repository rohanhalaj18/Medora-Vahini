# Medora-Vahin

A healthcare management web application with a Node.js/Express backend, a FastAPI-powered AI assistant service, and a static frontend. The project supports patient records, symptom tracking, referrals, hospital management, chat, alerts, and AI-powered medical analysis.

## Repository Structure

- `backend/`
  - Express server and REST API
  - MongoDB integration
  - Auth, patient, symptom, report, referral, hospital, sync, alert, chat, sharing, and AI routes
  - Cloudinary file uploads, Twilio SMS, email service, and QR code generation
- `frontend/`
  - Static HTML/CSS/JavaScript pages
  - User interfaces for login, dashboard, records, patients, hospitals, referrals, alerts, and chat
- `ai-service/`
  - FastAPI service for AI analysis, chat, and summary generation
  - Uses Google Generative AI (Gemini) SDK
  - Provides patient data analysis and clinical summary endpoints

## Prerequisites

- Node.js and npm
- Python 3.11+ (or compatible Python 3.x)
- MongoDB database
- Google Generative AI API key
- Optional: `ngrok` or local network access for mobile/remote frontend testing

## Backend Setup

1. Navigate to the backend folder:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in `backend/` with the following variables:
   ```env
   PORT=5000
   MONGO_URI=your_mongodb_connection_string
   JWT_SECRET=your_jwt_secret
   CLOUDINARY_CLOUD_NAME=...
   CLOUDINARY_API_KEY=...
   CLOUDINARY_API_SECRET=...
   TWILIO_ACCOUNT_SID=...
   TWILIO_AUTH_TOKEN=...
   TWILIO_PHONE_NUMBER=...
   EMAIL_USER=...
   EMAIL_PASS=...
   ```
   Adjust values for your environment and features in use.

4. Start the backend server:
   ```bash
   npm run start
   ```

   By default, the backend listens on `process.env.PORT` and serves the frontend statically under `/frontend`.

## AI Service Setup

1. Navigate to the AI service folder:
   ```bash
   cd ai-service
   ```

2. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```

3. Create a `.env` file in `ai-service/` with:
   ```env
   GEMINI_API_KEY=your_google_generative_ai_api_key
   ```

4. Run the AI service:
   ```bash
   uvicorn app:app --reload --host 0.0.0.0 --port 8000
   ```

## Frontend Usage

The frontend is static and is served from `backend/` at the `/frontend` route.

- Open `http://localhost:5000/` to be redirected to the login page
- Or open `http://localhost:5000/frontend/login.html`

If the frontend is loaded directly from file system, ensure the backend API is running and CORS is enabled.

## Environment Variables Summary

### Backend

- `PORT`
- `MONGO_URI`
- `JWT_SECRET`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `TWILIO_ACCOUNT_SID`
- `TWILIO_AUTH_TOKEN`
- `TWILIO_PHONE_NUMBER`
- `EMAIL_USER`
- `EMAIL_PASS`

### AI Service

- `GEMINI_API_KEY`

## Available Services

- Authentication and user management
- Patient records and medical history
- Symptoms, reports, referrals, hospital listings
- Alerts and chat messaging
- AI-driven patient analysis and summarization
- PDF-ready health summary generation

## Notes

- The backend statically serves the frontend directory via `/frontend`.
- The AI service includes endpoints for `/analyze`, `/chat`, `/summarize`, and clearing chat sessions.
- The AI model uses Google Generative AI and must be configured with valid credentials.

## Recommended Start Order

1. Start MongoDB
2. Start backend: `cd backend && npm run start`
3. Start AI service: `cd ai-service && uvicorn app:app --reload --host 0.0.0.0 --port 8000`
4. Open `http://localhost:5000/`
