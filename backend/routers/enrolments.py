from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from database import get_db
from models import Course, Enrolment, Student
from routers.auth import require_student_role
from routers.courses import create_enrolment
from schemas import (
    CourseResponse,
    EnrolmentCreate,
    EnrolmentDetailResponse,
)


router = APIRouter(prefix="/enrolments", tags=["Zápis predmetov"])


@router.get("/courses", response_model=list[CourseResponse])
def list_courses(
    db: Session = Depends(get_db),
    _student: Student = Depends(require_student_role),
) -> list[Course]:
    return list(db.scalars(select(Course).order_by(Course.code)).all())


@router.post(
    "/enroll",
    response_model=EnrolmentDetailResponse,
    status_code=status.HTTP_201_CREATED,
)
def enroll(
    payload: EnrolmentCreate,
    db: Session = Depends(get_db),
    student: Student = Depends(require_student_role),
) -> Enrolment:
    return create_enrolment(payload, db, student)


@router.delete("/unenroll/{enrolment_id}")
def unenroll(
    enrolment_id: int,
    db: Session = Depends(get_db),
    student: Student = Depends(require_student_role),
) -> dict[str, str]:
    enrolment = db.get(Enrolment, enrolment_id)
    if enrolment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Enrolment not found")
    if enrolment.student_id != student.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your enrolment")

    db.delete(enrolment)
    db.commit()
    return {"detail": "Enrolment successfully canceled"}


@router.get("/my-enrolments", response_model=list[EnrolmentDetailResponse])
def my_enrolments(
    academic_year: str = "2026/2027",
    db: Session = Depends(get_db),
    student: Student = Depends(require_student_role),
) -> list[Enrolment]:
    statement = (
        select(Enrolment)
        .options(selectinload(Enrolment.course), selectinload(Enrolment.grade))
        .where(
            Enrolment.student_id == student.id,
            Enrolment.academic_year == academic_year,
        )
        .order_by(Enrolment.enrolled_at, Enrolment.id)
    )
    return list(db.scalars(statement).all())
