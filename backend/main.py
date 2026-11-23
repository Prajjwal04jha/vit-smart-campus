import joblib
import os
import re
from difflib import SequenceMatcher
from typing import Literal

from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from supabase import Client, create_client

load_dotenv()
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")
if not SUPABASE_URL or not SUPABASE_KEY:
    raise RuntimeError("SUPABASE_URL and SUPABASE_KEY must be set in backend/.env")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

ML_DIR = os.path.join(os.path.dirname(__file__), "ml")
model = joblib.load(os.path.join(ML_DIR, "category_model.pkl"))
tfidf = joblib.load(os.path.join(ML_DIR, "tfidf_vectorizer.pkl"))

app = FastAPI(title="VIT Smart Campus API", version="2.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

Category = Literal[
    "Wi-Fi / Network", "Electricity", "Water", "Cleanliness",
    "Infrastructure", "Hostel Services", "Academic", "Other"
]
Status = Literal["Open", "In Progress", "Resolved"]

class Complaint(BaseModel):
    title: str
    description: str
    category: Category
    location: str
    ai_confidence: float | None = None

class PredictionRequest(BaseModel):
    complaint_text: str

class DuplicateRequest(BaseModel):
    title: str
    description: str
    category: str
    location: str

class StatusUpdate(BaseModel):
    status: Status


def get_authenticated_user(authorization: str | None):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Authentication required")
    token = authorization.split(" ", 1)[1].strip()
    try:
        response = supabase.auth.get_user(token)
        if not response.user:
            raise HTTPException(status_code=401, detail="Invalid user")
        return response.user
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired login")


def require_admin(authorization: str | None):
    user = get_authenticated_user(authorization)
    try:
        profile = supabase.table("profiles").select("role").eq("id", user.id).execute()
        if not profile.data or profile.data[0].get("role") != "admin":
            raise HTTPException(status_code=403, detail="Admin access required")
        return user
    except HTTPException:
        raise
    except Exception as exc:
        print("Admin verification error:", exc)
        raise HTTPException(status_code=500, detail="Unable to verify admin role")


def normalize(text: str) -> str:
    return re.sub(r"[^a-z0-9 ]+", " ", text.lower()).strip()


def text_similarity(a: str, b: str) -> float:
    return SequenceMatcher(None, normalize(a), normalize(b)).ratio()


def duplicate_score(new: DuplicateRequest, old: dict) -> float:
    new_text = f"{new.title} {new.description}"
    old_text = f"{old.get('title', '')} {old.get('description', '')}"
    score = text_similarity(new_text, old_text)
    if normalize(new.category) == normalize(str(old.get("category", ""))):
        score += 0.10
    if normalize(new.location) == normalize(str(old.get("location", ""))):
        score += 0.12
    return min(score, 1.0)


def find_duplicate(request: DuplicateRequest):
    try:
        response = (
            supabase.table("complaints")
            .select("id,title,description,category,location,status,created_at")
            .neq("status", "Resolved")
            .order("created_at", desc=True)
            .limit(100)
            .execute()
        )
    except Exception as exc:
        print("Duplicate lookup error:", exc)
        return None, 0.0

    best, best_score = None, 0.0
    for complaint in response.data or []:
        score = duplicate_score(request, complaint)
        if score > best_score:
            best, best_score = complaint, score
    return (best, best_score) if best_score >= 0.72 else (None, best_score)


def assign_priority(category: str, text: str) -> str:
    content = normalize(text)
    urgent_words = [
        "fire", "spark", "short circuit", "electric shock", "flood", "burst pipe",
        "danger", "emergency", "injury", "no electricity", "power outage"
    ]
    medium_words = ["not working", "broken", "leak", "no water", "down", "damaged"]
    if any(word in content for word in urgent_words):
        return "High"
    if category in {"Electricity", "Water", "Infrastructure"} or any(word in content for word in medium_words):
        return "Medium"
    return "Low"


def route_department(category: str) -> str:
    return {
        "Wi-Fi / Network": "IT & Network Services",
        "Electricity": "Electrical Maintenance",
        "Water": "Plumbing & Maintenance",
        "Cleanliness": "Housekeeping",
        "Infrastructure": "Campus Maintenance",
        "Hostel Services": "Hostel Administration",
        "Academic": "Academic Administration",
        "Other": "Campus Administration",
    }.get(category, "Campus Administration")


@app.get("/")
def home():
    return {"message": "VIT Smart Campus backend is running", "version": "2.0.0"}


@app.post("/predict-category")
def predict_category(request: PredictionRequest):
    text = request.complaint_text.strip()
    if len(text) < 3:
        raise HTTPException(status_code=400, detail="Complaint text is too short")
    features = tfidf.transform([text])
    prediction = model.predict(features)[0]
    probabilities = model.predict_proba(features)[0]
    confidence = float(probabilities.max() * 100)
    return {
        "predicted_category": prediction,
        "confidence": round(confidence, 2),
        "needs_confirmation": confidence < 60,
    }


@app.post("/check-duplicate")
def check_duplicate(request: DuplicateRequest, authorization: str | None = Header(default=None)):
    get_authenticated_user(authorization)
    match, score = find_duplicate(request)
    return {
        "is_duplicate": match is not None,
        "similarity": round(score * 100, 2),
        "matching_complaint": match,
    }


@app.post("/complaints")
def create_complaint(complaint: Complaint, authorization: str | None = Header(default=None)):
    user = get_authenticated_user(authorization)
    for value, label in [
        (complaint.title, "title"), (complaint.description, "description"), (complaint.location, "location")
    ]:
        if not value.strip():
            raise HTTPException(status_code=400, detail=f"Complaint {label} is required")

    duplicate_request = DuplicateRequest(
        title=complaint.title,
        description=complaint.description,
        category=complaint.category,
        location=complaint.location,
    )
    duplicate, similarity = find_duplicate(duplicate_request)
    text = f"{complaint.title} {complaint.description}"
    priority = assign_priority(complaint.category, text)
    department = route_department(complaint.category)

    complaint_data = {
        "title": complaint.title.strip(),
        "description": complaint.description.strip(),
        "category": complaint.category,
        "location": complaint.location.strip(),
        "status": "Open",
        "user_id": user.id,
        "priority": priority,
        "department": department,
        "duplicate_of": duplicate.get("id") if duplicate else None,
        "duplicate_similarity": round(similarity * 100, 2) if duplicate else None,
        "ai_confidence": complaint.ai_confidence,
    }
    try:
        response = supabase.table("complaints").insert(complaint_data).execute()
        return {
            "message": "Complaint submitted successfully",
            "complaint": response.data[0] if response.data else complaint_data,
            "duplicate_warning": duplicate,
        }
    except Exception as exc:
        print("Complaint insert error:", exc)
        raise HTTPException(status_code=500, detail="Unable to submit complaint. Run the V2 database migration if required.")


@app.get("/my-complaints")
def get_my_complaints(authorization: str | None = Header(default=None)):
    user = get_authenticated_user(authorization)
    try:
        response = (
            supabase.table("complaints").select("*")
            .eq("user_id", user.id).order("created_at", desc=True).execute()
        )
        return {"complaints": response.data}
    except Exception as exc:
        print("My complaints error:", exc)
        raise HTTPException(status_code=500, detail="Unable to load complaints")


@app.get("/complaints")
def get_complaints(authorization: str | None = Header(default=None)):
    require_admin(authorization)
    try:
        response = supabase.table("complaints").select("*").order("created_at", desc=True).execute()
        return {"complaints": response.data}
    except Exception as exc:
        print("Admin complaints error:", exc)
        raise HTTPException(status_code=500, detail="Unable to load complaints")


@app.get("/complaints/{complaint_id}")
def get_complaint(complaint_id: int, authorization: str | None = Header(default=None)):
    user = get_authenticated_user(authorization)
    response = supabase.table("complaints").select("*").eq("id", complaint_id).execute()
    if not response.data:
        raise HTTPException(status_code=404, detail="Complaint not found")
    complaint = response.data[0]
    profile = supabase.table("profiles").select("role").eq("id", user.id).execute()
    is_admin = bool(profile.data and profile.data[0].get("role") == "admin")
    if complaint.get("user_id") != user.id and not is_admin:
        raise HTTPException(status_code=403, detail="Access denied")
    return {"complaint": complaint}


@app.patch("/complaints/{complaint_id}/status")
def update_complaint_status(
    complaint_id: int,
    status_update: StatusUpdate,
    authorization: str | None = Header(default=None),
):
    require_admin(authorization)
    try:
        response = (
            supabase.table("complaints").update({"status": status_update.status})
            .eq("id", complaint_id).execute()
        )
        if not response.data:
            raise HTTPException(status_code=404, detail="Complaint not found")
        return {"message": "Complaint status updated successfully", "complaint": response.data[0]}
    except HTTPException:
        raise
    except Exception as exc:
        print("Status update error:", exc)
        raise HTTPException(status_code=500, detail="Unable to update complaint")
