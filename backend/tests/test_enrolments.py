from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from models import Course, Enrolment, EnrolmentStatus, Student, User


def test_student_can_enroll_and_view_enrolled_course(
    client: TestClient,
    db: Session,
    student_headers: dict[str, str],
    seeded_users: dict[str, User],
    other_student: Student,
    seeded_courses: dict[str, Course],
) -> None:
    response = client.post(
        "/api/courses/enroll",
        json={
            "course_code": "C6-A",
            "academic_year": "2026/2027",
            "student_id": other_student.id,
        },
        headers=student_headers,
    )
    assert response.status_code == 201
    assert response.json()["course"]["code"] == "C6-A"

    enrollments = client.get(
        "/api/enrolments/my-enrolments?academic_year=2026/2027",
        headers=student_headers,
    )
    assert enrollments.status_code == 200
    assert [entry["course"]["code"] for entry in enrollments.json()] == ["C6-A"]
    enrollment = db.query(Enrolment).filter_by(course_code="C6-A").one()
    assert enrollment.student_id == seeded_users["student@tuke.sk"].id


def test_duplicate_enrollment_is_rejected(
    client: TestClient,
    student_headers: dict[str, str],
    seeded_courses: dict[str, Course],
) -> None:
    payload = {"course_code": "C6-A", "academic_year": "2026/2027"}
    first = client.post("/api/courses/enroll", json=payload, headers=student_headers)
    second = client.post("/api/courses/enroll", json=payload, headers=student_headers)
    assert first.status_code == 201
    assert second.status_code == 400
    assert "already enrolled" in second.json()["detail"].lower()


def test_enrollment_rejects_more_than_34_ects_per_semester(
    client: TestClient,
    student_headers: dict[str, str],
    seeded_courses: dict[str, Course],
) -> None:
    for code in ("C6-A", "C6-B", "C6-C", "C6-D", "C5-A", "C5-B"):
        response = client.post(
            "/api/courses/enroll",
            json={"course_code": code, "academic_year": "2026/2027"},
            headers=student_headers,
        )
        assert response.status_code == 201

    over_limit = client.post(
        "/api/courses/enroll",
        json={"course_code": "C1-A", "academic_year": "2026/2027"},
        headers=student_headers,
    )
    assert over_limit.status_code == 400
    assert "34" in over_limit.json()["detail"]


def test_unenrollment_releases_credits_even_at_zero(
    client: TestClient,
    student_headers: dict[str, str],
    seeded_courses: dict[str, Course],
) -> None:
    enrollment_ids: dict[str, int] = {}
    for code in ("C6-A", "C6-B", "C6-C", "C6-D", "C5-A", "C5-B"):
        response = client.post(
            "/api/courses/enroll",
            json={"course_code": code, "academic_year": "2026/2027"},
            headers=student_headers,
        )
        assert response.status_code == 201
        enrollment_ids[code] = response.json()["id"]

    canceled = client.delete(
        f"/api/enrolments/unenroll/{enrollment_ids['C5-A']}",
        headers=student_headers,
    )
    assert canceled.status_code == 200
    enrollment_ids.pop("C5-A")

    released_credits = client.post(
        "/api/courses/enroll",
        json={"course_code": "C1-A", "academic_year": "2026/2027"},
        headers=student_headers,
    )
    assert released_credits.status_code == 201
    enrollment_ids["C1-A"] = released_credits.json()["id"]

    for enrollment_id in enrollment_ids.values():
        response = client.delete(
            f"/api/enrolments/unenroll/{enrollment_id}",
            headers=student_headers,
        )
        assert response.status_code == 200
    empty_enrollments = client.get(
        "/api/enrolments/my-enrolments?academic_year=2026/2027",
        headers=student_headers,
    )
    assert empty_enrollments.status_code == 200
    assert empty_enrollments.json() == []


def test_student_cannot_unenroll_another_students_course(
    client: TestClient,
    db: Session,
    student_headers: dict[str, str],
    other_student: Student,
    seeded_courses: dict[str, Course],
) -> None:
    foreign_enrollment = Enrolment(
        student_id=other_student.id,
        course_code="C6-A",
        academic_year="2026/2027",
        status=EnrolmentStatus.ZAPISANY,
    )
    db.add(foreign_enrollment)
    db.commit()
    db.refresh(foreign_enrollment)

    response = client.delete(
        f"/api/enrolments/unenroll/{foreign_enrollment.id}",
        headers=student_headers,
    )
    assert response.status_code == 403
