"""
Resume ingestion: converts an uploaded PDF/DOCX/TXT file into raw text, then
extracts structured candidate fields (name, email, phone, years of
experience, education level, skills) using the spaCy preprocessing pipeline
plus the curated skill taxonomy.
"""
import os
import re

import pdfplumber
import docx

from .preprocessing import (
    extract_entities, extract_email, extract_phone, extract_years_experience,
)
from .skills_data import ALL_SKILLS, EDUCATION_LEVELS


def parse_file_to_text(filepath: str) -> str:
    ext = os.path.splitext(filepath)[1].lower()
    if ext == ".pdf":
        return _parse_pdf(filepath)
    if ext == ".docx":
        return _parse_docx(filepath)
    if ext == ".txt":
        with open(filepath, "r", encoding="utf-8", errors="ignore") as f:
            return f.read()
    raise ValueError(f"Unsupported file type: {ext}")


def _parse_pdf(filepath: str) -> str:
    text_parts = []
    with pdfplumber.open(filepath) as pdf:
        for page in pdf.pages:
            page_text = page.extract_text() or ""
            text_parts.append(page_text)
    return "\n".join(text_parts)


def _parse_docx(filepath: str) -> str:
    document = docx.Document(filepath)
    return "\n".join(p.text for p in document.paragraphs)


def extract_skills(text: str):
    """Phrase-match the curated skill taxonomy against the raw text."""
    if not text:
        return []
    lowered = f" {text.lower()} "
    found = []
    for skill in ALL_SKILLS:
        pattern = r"(?<![a-zA-Z0-9+#.])" + re.escape(skill) + r"(?![a-zA-Z0-9+#])"
        if re.search(pattern, lowered):
            found.append(skill)
    # de-duplicate while preserving taxonomy order, drop substrings already
    # covered by a longer matched phrase (e.g. "react" inside "react native")
    result = []
    for skill in found:
        if not any(skill != other and skill in other for other in found):
            result.append(skill)
    return sorted(set(result))


def detect_education_level(text: str):
    if not text:
        return None
    lowered = text.lower()
    best_label, best_rank = None, 0
    for label, rank in EDUCATION_LEVELS.items():
        # word-boundary match so short abbreviations (e.g. "ms", "be") don't
        # false-positive inside unrelated words (e.g. "teams", "because")
        pattern = r"(?<![a-zA-Z])" + re.escape(label) + r"(?![a-zA-Z])"
        if re.search(pattern, lowered) and rank > best_rank:
            best_rank = rank
            best_label = label
    return best_label.title() if best_label else None


def guess_candidate_name(text: str):
    """
    Heuristic: spaCy PERSON entity found in the first ~300 characters of the
    resume is almost always the candidate's own name (header line).
    """
    header = text[:400]
    entities = extract_entities(header)
    for ent_text, label in entities:
        if label == "PERSON" and 1 < len(ent_text.split()) <= 4:
            return ent_text.strip()
    # fallback: first non-empty line if it looks like a name (short, no digits)
    for line in text.splitlines():
        line = line.strip()
        if 2 <= len(line.split()) <= 4 and len(line) < 60 and not any(c.isdigit() for c in line) and "@" not in line:
            return line
    return None


def analyze_resume(filepath: str) -> dict:
    """Full extraction pipeline for a single resume file."""
    raw_text = parse_file_to_text(filepath)
    return {
        "raw_text": raw_text,
        "candidate_name": guess_candidate_name(raw_text),
        "candidate_email": extract_email(raw_text),
        "candidate_phone": extract_phone(raw_text),
        "years_experience": extract_years_experience(raw_text),
        "education_level": detect_education_level(raw_text),
        "extracted_skills": extract_skills(raw_text),
    }
