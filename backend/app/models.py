import datetime
import enum

from sqlalchemy import (
    Column, Integer, String, Float, Text, DateTime, ForeignKey, Enum, JSON
)
from sqlalchemy.orm import relationship

from .database import Base


class ScreeningStatus(str, enum.Enum):
    SHORTLISTED = "Shortlisted"
    UNDER_REVIEW = "Under Review"
    REJECTED = "Rejected"


class HRUser(Base):
    __tablename__ = "hr_users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(120), unique=True, index=True, nullable=False)
    company = Column(String(120), nullable=True)
    hashed_password = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    jobs = relationship("Job", back_populates="owner", cascade="all, delete-orphan")


class Job(Base):
    __tablename__ = "jobs"

    id = Column(Integer, primary_key=True, index=True)
    owner_id = Column(Integer, ForeignKey("hr_users.id"), nullable=False)

    title = Column(String(200), nullable=False)
    department = Column(String(120), nullable=True)
    location = Column(String(120), nullable=True)
    employment_type = Column(String(60), default="Full-time")
    min_experience = Column(Float, default=0)
    description = Column(Text, nullable=False)  # raw JD text - core NLP input
    required_skills = Column(JSON, default=list)  # parsed/curated skill list for the JD
    is_active = Column(Integer, default=1)  # 1 = open, 0 = closed
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    owner = relationship("HRUser", back_populates="jobs")
    resumes = relationship("Resume", back_populates="job", cascade="all, delete-orphan")


class Resume(Base):
    __tablename__ = "resumes"

    id = Column(Integer, primary_key=True, index=True)
    job_id = Column(Integer, ForeignKey("jobs.id"), nullable=False)

    candidate_name = Column(String(150), nullable=True)
    candidate_email = Column(String(150), nullable=True)
    candidate_phone = Column(String(50), nullable=True)

    original_filename = Column(String(255), nullable=False)
    stored_path = Column(String(500), nullable=False)
    raw_text = Column(Text, nullable=True)

    years_experience = Column(Float, default=0)
    education_level = Column(String(80), nullable=True)
    extracted_skills = Column(JSON, default=list)

    uploaded_at = Column(DateTime, default=datetime.datetime.utcnow)

    job = relationship("Job", back_populates="resumes")
    screening = relationship(
        "ScreeningResult", back_populates="resume",
        uselist=False, cascade="all, delete-orphan"
    )


class ScreeningResult(Base):
    __tablename__ = "screening_results"

    id = Column(Integer, primary_key=True, index=True)
    resume_id = Column(Integer, ForeignKey("resumes.id"), unique=True, nullable=False)

    final_score = Column(Float, default=0)          # 0-100 overall rank score
    semantic_score = Column(Float, default=0)       # TF-IDF cosine similarity component
    skill_match_score = Column(Float, default=0)    # skill overlap component
    experience_score = Column(Float, default=0)     # experience match component
    education_score = Column(Float, default=0)      # education match component

    matched_skills = Column(JSON, default=list)
    missing_skills = Column(JSON, default=list)

    status = Column(Enum(ScreeningStatus), default=ScreeningStatus.UNDER_REVIEW)
    hr_override = Column(Integer, default=0)  # 1 if HR manually changed status
    hr_notes = Column(Text, nullable=True)

    screened_at = Column(DateTime, default=datetime.datetime.utcnow)

    resume = relationship("Resume", back_populates="screening")
