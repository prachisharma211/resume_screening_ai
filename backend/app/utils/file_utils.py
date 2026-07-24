import os
import uuid

from fastapi import HTTPException, UploadFile

from ..config import settings

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt"}


def ensure_upload_dir():
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)


def validate_and_save(file: UploadFile, contents: bytes) -> str:
    """Validate extension/size and persist the uploaded resume to disk.
    Returns the stored file path."""
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Allowed: {', '.join(ALLOWED_EXTENSIONS)}",
        )

    max_bytes = settings.MAX_UPLOAD_MB * 1024 * 1024
    if len(contents) > max_bytes:
        raise HTTPException(
            status_code=400,
            detail=f"File too large. Max size is {settings.MAX_UPLOAD_MB}MB.",
        )

    ensure_upload_dir()
    unique_name = f"{uuid.uuid4().hex}{ext}"
    stored_path = os.path.join(settings.UPLOAD_DIR, unique_name)
    with open(stored_path, "wb") as f:
        f.write(contents)
    return stored_path
