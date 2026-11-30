import os

from fastapi import APIRouter, Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect, select, text
from sqlalchemy.orm import Session

from core.security import get_password_hash
from database import Base, SessionLocal, engine, get_db
from models import (
    Course,
    DayOfWeek,
    Enrolment,
    EnrolmentStatus,
    Grade,
    GradeType,
    SemesterType,
    Student,
    Teacher,
    TimetableSlot,
    TimetableSlotType,
    User,
    UserRole,
)
from routers import admin, auth, courses, enrolments, grades, student, teachers, timetable


app = FastAPI(
    title="AIS TUKE API",
    version="1.0.0",
    openapi_url="/openapi.json",
    docs_url="/docs",
)

DEFAULT_CORS_ORIGINS = (
    "http://localhost:3000,http://localhost:8000,"
    "https://cherevko-ais.student.kpi.fei.tuke.sk"
)
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", DEFAULT_CORS_ORIGINS).split(",")
    if origin.strip()
]
if any("*" in origin for origin in CORS_ORIGINS):
    raise RuntimeError("CORS_ORIGINS must not contain wildcard origins when credentials are enabled")

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api_router = APIRouter(prefix="/api")
api_router.include_router(auth.router)
api_router.include_router(courses.router)
api_router.include_router(enrolments.router)
api_router.include_router(teachers.router)
api_router.include_router(grades.router)
api_router.include_router(admin.router)
api_router.include_router(student.router)
api_router.include_router(timetable.router)
app.include_router(api_router)


def is_demo_seed_enabled() -> bool:
    value = os.getenv("ENABLE_DEMO_SEED", "").strip().lower()
    if not value:
        return os.getenv("ENVIRONMENT", "development").strip().lower() != "production"
    if value in {"1", "true", "yes", "on"}:
        return True
    if value in {"0", "false", "no", "off"}:
        return False
    raise RuntimeError("ENABLE_DEMO_SEED must be a boolean value")


def ensure_schema_compatibility() -> None:
    user_columns = {column["name"] for column in inspect(engine).get_columns("users")}
    if "department" not in user_columns:
        with engine.begin() as connection:
            connection.execute(text("ALTER TABLE users ADD COLUMN department VARCHAR(150)"))


