import os

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from core.security import get_password_hash
from database import Base, SessionLocal, engine, get_db
from models import Course, SemesterType, Student, Teacher, User
from routers import auth, enrolments


app = FastAPI(title="AIS TUKE API", version="1.0.0")

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS", "http://localhost:3000,http://localhost:8000"
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(enrolments.router)


def seed_demo_data() -> None:
    with SessionLocal() as db:
        if db.scalar(select(User.id).limit(1)) is not None:
            return

        teacher = Teacher(
            email="teacher@tuke.sk",
            hashed_password=get_password_hash("password123"),
            first_name="Demo",
            last_name="Teacher",
            department="KPI",
        )
        student = Student(
            email="student@tuke.sk",
            hashed_password=get_password_hash("password123"),
            first_name="Demo",
            last_name="Student",
            personal_number="123456",
            study_year=2,
            study_program="Informatika",
        )
        db.add_all([teacher, student])
        db.flush()
        db.add_all(
            [
                Course(
                    code="KPI/AIS",
                    title="Akademický informačný systém",
                    credits=6,
                    semester=SemesterType.ZIMNY,
                    description="Práca s akademickým informačným systémom.",
                    guarantor_id=teacher.id,
                ),
                Course(
                    code="KPI/DB",
                    title="Databázové systémy",
                    credits=5,
                    semester=SemesterType.ZIMNY,
                    description="Základy relačných databáz a SQL.",
                    guarantor_id=teacher.id,
                ),
                Course(
                    code="KPI/PSI",
                    title="Počítačové siete",
                    credits=6,
                    semester=SemesterType.ZIMNY,
                    description="Základy počítačových sietí a protokolov.",
                    guarantor_id=teacher.id,
                ),
            ]
        )
        db.commit()


@app.on_event("startup")
def initialize_database() -> None:
    Base.metadata.create_all(bind=engine)
    seed_demo_data()


@app.get("/")
def healthcheck() -> dict[str, str]:
    return {"status": "online", "system": "AIS TUKE"}


@app.get("/health/ready")
def health_ready(db: Session = Depends(get_db)) -> dict[str, str]:
    db.execute(text("SELECT 1"))
    return {"status": "ready", "database": "connected"}
