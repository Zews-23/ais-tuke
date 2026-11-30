from datetime import datetime, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

import main
from core.security import decode_access_token, get_password_hash, verify_password
from models import Course, Student, Teacher, User, UserRole
from tests.conftest import TestingSessionLocal


def test_successful_login_me_and_jwt_claims(
    client: TestClient,
    seeded_users: dict[str, User],
) -> None:
    response = client.post(
        "/api/auth/login",
        data={"username": "student@tuke.sk", "password": "password123"},
    )
    assert response.status_code == 200
    token = response.json()["access_token"]
    claims = decode_access_token(token)
    assert claims["sub"] == str(seeded_users["student@tuke.sk"].id)
    assert claims["email"] == "student@tuke.sk"
    assert claims["role"] == "student"
    assert datetime.fromtimestamp(claims["exp"], timezone.utc) > datetime.now(timezone.utc)

    me_response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me_response.status_code == 200
    assert me_response.json()["email"] == "student@tuke.sk"
    assert me_response.json()["role"] == "student"
    assert "hashed_password" not in me_response.json()

    stored_student = seeded_users["student@tuke.sk"]
    assert stored_student.hashed_password != "password123"
    assert verify_password("password123", stored_student.hashed_password)


@pytest.mark.parametrize(
    ("username", "password"),
    [
        ("student@tuke.sk", "wrong-password"),
        ("unknown@tuke.sk", "password123"),
    ],
)
def test_login_rejects_invalid_credentials(
    client: TestClient,
    seeded_users: dict[str, User],
    username: str,
    password: str,
) -> None:
    response = client.post(
        "/api/auth/login",
        data={"username": username, "password": password},
    )
    assert response.status_code == 401


@pytest.mark.parametrize(
    "headers",
    [
        {},
        {"Authorization": "Bearer not-a-valid-jwt"},
    ],
)
def test_protected_endpoint_rejects_missing_or_tampered_token(
    client: TestClient,
    headers: dict[str, str],
) -> None:
    response = client.get("/api/auth/me", headers=headers)
    assert response.status_code == 401


def test_student_and_teacher_cannot_call_other_role_actions(
    client: TestClient,
    student_headers: dict[str, str],
    teacher_headers: dict[str, str],
    seeded_courses: dict[str, Course],
) -> None:
    teacher_paths = (
        "/api/teacher/overview",
        "/api/teacher/courses",
        f"/api/teacher/courses/{seeded_courses['C6-A'].code}/students",
        "/api/timetable/teacher",
    )
    for path in teacher_paths:
        assert client.get(path, headers=student_headers).status_code == 403

    grade_payload = {
        "enrolment_id": 1,
        "midterm_points": 20,
        "exam_points": 30,
        "final_grade": "B",
    }
    create_grade = client.post(
        "/api/grades",
        json=grade_payload,
        headers=student_headers,
    )
    update_grade = client.put(
        "/api/grades/1",
        json={key: value for key, value in grade_payload.items() if key != "enrolment_id"},
        headers=student_headers,
    )
    assert create_grade.status_code == 403
    assert update_grade.status_code == 403

    for path in ("/api/courses/enroll", "/api/enrolments/enroll"):
        enrollment = client.post(
            path,
            json={"course_code": "C6-A", "academic_year": "2026/2027"},
            headers=teacher_headers,
        )
        assert enrollment.status_code == 403

    student_paths = (
        "/api/enrolments/courses",
        "/api/enrolments/my-enrolments",
        "/api/student/profile",
        "/api/student/study-plan",
        "/api/student/analytics",
        "/api/timetable/student",
    )
    for path in student_paths:
        assert client.get(path, headers=teacher_headers).status_code == 403


def test_student_and_teacher_cannot_access_admin_endpoints(
    client: TestClient,
    student_headers: dict[str, str],
    teacher_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    for headers in (student_headers, teacher_headers):
        response = client.get("/api/admin/overview", headers=headers)
        assert response.status_code == 403
    assert client.get(
        "/api/admin/overview",
        headers=admin_headers,
    ).status_code == 200


def test_openapi_is_accessible_and_keeps_api_route_contract(client: TestClient) -> None:
    response = client.get("/openapi.json")
    assert response.status_code == 200
    paths = response.json()["paths"]
    assert "/api/auth/login" in paths
    assert "/api/courses/enroll" in paths


def test_cors_allows_the_configured_tuke_origin(client: TestClient) -> None:
    origin = "https://cherevko-ais.student.kpi.fei.tuke.sk"
    response = client.options(
        "/api/auth/login",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "POST",
        },
    )
    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == origin
    assert response.headers["access-control-allow-credentials"] == "true"
    assert "*" not in main.CORS_ORIGINS


def test_demo_seeding_defaults_on_in_development_and_off_in_production(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.delenv("ENABLE_DEMO_SEED", raising=False)
    monkeypatch.setenv("ENVIRONMENT", "development")
    assert main.is_demo_seed_enabled()
    monkeypatch.setenv("ENVIRONMENT", "production")
    assert not main.is_demo_seed_enabled()


def test_demo_seeding_preserves_existing_passwords(
    db: Session,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    student_password = get_password_hash("custom-student-password")
    teacher_password = get_password_hash("custom-teacher-password")
    admin_password = get_password_hash("custom-admin-password")
    db.add_all(
        [
            Student(
                email="student@tuke.sk",
                hashed_password=student_password,
                first_name="Existing",
                last_name="Student",
                personal_number="EXISTING-STUDENT",
            ),
            Teacher(
                email="teacher@tuke.sk",
                hashed_password=teacher_password,
                first_name="Existing",
                last_name="Teacher",
            ),
            User(
                email="admin@tuke.sk",
                hashed_password=admin_password,
                first_name="Existing",
                last_name="Admin",
                role=UserRole.ADMIN,
            ),
        ]
    )
    db.commit()

    monkeypatch.setattr(main, "SessionLocal", TestingSessionLocal)
    monkeypatch.setenv("ENABLE_DEMO_SEED", "true")
    main.seed_demo_data()
    db.expire_all()

    assert db.query(Student).filter_by(email="student@tuke.sk").one().hashed_password == student_password
    assert db.query(Teacher).filter_by(email="teacher@tuke.sk").one().hashed_password == teacher_password
    assert db.query(User).filter_by(email="admin@tuke.sk").one().hashed_password == admin_password