def seed_demo_data() -> None:
    with SessionLocal() as db:
        student = db.scalar(select(Student).where(Student.email == "student@tuke.sk"))
        teacher = db.scalar(select(Teacher).where(Teacher.email == "teacher@tuke.sk"))
        admin_user = db.scalar(select(User).where(User.email == "admin@tuke.sk"))
        if student is None:
            student = Student(
                email="student@tuke.sk",
                hashed_password=get_password_hash("password123"),
                first_name="Demo",
                last_name="Student",
                personal_number="123456",
                study_year=2,
                study_program="Informatika",
                department="Katedra počítačov a informatiky",
            )
            db.add(student)
        if teacher is None:
            teacher = Teacher(
                email="teacher@tuke.sk",
                hashed_password=get_password_hash("password123"),
                first_name="Demo",
                last_name="Teacher",
                title_before="doc. Ing.",
                title_after="PhD.",
                department="KPI",
            )
            db.add(teacher)
        if admin_user is None:
            db.add(
                User(
                    email="admin@tuke.sk",
                    hashed_password=get_password_hash("password123"),
                    first_name="Demo",
                    last_name="Admin",
                    role=UserRole.ADMIN,
                )
            )
        db.flush()
        demo_courses = (
            ("KPI/AIS", "Architektúra informačných systémov", 6, SemesterType.ZIMNY, "Návrh a architektúra informačných systémov.", DayOfWeek.MON, "08:00", "09:30", TimetableSlotType.LECTURE, "V13"),
            ("KPI/DB", "Databázové systémy", 5, SemesterType.ZIMNY, "Relačné databázy, SQL a transakčné spracovanie.", DayOfWeek.TUE, "10:00", "11:30", TimetableSlotType.LECTURE, "L9"),
            ("KPI/PSI", "Projektovanie softvérových systémov", 6, SemesterType.ZIMNY, "Analýza a projektovanie softvérových systémov.", DayOfWeek.WED, "08:00", "09:30", TimetableSlotType.LECTURE, "V13"),
            ("KPI/OOP", "Objektovo-orientované programovanie", 5, SemesterType.ZIMNY, "Objektový návrh a programovanie.", DayOfWeek.THU, "10:00", "11:30", TimetableSlotType.LABORATORY, "B524"),
            ("KMT/MA1", "Matematická analýza I", 6, SemesterType.ZIMNY, "Diferenciálny a integrálny počet.", DayOfWeek.FRI, "08:00", "09:30", TimetableSlotType.LECTURE, "ZP2"),
            ("KPI/DSA", "Dátové štruktúry a algoritmy", 5, SemesterType.LETNY, "Zložitosť algoritmov a dátové štruktúry.", DayOfWeek.MON, "10:00", "11:30", TimetableSlotType.LECTURE, "V13"),
            ("KPI/PS", "Počítačové siete", 5, SemesterType.LETNY, "Sieťové protokoly a architektúry.", DayOfWeek.TUE, "13:00", "14:30", TimetableSlotType.LABORATORY, "L9"),
            ("KPI/OS", "Operačné systémy", 5, SemesterType.LETNY, "Procesy, pamäť a súborové systémy.", DayOfWeek.WED, "10:00", "11:30", TimetableSlotType.LECTURE, "ZP2"),
            ("KPI/WEB", "Webové technológie", 4, SemesterType.LETNY, "Moderné webové aplikácie a služby.", DayOfWeek.THU, "13:00", "14:30", TimetableSlotType.LABORATORY, "B524"),
            ("KPI/BP", "Bakalársky projekt", 10, SemesterType.LETNY, "Samostatná práca na bakalárskom projekte.", DayOfWeek.FRI, "10:00", "11:30", TimetableSlotType.LABORATORY, "L9"),
        )
        for code, title, credits, semester, description, day, start, end, slot_type, room in demo_courses:
            course = db.get(Course, code)
            if course is None:
                course = Course(
                    code=code,
                    title=title,
                    credits=credits,
                    semester=semester,
                    description=description,
                    guarantor_id=teacher.id,
                )
                db.add(course)
            else:
                course.title = title
                course.credits = credits
                course.semester = semester
                course.description = description
                course.guarantor_id = teacher.id
        db.flush()

        for code, _, _, _, _, day, start, end, slot_type, room in demo_courses:
            existing_slot = db.scalar(
                select(TimetableSlot).where(
                    TimetableSlot.course_code == code,
                    TimetableSlot.day_of_week == day,
                    TimetableSlot.start_time == start,
                    TimetableSlot.end_time == end,
                    TimetableSlot.room == room,
                )
            )
            if existing_slot is None:
                db.add(
                    TimetableSlot(
                        course_code=code,
                        day_of_week=day,
                        start_time=start,
                        end_time=end,
                        slot_type=slot_type,
                        room=room,
                        teacher_id=teacher.id,
                    )
                )
        db.flush()

        demo_enrolments = (
            ("KPI/AIS", EnrolmentStatus.ABSOLVOVANY, 40, 47, GradeType.A),
            ("KPI/DB", EnrolmentStatus.ZAPISANY, 30, None, None),
            ("KPI/PSI", EnrolmentStatus.ZAPISANY, None, None, None),
            ("KPI/OOP", EnrolmentStatus.ZAPISANY, None, None, None),
            ("KPI/DSA", EnrolmentStatus.ABSOLVOVANY, 35, 48, GradeType.B),
        )
        for course_code, enrolment_status, midterm, exam, final_grade in demo_enrolments:
            enrolment = db.scalar(
                select(Enrolment).where(
                    Enrolment.student_id == student.id,
                    Enrolment.course_code == course_code,
                    Enrolment.academic_year == "2026/2027",
                )
            )
            if enrolment is None:
                enrolment = Enrolment(
                    student_id=student.id,
                    course_code=course_code,
                    academic_year="2026/2027",
                    status=enrolment_status,
                )
                db.add(enrolment)
                db.flush()
            if final_grade is not None and enrolment.grade is None:
                db.add(
                    Grade(
                        enrolment_id=enrolment.id,
                        teacher_id=teacher.id,
                        midterm_points=midterm,
                        exam_points=exam,
                        final_grade=final_grade,
                    )
                )
        db.commit()


@app.on_event("startup")
def initialize_database() -> None:
    Base.metadata.create_all(bind=engine)
    ensure_schema_compatibility()
    if is_demo_seed_enabled():
        seed_demo_data()


@app.get("/")
def healthcheck() -> dict[str, str]:
    return {"status": "online", "system": "AIS TUKE"}


@app.get("/health/ready")
@app.get("/api/health/ready", include_in_schema=False)
def health_ready(db: Session = Depends(get_db)) -> dict[str, str]:
    db.execute(text("SELECT 1"))
    return {"status": "ready", "database": "connected"}
