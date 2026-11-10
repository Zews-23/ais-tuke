from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from database import get_db
from models import Course, Enrolment, EnrolmentStatus, Student
from routers.auth import get_current_student
from schemas import CourseResponse, EnrolmentCreate, EnrolmentDetailResponse


router = APIRouter(prefix="/enrolments", tags=["Zápis predmetov"])
MAX_ECTS_PER_ACADEMIC_YEAR = 34


@router.get("/courses", response_model=list[CourseResponse])
def list_courses(
    db: Session = Depends(get_db),
    _student: Student = Depends(get_current_student),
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
    current_student: Student = Depends(get_current_student),
) -> Enrolment:
    # Serialize concurrent enrolments for one student where the database supports row locks.
    db.scalar(select(Student).where(Student.id == current_student.id).with_for_update())

    course = db.get(Course, payload.course_code)
    if course is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    duplicate = db.scalar(
        select(Enrolment.id).where(
            Enrolment.student_id == current_student.id,
            Enrolment.course_code == course.code,
            Enrolment.academic_year == payload.academic_year,
        )
    )
    if duplicate is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Student is already enrolled in this course for the academic year",
        )

    current_credits = db.scalar(
        select(func.coalesce(func.sum(Course.credits), 0))
        .join(Enrolment, Enrolment.course_code == Course.code)
        .where(
            Enrolment.student_id == current_student.id,
            Enrolment.academic_year == payload.academic_year,
            Enrolment.status == EnrolmentStatus.ZAPISANY,
        )
    )
    current_credits = int(current_credits or 0)
    if current_credits + course.credits > MAX_ECTS_PER_ACADEMIC_YEAR:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Zápisom predmetu '{course.title}' ({course.credits} ECTS) by si prekročil "
                f"maximálny limit 34 ECTS na semester. Aktuálny stav: {current_credits} ECTS."
            ),
        )

    enrolment = Enrolment(
        student_id=current_student.id,
        course_code=course.code,
        academic_year=payload.academic_year,
    )
    db.add(enrolment)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Student is already enrolled in this course for the academic year",
        ) from None

    return db.scalar(
        select(Enrolment)
        .options(selectinload(Enrolment.course), selectinload(Enrolment.grade))
        .where(Enrolment.id == enrolment.id)
    )


@router.delete("/unenroll/{enrolment_id}")
def unenroll(
    enrolment_id: int,
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student),
) -> dict[str, str]:
    enrolment = db.get(Enrolment, enrolment_id)
    if enrolment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Enrolment not found")
    if enrolment.student_id != current_student.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your enrolment")

    db.delete(enrolment)
    db.commit()
    return {"detail": "Enrolment successfully canceled"}


@router.get("/my-enrolments", response_model=list[EnrolmentDetailResponse])
def my_enrolments(
    academic_year: str = "2026/2027",
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student),
) -> list[Enrolment]:
    statement = (
        select(Enrolment)
        .options(selectinload(Enrolment.course), selectinload(Enrolment.grade))
        .where(
            Enrolment.student_id == current_student.id,
            Enrolment.academic_year == academic_year,
        )
        .order_by(Enrolment.enrolled_at, Enrolment.id)
    )
    return list(db.scalars(statement).all())
