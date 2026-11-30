import os
import sys
from pathlib import Path
from typing import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

# Set test-only configuration before importing the application or its database engine.
os.environ["DATABASE_URL"] = "sqlite:///:memory:"
os.environ["ENVIRONMENT"] = "testing"
os.environ["SECRET_KEY"] = "ais-test-secret-key-that-is-not-used-outside-tests"
os.environ["ALGORITHM"] = "HS256"
os.environ["ENABLE_DEMO_SEED"] = "false"
os.environ["CORS_ORIGINS"] = (
    "http://localhost:3000,https://cherevko-ais.student.kpi.fei.tuke.sk"
)

from core.security import get_password_hash
from database import Base, get_db
from main import app
from models import Course, SemesterType, Student, Teacher, User, UserRole

TEST_DATABASE_URL = "sqlite:///:memory:"
test_engine = create_engine(
    TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=test_engine,
)


@pytest.fixture
def db() -> Generator[Session, None, None]:
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)
    with TestingSessionLocal() as session:
        yield session
    Base.metadata.drop_all(bind=test_engine)


@pytest.fixture
def client(db: Session) -> Generator[TestClient, None, None]:
    def override_get_db() -> Generator[Session, None, None]:
        with TestingSessionLocal() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.pop(get_db, None)


@pytest.fixture(scope="session")
def user_password_hashes() -> dict[str, str]:
    return {
        email: get_password_hash("password123")
        for email in (
            "student@tuke.sk",
            "teacher@tuke.sk",
            "admin@tuke.sk",
            "other.student@tuke.sk",
            "other.teacher@tuke.sk",
        )
    }


@pytest.fixture
def seeded_users(db: Session, user_password_hashes: dict[str, str]) -> dict[str, User]:
    student = Student(
        email="student@tuke.sk",
        hashed_password=user_password_hashes["student@tuke.sk"],
        first_name="Test",
        last_name="Student",
        personal_number="TEST-STUDENT",
        study_year=2,
        study_program="Informatika",
    )
    teacher = Teacher(
        email="teacher@tuke.sk",
        hashed_password=user_password_hashes["teacher@tuke.sk"],
        first_name="Test",
        last_name="Teacher",
        department="KPI",
    )
    admin = User(
        email="admin@tuke.sk",
        hashed_password=user_password_hashes["admin@tuke.sk"],
        first_name="Test",
        last_name="Admin",
        role=UserRole.ADMIN,
    )
    db.add_all([student, teacher, admin])
    db.commit()
    for user in (student, teacher, admin):
        db.refresh(user)
    return {
        "student@tuke.sk": student,
        "teacher@tuke.sk": teacher,
        "admin@tuke.sk": admin,
    }


@pytest.fixture
def other_student(db: Session, user_password_hashes: dict[str, str]) -> Student:
    student = Student(
        email="other.student@tuke.sk",
        hashed_password=user_password_hashes["other.student@tuke.sk"],
        first_name="Other",
        last_name="Student",
        personal_number="TEST-OTHER-STUDENT",
    )
    db.add(student)
    db.commit()
    db.refresh(student)
    return student


@pytest.fixture
def other_teacher(db: Session, user_password_hashes: dict[str, str]) -> Teacher:
    teacher = Teacher(
        email="other.teacher@tuke.sk",
        hashed_password=user_password_hashes["other.teacher@tuke.sk"],
        first_name="Other",
        last_name="Teacher",
        department="KPI",
    )
    db.add(teacher)
    db.commit()
    db.refresh(teacher)
    return teacher


@pytest.fixture
def seeded_courses(
    db: Session,
    seeded_users: dict[str, User],
    other_teacher: Teacher,
) -> dict[str, Course]:
    teacher = seeded_users["teacher@tuke.sk"]
    courses = {
        code: Course(
            code=code,
            title=f"Test course {code}",
            credits=credits,
            semester=SemesterType.ZIMNY,
            guarantor_id=guarantor.id,
            description="Integration-test course",
        )
        for code, credits, guarantor in (
            ("C6-A", 6, teacher),
            ("C6-B", 6, teacher),
            ("C6-C", 6, teacher),
            ("C6-D", 6, teacher),
            ("C5-A", 5, teacher),
            ("C5-B", 5, teacher),
            ("C1-A", 1, teacher),
            ("C6-OTHER", 6, other_teacher),
        )
    }
    db.add_all(courses.values())
    db.commit()
    return courses


def _login_headers(client: TestClient, email: str) -> dict[str, str]:
    response = client.post(
        "/api/auth/login",
        data={"username": email, "password": "password123"},
    )
    assert response.status_code == 200, response.text
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def student_headers(client: TestClient, seeded_users: dict[str, User]) -> dict[str, str]:
    return _login_headers(client, "student@tuke.sk")


@pytest.fixture
def teacher_headers(client: TestClient, seeded_users: dict[str, User]) -> dict[str, str]:
    return _login_headers(client, "teacher@tuke.sk")


@pytest.fixture
def admin_headers(client: TestClient, seeded_users: dict[str, User]) -> dict[str, str]:
    return _login_headers(client, "admin@tuke.sk")
