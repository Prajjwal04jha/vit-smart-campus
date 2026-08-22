# VIT Smart Campus

An AI-powered campus issue reporting and management system designed specifically for **VIT Bhopal University**.

The purpose of this project is to provide students and other campus users with a simple way to report infrastructure and service-related problems such as:

- Wi-Fi/network failures
- Broken lights
- Water leakage
- Potholes and damaged roads
- Electrical problems
- Hostel maintenance problems
- Sanitation issues
- Damaged classroom infrastructure
- Other campus-related issues

The system is intended to work only within the VIT Bhopal campus.

---

# 1. Project Objective

Traditional complaint systems generally require users to manually select categories, departments, priorities, and other information.

The long-term goal of VIT Smart Campus is to use AI to automate parts of this process.

The planned workflow is:

```text
Student
   ↓
Report Issue
   ↓
FastAPI Backend
   ↓
AI Processing
   ├── Complaint Classification
   ├── Duplicate Detection
   ├── Priority Detection
   └── Department Routing
   ↓
Supabase / PostgreSQL
   ↓
Admin Dashboard
   ↓
Issue Resolution
```

The project will initially be developed as a simple working complaint management system.

AI capabilities will then be added incrementally.

---

# 2. Current Development Stage

Current version: **Early Backend Prototype**

Completed:

- Project directory created
- Python virtual environment created
- Python 3.13 configured for the backend
- FastAPI installed
- Uvicorn installed
- Basic FastAPI application created
- `GET /` endpoint created
- `POST /complaints` endpoint created
- Complaint data validation implemented using Pydantic
- Supabase project created
- PostgreSQL `complaints` table created
- Supabase Python library installed
- Environment variable support installed
- `.env` configuration file created

Currently being implemented:

**FastAPI → Supabase database connection**

---

# 3. Technology Stack

## Frontend

Planned:

- React
- Vite
- Tailwind CSS

The frontend will provide the user interface for students and administrators.

---

## Backend

### Python

Python is being used because the project will eventually contain several AI/ML components.

Current backend Python version:

```text
Python 3.13.7
```

### FastAPI

FastAPI is the main backend framework.

Responsibilities include:

- Receiving requests from the frontend
- Validating complaint data
- Running backend business logic
- Running AI models
- Communicating with the database
- Returning responses to the frontend

---

## Web Server

### Uvicorn

Uvicorn runs the FastAPI application as a web server.

Development command:

```powershell
uvicorn main:app --reload
```

Here:

- `uvicorn` starts the server.
- `main` refers to `main.py`.
- `app` refers to `app = FastAPI()`.
- `--reload` automatically reloads the server when Python files change.

The local development server runs at:

```text
http://127.0.0.1:8000
```

FastAPI API documentation is automatically available at:

```text
http://127.0.0.1:8000/docs
```

---

# 4. Database

The project uses **Supabase**.

Supabase provides a managed **PostgreSQL** database.

The architecture is:

```text
React Frontend
      ↓
FastAPI Backend
      ↓
Supabase Client
      ↓
PostgreSQL Database
```

Supabase is not being used as a replacement for the FastAPI backend.

FastAPI remains responsible for application logic and future AI processing.

Supabase primarily provides persistent data storage and may later also provide:

- Authentication
- File/image storage
- Realtime functionality

---

# 5. Current Database Schema

## `complaints` Table

The first database table is:

```text
complaints
```

Current columns:

| Column | Type | Purpose |
|---|---|---|
| `id` | int8 | Unique identifier for each complaint |
| `title` | text | Short description/title |
| `description` | text | Detailed explanation |
| `category` | text | Issue category |
| `location` | text | Campus location |
| `status` | text | Current complaint status |
| `created_at` | timestamptz | Time complaint was created |

### Complaint ID

`id` is the primary key.

It uniquely identifies every complaint.

Example:

```text
1 → WiFi not working
2 → Water leakage
3 → Broken classroom light
```

Even if two complaints describe the same problem, they can still have different IDs.

Duplicate complaints will eventually be associated with a common underlying issue using the AI duplicate-detection system.

### Creation Time

`created_at` uses PostgreSQL:

```sql
now()
```

as its default value.

Therefore, the backend does not need to manually send the complaint creation time.

---

# 6. Current Backend Structure

```text
vit-smart-campus/
│
├── README.md
│
└── backend/
    │
    ├── main.py
    ├── .env
    ├── venv/
    └── __pycache__/
```

