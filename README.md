# VIT Smart Campus V2

AI-powered campus issue reporting and management application.

## Implemented in V2
- Supabase authentication and student/admin roles
- Authenticated complaint submission and student-specific complaint history
- TF-IDF + Logistic Regression category prediction with confidence score
- Low-confidence manual confirmation flow
- Duplicate complaint detection against unresolved complaints
- Automatic Low/Medium/High priority assignment
- Automatic department routing
- Admin-only complaint list and status API
- Status-change confirmation in Admin Dashboard
- Student/Admin UI separation and sign out

## One-time database update
Open **Supabase Dashboard -> SQL Editor**, paste `backend/sql/v2_migration.sql`, and run it once.

## Backend
Create `backend/.env` (do not commit it):

```env
SUPABASE_URL=your_project_url
SUPABASE_KEY=your_backend_key
```

Then:

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Swagger: `http://127.0.0.1:8000/docs`

## Mobile app
If the PC IP changes, set the API URL before starting Expo:

```powershell
cd mobile-app
$env:EXPO_PUBLIC_API_BASE_URL="http://YOUR-PC-IP:8000"
$env:EXPO_PACKAGER_PROXY_URL="http://YOUR-PC-IP:8081"
npm install
npx expo start --dev-client -c
```

Both phone and laptop must be able to reach each other on the current network.

## Notes
The current duplicate detector is a lightweight text-similarity baseline suitable for the prototype. Priority and routing use explainable rule-based logic. These can later be upgraded using validated real complaint data.
