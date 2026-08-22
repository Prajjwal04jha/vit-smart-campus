import os
from typing import Literal

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from supabase import create_client, Client


load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

app = FastAPI()


class Complaint(BaseModel):
    title: str
    description: str
    category: str
    location: str


@app.get("/")
def home():
    return {"message": "VIT Smart Campus backend is running"}


@app.post("/complaints")
def create_complaint(complaint: Complaint):

    complaint_data = {
        "title": complaint.title,
        "description": complaint.description,
        "category": complaint.category,
        "location": complaint.location,
        "status": "Open"
    }

    response = (
        supabase
        .table("complaints")
        .insert(complaint_data)
        .execute()
    )

    return {
        "message": "Complaint submitted successfully",
        "complaint": response.data
    }
@app.get("/complaints")
def get_complaints():

    response = (
        supabase
        .table("complaints")
        .select("*")
        .order("created_at", desc=True)
        .execute()
    )

    return {
        "complaints": response.data
    }
@app.get("/complaints/{complaint_id}")
def get_complaint(complaint_id: int):

    response = (
        supabase
        .table("complaints")
        .select("*")
        .eq("id", complaint_id)
        .execute()
    )

    if not response.data:
        raise HTTPException(
            status_code=404,
            detail="Complaint not found"
        )

    return {
        "complaint": response.data[0]
    }
class Complaint(BaseModel):
    title: str
    description: str
    category: str
    location: str


class StatusUpdate(BaseModel):
    status: Literal["Open", "In Progress", "Resolved"]

@app.patch("/complaints/{complaint_id}/status")
def update_complaint_status(complaint_id: int, status_update: StatusUpdate):

    response = (
        supabase
        .table("complaints")
        .update({"status": status_update.status})
        .eq("id", complaint_id)
        .execute()
    )

    if not response.data:
        raise HTTPException(
            status_code=404,
            detail="Complaint not found"
        )

    return {
        "message": "Complaint status updated successfully",
        "complaint": response.data[0]
    }
@app.post("/complaints")
def create_complaint(complaint: Complaint):

    try:
        complaint_data = {
            "title": complaint.title,
            "description": complaint.description,
            "category": complaint.category,
            "location": complaint.location,
            "status": "Open"
        }

        response = (
            supabase
            .table("complaints")
            .insert(complaint_data)
            .execute()
        )

        return {
            "message": "Complaint submitted successfully",
            "complaint": response.data
        }

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Unable to submit complaint"
        )