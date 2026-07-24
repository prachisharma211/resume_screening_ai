import datetime
from typing import Optional, List
from pydantic import BaseModel, EmailStr, Field


# ---------- Auth ----------
class HRRegister(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    company: Optional[str] = None
    password: str = Field(min_length=6, max_length=100)


class HRLogin(BaseModel):
    email: EmailStr
    password: str


class HRPublic(BaseModel):
    id: int
    full_name: str
    email: str
    company: Optional[str] = None

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: HRPublic


# ---------- Jobs ----------
class JobCreate(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    department: Optional[str] = None
    location: Optional[str] = None
    employment_type: Optional[str] = "Full-time"
    min_experience: Optional[float] = 0
    description: str = Field(min_length=20)


class JobUpdate(BaseModel):
    title: Optional[str] = None
    department: Optional[str] = None
    location: Optional[str] = None
    employment_type: Optional[str] = None
    min_experience: Optional[float] = None
    description: Optional[str] = None
    is_active: Optional[int] = None


class JobOut(BaseModel):
    id: int
    title: str
    department: Optional[str]
    location: Optional[str]
    employment_type: Optional[str]
    min_experience: float
    description: str
    required_skills: List[str] = []
    is_active: int
    created_at: datetime.datetime
    resume_count: int = 0

    class Config:
        from_attributes = True


# ---------- Screening ----------
class ScreeningOut(BaseModel):
    final_score: float
    semantic_score: float
    skill_match_score: float
    experience_score: float
    education_score: float
    matched_skills: List[str] = []
    missing_skills: List[str] = []
    status: str
    hr_override: int = 0
    hr_notes: Optional[str] = None

    class Config:
        from_attributes = True


class ResumeOut(BaseModel):
    id: int
    job_id: int
    candidate_name: Optional[str]
    candidate_email: Optional[str]
    candidate_phone: Optional[str]
    original_filename: str
    years_experience: float
    education_level: Optional[str]
    extracted_skills: List[str] = []
    uploaded_at: datetime.datetime
    screening: Optional[ScreeningOut] = None

    class Config:
        from_attributes = True


class StatusUpdate(BaseModel):
    status: str = Field(pattern="^(Shortlisted|Under Review|Rejected)$")
    hr_notes: Optional[str] = None


class DashboardStats(BaseModel):
    total_jobs: int
    active_jobs: int
    total_resumes: int
    shortlisted: int
    under_review: int
    rejected: int
    avg_score: float