### `main.py`

Contains the FastAPI application and API endpoints.

### `.env`

Stores environment-specific configuration such as Supabase connection information.

Example structure:

```text
SUPABASE_URL=...
SUPABASE_KEY=...
```

Actual credentials must never be committed to GitHub.

### `venv/`

Python virtual environment containing project-specific Python packages.

### `__pycache__/`

Automatically generated Python bytecode cache.

It is not part of the application's source code.

---

# 7. Python Virtual Environment

A virtual environment is used so that project dependencies remain isolated from other Python installations and projects.

The environment was created using Python 3.13.

To activate it on Windows PowerShell:

```powershell
cd C:\Users\prajj\vit-smart-campus\backend
.\venv\Scripts\Activate.ps1
```

When activated, the terminal displays:

```text
(venv)
```

Example:

```text
(venv) PS C:\Users\prajj\vit-smart-campus\backend>
```

The Python version can be verified with:

```powershell
python --version
```

Expected:

```text
Python 3.13.7
```

---

# 8. Installed Backend Packages

Initial packages:

```text
fastapi
uvicorn
supabase
python-dotenv
```

They were installed using:

```powershell
pip install fastapi uvicorn
```

and later:

```powershell
pip install supabase python-dotenv
```

---

# 9. API Endpoints

## Backend Health Endpoint

```http
GET /
```

Purpose:

Check whether the FastAPI backend is running.

Example response:

```json
{
  "message": "VIT Smart Campus backend is running"
}
```

---

## Submit Complaint

```http
POST /complaints
```

Current complaint input:

```json
{
  "title": "WiFi not working",
  "description": "WiFi has not been working since morning",
  "category": "Network",
  "location": "Boys Hostel Block 3"
}
```

The backend currently validates these fields using Pydantic.

The database-connected version will automatically add:

```text
status = Open
```

while PostgreSQL automatically creates:

```text
id
created_at
```

---

# 10. Complaint Data Validation

Pydantic's `BaseModel` is used to define the structure of a complaint.

Current model:

```python
class Complaint(BaseModel):
    title: str
    description: str
    category: str
    location: str
```

This tells FastAPI that every complaint currently requires four string fields.

FastAPI automatically rejects incorrectly structured requests.

---

# 11. Location Strategy

Precise GPS positioning will **not** be required for the initial version.

Campus buildings and hostel clusters may be physically close together, making GPS-only building detection unreliable.

The initial system will therefore use manual hierarchical location selection.

Example:

```text
VIT Bhopal
   ↓
Hostel Area
   ↓
Hostel Block
   ↓
Floor
   ↓
Specific Area
```

A campus map may later be integrated as a visualization layer.

The backend will therefore be designed so that location data can eventually be connected to:

- Coordinates
- Campus zones
- Buildings
- Map markers
- Heat maps

without redesigning the entire complaint system.

---

# 12. Planned AI Features

## Complaint Classification

Automatically determine categories such as:

```text
Network
Electrical
Plumbing
Civil
Housekeeping
Hostel Maintenance
```

---

## Duplicate Complaint Detection

Detect when multiple students report the same underlying problem.

Example:

```text
Complaint #101 ─┐
Complaint #105  ├── WiFi outage issue
Complaint #112 ─┘
```

The individual complaint records will remain separate while being associated with the same underlying issue.

---

## AI Priority Engine

Estimate complaint urgency using factors such as:

- Severity
- Number of affected users
- Location
- Complaint category
- Recency

---

## Automatic Department Routing

Automatically determine which campus department should receive an issue.

Example:

```text
WiFi problem
    ↓
Network category
    ↓
IT / Network Department
```

---

## Image Understanding

Students may eventually upload photographs of issues such as:

- Potholes
- Garbage
- Water leakage
- Damaged infrastructure

AI will assist in identifying the issue.

---

## Voice Complaint Submission

Students may eventually describe a problem using voice.

Planned flow:

```text
Voice
 ↓
Speech-to-Text
 ↓
Complaint Understanding
 ↓
Classification
 ↓
Backend
```

---

# 13. Planned Development Roadmap

## Phase 1 — Backend Foundation

- FastAPI setup
- Complaint API
- Supabase database
- Store complaints
- Retrieve complaints
- Update complaint status

## Phase 2 — Frontend

