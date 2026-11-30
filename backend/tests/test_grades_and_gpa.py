import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from models import Course, Enrolment, EnrolmentStatus, Grade, GradeType, Teacher, User


def test_teacher_can_create_and_update_grade(
    client: TestClient,
    db: Session,
    teacher_headers: dict[str, str],
    seeded_users: dict[str, User],
    seeded_courses: dict[str, Course],
) -> None:
    enrollment = Enrolment(
        student_id=seeded_users["student@tuke.sk"].id,
        course_code="C6-A",
        academic_year="2026/2027",
        status=EnrolmentStatus.ZAPISANY,
    )
    db.add(enrollment)
    db.commit()
    db.refresh(enrollment)

    created = client.post(
        "/api/grades",
        json={
            "enrolment_id": enrollment.id,
            "midterm_points": 32.5,
            "exam_points": 55,
            "final_grade": "B",
        },
        headers=teacher_headers,
    )
    assert created.status_code == 201
    assert created.json()["final_grade"] == "B"
    grade_id = created.json()["id"]

    updated = client.put(
        f"/api/grades/{enrollment.id}",
        json={
            "midterm_points": 36,
            "exam_points": 58,
            "final_grade": "A",
        },
        headers=teacher_headers,
    )
    assert updated.status_code == 200
    assert updated.json()["id"] == grade_id
    assert updated.json()["final_grade"] == "A"
    assert updated.json()["midterm_points"] == 36


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("midterm_points", -1),
        ("midterm_points", 41),
        ("exam_points", -1),
        ("exam_points", 61),
    ],
)
def test_grade_point_ranges_are_validated(
    client: TestClient,
    db: Session,
    teacher_headers: dict[str, str],
    seeded_users: dict[str, User],
    seeded_courses: dict[str, Course],
    field: str,
    value: int,
) -> None:
    enrollment = Enrolment(
        student_id=seeded_users["student@tuke.sk"].id,
        course_code="C6-A",
        academic_year="2026/2027",
    )
    db.add(enrollment)
    db.commit()
    db.refresh(enrollment)

    response = client.put(
        f"/api/grades/{enrollment.id}",
        json={field: value},
        headers=teacher_headers,
    )
    assert response.status_code == 422


def test_teacher_cannot_grade_a_course_guaranteed_by_another_teacher(
    client: TestClient,
    db: Session,
    teacher_headers: dict[str, str],
    seeded_users: dict[str, User],
    other_teacher: Teacher,
    seeded_courses: dict[str, Course],
) -> None:
    enrollment = Enrolment(
        student_id=seeded_users["student@tuke.sk"].id,
        course_code="C6-OTHER",
        academic_year="2026/2027",
    )
    db.add(enrollment)
    db.commit()
    db.refresh(enrollment)

    response = client.put(
        f"/api/grades/{enrollment.id}",
        json={"final_grade": "A"},
        headers=teacher_headers,
    )
    assert response.status_code == 404


def test_weighted_study_average_uses_ects_and_excludes_ungraded_courses(
    client: TestClient,
    db: Session,
    student_headers: dict[str, str],
    seeded_users: dict[str, User],
    seeded_courses: dict[str, Course],
) -> None:
    student = seeded_users["student@tuke.sk"]
    teacher = seeded_users["teacher@tuke.sk"]
    enrollments = [
        Enrolment(
            student_id=student.id,
            course_code="C6-A",
            academic_year="2026/2027",
            status=EnrolmentStatus.ABSOLVOVANY,
        ),
        Enrolment(
            student_id=student.id,
            course_code="C5-A",
            academic_year="2026/2027",
            status=EnrolmentStatus.ABSOLVOVANY,
        ),
        Enrolment(
            student_id=student.id,
            course_code="C6-B",
            academic_year="2026/2027",
            status=EnrolmentStatus.ZAPISANY,
        ),
    ]
    db.add_all(enrollments)
    db.flush()
    db.add_all(
        [
            Grade(
                enrolment_id=enrollments[0].id,
                teacher_id=teacher.id,
                final_grade=GradeType.A,
            ),
            Grade(
                enrolment_id=enrollments[1].id,
                teacher_id=teacher.id,
                final_grade=GradeType.C,
            ),
        ]
    )
    db.commit()

    expected_average = round((1.0 * 6 + 2.0 * 5) / (6 + 5), 2)
    profile = client.get(
        "/api/student/profile?academic_year=2026/2027",
        headers=student_headers,
    )
    analytics = client.get(
        "/api/student/analytics?academic_year=2026/2027",
        headers=student_headers,
    )
    assert profile.status_code == 200
    assert analytics.status_code == 200
    assert profile.json()["weighted_average"] == expected_average
    assert analytics.json()["weighted_average"] == expected_average
