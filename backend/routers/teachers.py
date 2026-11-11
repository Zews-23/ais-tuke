from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from database import get_db
from models import Course, Enrolment, Grade, Teacher
from routers.auth import require_teacher_role
from schemas import (
    CourseResponse,
    StudentRosterEntry,
    TeacherOverview,
)


router = APIRouter(prefix="/teacher", tags=["Teacher"])


@router.get("/courses", response_model=list[CourseResponse])
def teacher_courses(
    db: Session = Depends(get_db),
    teacher: Teacher = Depends(require_teacher_role),
) -> list[Course]:
    statement = select(Course).where(Course.guarantor_id == teacher.id).order_by(Course.code)
    return list(db.scalars(statement).all())


@router.get("/courses/{course_code:path}/students", response_model=list[StudentRosterEntry])
def course_students(
    course_code: str,
    db: Session = Depends(get_db),
    teacher: Teacher = Depends(require_teacher_role),
) -> list[Enrolment]:
    course = db.scalar(
        select(Course).where(
            Course.code == course_code,
            Course.guarantor_id == teacher.id,
        )
    )
    if course is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    statement = (
        select(Enrolment)
        .options(selectinload(Enrolment.student), selectinload(Enrolment.grade))
        .where(Enrolment.course_code == course.code)
        .order_by(Enrolment.academic_year, Enrolment.id)
    )
    return list(db.scalars(statement).all())


@router.get("/overview", response_model=TeacherOverview)
def teacher_overview(
    db: Session = Depends(get_db),
    teacher: Teacher = Depends(require_teacher_role),
) -> TeacherOverview:
    taught_course_ids = select(Course.code).where(Course.guarantor_id == teacher.id)
    course_count = db.scalar(
        select(func.count()).select_from(Course).where(Course.guarantor_id == teacher.id)
    ) or 0
    student_count = db.scalar(
        select(func.count(func.distinct(Enrolment.student_id)))
        .where(Enrolment.course_code.in_(taught_course_ids))
    ) or 0
    pending_grade_count = db.scalar(
        select(func.count(Enrolment.id))
        .where(
            Enrolment.course_code.in_(taught_course_ids),
            or_(Grade.id.is_(None), Grade.final_grade.is_(None)),
        )
        .outerjoin(Grade, Grade.enrolment_id == Enrolment.id)
    ) or 0
    return TeacherOverview(
        course_count=course_count,
        student_count=student_count,
        pending_grade_count=pending_grade_count,
    )