- React application
- Student complaint form
- Complaint history
- Admin dashboard

## Phase 3 — AI

- Text classification
- Priority engine
- Duplicate detection
- Department routing

## Phase 4 — Multimodal Features

- Image complaints
- Voice complaints

## Phase 5 — Campus Intelligence

- Campus map
- Complaint markers
- Heat maps
- Analytics
- Recurring issue detection
- Predictive maintenance concepts

---

# 14. Security Notes

Sensitive credentials must never be placed directly inside source code.

The `.env` file is used for values such as:

```text
SUPABASE_URL
SUPABASE_KEY
```

Before the project is uploaded to GitHub, a `.gitignore` file will be created containing at least:

```text
.env
venv/
__pycache__/
*.pyc
```

This prevents secrets and unnecessary generated files from being committed.

---

# 15. Current Immediate Goal

The next milestone is:

```text
Student complaint
       ↓
POST /complaints
       ↓
FastAPI
       ↓
Supabase client
       ↓
PostgreSQL
       ↓
complaints table
```

After this works, the next endpoint will retrieve stored complaints:

```http
GET /complaints
```

This will provide the foundation for the future admin dashboard.

---

# 16. Project Status

**Status:** Active Development

**Current milestone:** Connecting FastAPI complaint submission to Supabase PostgreSQL.

The project will be developed incrementally so that a working prototype is available throughout development rather than attempting to implement every planned feature simultaneously.

## 17. Backend Progress Update

The initial complaint management backend is now functional and connected to the Supabase PostgreSQL database.

### Completed API Endpoints

- `POST /complaints` - Submit and store a new complaint
- `GET /complaints` - Retrieve all complaints
- `GET /complaints/{complaint_id}` - Retrieve a complaint using its unique ID
- `PATCH /complaints/{complaint_id}/status` - Update the status of a complaint

### Complaint Status

Currently supported statuses are:

- Open
- In Progress
- Resolved

The backend validates status values using Pydantic. Invalid values are rejected with an HTTP 422 validation error.

### Error Handling

The backend currently handles:

- `404 Not Found` when a requested complaint ID does not exist
- `422 Unprocessable Entity` when request data fails validation
- `500 Internal Server Error` for unexpected database/backend failures


## 18. Updated Application Architecture

The system will use two separate user interfaces.

### Student Interface

The primary student interface will be a mobile application built using:

- React Native
- Expo

The mobile application will eventually allow students to:

- Submit campus complaints
- Upload complaint images
- Provide complaint locations
- Use voice-based complaint submission
- Track complaint status
- Receive updates and notifications

### Administrator Interface

Administrators will use a web-based dashboard built using:

- React
- Vite

The dashboard will eventually provide:

- Complaint monitoring
- Complaint filtering and searching
- Status management
- Department routing
- Heat maps
- Analytics
- Recurring issue identification

### Overall Architecture

Student Mobile App (React Native + Expo)
                    |
                    v
              FastAPI Backend
                    |
                    v
            AI / Business Logic
                    |
                    v
          Supabase PostgreSQL
                    ^
                    |
              FastAPI Backend
                    ^
                    |
Admin Web Dashboard (React + Vite)


## 19. Date and Time Handling

PostgreSQL/Supabase stores complaint timestamps in UTC.

Example:

2026-08-21T13:19:50+00:00

The database timestamps will remain in UTC to maintain a consistent standard.

When timestamps are displayed to users, the application will convert them to Indian Standard Time (IST) using the `Asia/Kolkata` timezone.

Therefore:

Database -> UTC

User Interface -> IST


## 20. Security Notes

Sensitive credentials such as the Supabase secret key are stored inside the `.env` file.

The Supabase secret key must only be used by the trusted FastAPI backend.

It must never be included directly in:

- React Native application code
- React admin dashboard code
- Public GitHub repositories

Supabase Row Level Security (RLS) is enabled on the database.

The FastAPI backend uses trusted server-side credentials when performing database operations.


## 21. Next Development Phase

The basic complaint backend is now functional.

The next development steps are:

1. Create `.gitignore`
2. Protect `.env` and other development files from Git
3. Initialize the Git repository
4. Create the first backend checkpoint
5. Push the project to GitHub
6. Begin development of the React Native + Expo student application
7. Connect the mobile application to FastAPI
8. Begin development of the administrator web dashboard
9. Add advanced AI features incrementally