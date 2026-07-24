from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .. import models, schemas, auth
from ..database import get_db

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/register", response_model=schemas.Token, status_code=status.HTTP_201_CREATED)
def register(payload: schemas.HRRegister, db: Session = Depends(get_db)):
    existing = db.query(models.HRUser).filter(models.HRUser.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="An account with this email already exists.")

    user = models.HRUser(
        full_name=payload.full_name,
        email=payload.email,
        company=payload.company,
        hashed_password=auth.hash_password(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = auth.create_access_token({"sub": str(user.id)})
    return schemas.Token(access_token=token, user=schemas.HRPublic.model_validate(user))


@router.post("/login", response_model=schemas.Token)
def login(payload: schemas.HRLogin, db: Session = Depends(get_db)):
    user = db.query(models.HRUser).filter(models.HRUser.email == payload.email).first()
    if not user or not auth.verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    token = auth.create_access_token({"sub": str(user.id)})
    return schemas.Token(access_token=token, user=schemas.HRPublic.model_validate(user))


@router.get("/me", response_model=schemas.HRPublic)
def get_me(current_user: models.HRUser = Depends(auth.get_current_user)):
    return current_user
