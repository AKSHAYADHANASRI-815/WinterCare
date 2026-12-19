# WinterCare — AI-Powered Winter Assistance Platform

A full-stack starter application for coordinating winter-essential requests, donations, and community assistance.

## Features
- Register and sign in (JWT authentication)
- Submit requests for blankets, warm clothes, food, and other winter essentials
- Create donation listings
- View and manage requests/donations
- Admin dashboard with summary statistics and request status updates
- AI-assisted request categorization and priority suggestions:
  - Uses Amazon Bedrock when configured
  - Falls back to a transparent local rules-based classifier when Bedrock is not configured
- Optional Amazon S3 image upload for donation photos
- SQLite database for easy local setup

> This is a complete runnable portfolio/demo project. Before using it with real people, add production-grade security, privacy controls, moderation, backups, rate limits, and verified NGO workflows. Do not use demo credentials in production.

## Tech stack
- Frontend: React + Vite
- Backend: Python + FastAPI + SQLAlchemy
- Database: SQLite (local); can be adapted to RDS/DynamoDB
- AWS: Amazon Bedrock (optional AI categorization), Amazon S3 (optional image storage)
- Authentication: JWT + bcrypt password hashing

## Requirements
- Windows 10/11
- Python 3.10+
- Node.js 20+
- VS Code (recommended)

## Run locally (Windows)

### 1. Backend
Open a terminal in the `backend` folder:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload
```

Backend: http://127.0.0.1:8000  
API docs: http://127.0.0.1:8000/docs

If PowerShell blocks activation, run:
```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
```

### 2. Frontend
Open a second terminal in the `frontend` folder:

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

Frontend: http://localhost:5173

## Demo admin
On first startup, the backend may create a local demo administrator account. Use only credentials configured for your local environment, and change the password before any public deployment.
Change this password before any public deployment. The demo admin account is only for local evaluation.

## AWS setup (optional)

The app runs locally without AWS. To enable AWS features:

### Amazon Bedrock
1. In the AWS Console, choose a supported Bedrock model in your region and request model access if required.
2. Create an IAM identity/role with only the required `bedrock:InvokeModel` permission for that model.
3. Configure AWS credentials using an AWS profile or environment variables. Never commit credentials.
4. In `backend/.env`, set:
   - `AWS_REGION=ap-south-1` (or a region where your chosen model is available)
   - `BEDROCK_MODEL_ID=your-enabled-model-id`
5. Restart the backend.

Bedrock is used to categorize requests and suggest urgency. If unavailable, the app uses its local classifier.

### Amazon S3
1. Create a private S3 bucket in your chosen region.
2. Configure an IAM role/user with least-privilege `s3:PutObject` permission for that bucket.
3. Set `S3_BUCKET_NAME` and `AWS_REGION` in `backend/.env`.
4. The app uploads donation images to S3 when a bucket is configured. If not configured, image URLs can be omitted.

Do not make the bucket public. For a production app, use presigned URLs and a dedicated upload flow.

### AWS cost and safety
AWS services may incur charges. Check current pricing and free-tier eligibility, set a budget alert, and delete unused resources. Do not upload sensitive personal information or identity documents.

## API overview
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/requests`
- `POST /api/requests`
- `PATCH /api/requests/{id}/status` (admin)
- `GET /api/donations`
- `POST /api/donations`
- `GET /api/dashboard/stats`
- `GET /api/health`

## Project structure
```text
WinterCare/
  backend/
    app/
      main.py
      models.py
      schemas.py
      auth.py
      services.py
      database.py
    requirements.txt
    .env.example
  frontend/
    src/
      App.jsx
      main.jsx
      api.js
      styles.css
    index.html
    package.json
    .env.example
```

## Suggested demo flow
1. Sign in with the demo admin account.
2. Show the dashboard and sample community requests.
3. Register a second user in another browser/private window.
4. Submit a request for a blanket or warm clothes.
5. Show AI category/priority suggestions.
6. Add a donation listing.
7. Return to admin and update a request status.

## Priority Detection Improvements

The local rules-based classifier identifies potentially urgent winter-assistance requests using keywords and phrases related to vulnerable people and severe weather conditions, including:
- Infants, babies, elderly people, and small children
- Homelessness and lack of shelter
- Severe cold weather and lack of warm clothing
- Medical needs and emergency situations

Requests matching these conditions receive a **High priority suggestion** for human review. These suggestions are not final decisions and must be verified by an admin or community coordinator.

Amazon Bedrock integration is optional and is not enabled in the current local demo.

## Important notes
- The built-in classifier is a fallback, not a substitute for human assessment.
- AI urgency labels are suggestions only. Admins must review them.
- Do not expose the backend or admin demo account publicly without hardening it.

## Architecture Diagram

![WinterCare Architecture](8d327d11-436d-4f80-8c7c-bc522aa2668c.png)
