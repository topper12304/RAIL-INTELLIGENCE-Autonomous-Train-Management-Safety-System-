import json
from datetime import datetime, timedelta
from pathlib import Path
from typing import Dict, Optional

import bcrypt
from jose import jwt

SECRET_KEY = "rail-intelligence-secret-key-change-in-production"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

DB_PATH = Path(__file__).resolve().parent.parent.parent.parent / "users_db.json"

def _load_db() -> Dict[str, str]:
    if DB_PATH.exists():
        try:
            with open(DB_PATH, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
    return {}

def _save_db(db: Dict[str, str]) -> None:
    with open(DB_PATH, "w", encoding="utf-8") as f:
        json.dump(db, f, indent=2)

# Persistent user store: username -> hashed_password
users_db: Dict[str, str] = _load_db()


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode(), hashed_password.encode())


def get_password_hash(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def decode_token(token: str) -> Optional[str]:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: Optional[str] = payload.get("sub")
        return username
    except Exception:
        return None


def register_user(username: str, password: str) -> bool:
    if username in users_db:
        return False
    users_db[username] = get_password_hash(password)
    _save_db(users_db)
    return True


def authenticate_user(username: str, password: str) -> bool:
    hashed = users_db.get(username)
    if not hashed:
        return False
    return verify_password(password, hashed)


