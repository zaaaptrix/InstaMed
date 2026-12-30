from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.deps import get_current_user
from app.core.rate_limit import rate_limit
from app.core.security import (
    create_access_token,
    generate_reset_token,
    hash_password,
    hash_reset_token,
    verify_password,
)
from app.db.session import get_db
from app.models.password_reset import PasswordReset
from app.models.user import User
from app.schemas.auth import (
    ForgotPasswordRequest,
    LoginRequest,
    MessageResponse,
    ResetPasswordRequest,
    SignupRequest,
    TokenResponse,
)
from app.schemas.user import UserOut
from app.services.email import send_password_reset_email

router = APIRouter(prefix="/auth", tags=["Auth"])


def _normalize_email(email: str) -> str:
    return email.strip().lower()


@router.post(
    "/signup",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit("auth_signup", max_requests=20, window_seconds=60))],
)
def signup(payload: SignupRequest, db: Session = Depends(get_db)):
    email = _normalize_email(payload.email)
    existing = db.scalar(select(User).where(User.email == email))
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        role=payload.role,
        name=payload.name.strip(),
        email=email,
        phone=payload.phone.strip() if payload.phone else None,
        age=payload.age,
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.role.value)
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@router.post(
    "/login",
    response_model=TokenResponse,
    dependencies=[Depends(rate_limit("auth_login", max_requests=30, window_seconds=60))],
)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    email = _normalize_email(payload.email)
    user = db.scalar(select(User).where(User.email == email))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = create_access_token(user.id, user.role.value)
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return UserOut.model_validate(current_user)


@router.post(
    "/forgot-password",
    response_model=MessageResponse,
    dependencies=[Depends(rate_limit("auth_forgot", max_requests=10, window_seconds=60))],
)
def forgot_password(
    payload: ForgotPasswordRequest, db: Session = Depends(get_db)
):
    generic_response = MessageResponse(
        message="If an account with that email exists, a password reset link has been sent."
    )

    email = _normalize_email(payload.email)
    user = db.scalar(select(User).where(User.email == email))
    if user is None:
        return generic_response

    now = datetime.now(timezone.utc)

    # Invalidate any earlier unused reset tokens for this user.
    db.execute(
        update(PasswordReset)
        .where(PasswordReset.user_id == user.id, PasswordReset.used_at.is_(None))
        .values(used_at=now)
    )

    raw_token, token_hash = generate_reset_token()
    expires_at = now + timedelta(minutes=settings.reset_token_expire_minutes)

    db.add(
        PasswordReset(
            user_id=user.id,
            token_hash=token_hash,
            expires_at=expires_at,
        )
    )
    db.commit()

    reset_link = f"{settings.frontend_url.rstrip('/')}/reset-password?token={raw_token}"
    send_password_reset_email(
        to_email=user.email,
        user_name=user.name,
        reset_link=reset_link,
        expires_minutes=settings.reset_token_expire_minutes,
    )
    return generic_response


@router.post(
    "/reset-password",
    response_model=MessageResponse,
    dependencies=[Depends(rate_limit("auth_reset", max_requests=15, window_seconds=60))],
)
def reset_password(
    payload: ResetPasswordRequest, db: Session = Depends(get_db)
):
    token_hash = hash_reset_token(payload.token)
    reset_record = db.scalar(
        select(PasswordReset).where(PasswordReset.token_hash == token_hash)
    )

    now = datetime.now(timezone.utc)
    if (
        reset_record is None
        or reset_record.used_at is not None
        or reset_record.expires_at < now
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired password reset token.",
        )

    user = db.get(User, reset_record.user_id)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired password reset token.",
        )

    user.password_hash = hash_password(payload.new_password)
    reset_record.used_at = now
    db.commit()

    return MessageResponse(message="Password has been reset successfully.")
