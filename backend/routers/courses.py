from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from database import get_db
from models import Course, Enrolment, EnrolmentStatus, SemesterType, Student, User
from routers.auth import get_current_user, require_student_role
from schemas import CourseResponse, EnrolmentCreate, EnrolmentDetailResponse


router = APIRouter(prefix="/courses", tags=["Courses"])
ECTS_LIMIT_PER_SEMESTER = 34


@router.get("", response_model=list[CourseResponse])
def list_courses(
    q: str | None = Query(default=None, min_length=1, max_length=200),
    semester: SemesterType | None = None,
    db: Session = Depends(get_db),
    _user: User = Depends(get_current_user),
) -> list[Course]:
    statement = select(Course).order_by(Course.code)
    if q:
        search = f"%{q.strip()}%"
        statement = statement.where(Course.code.ilike(search) | Course.title.ilike(search))
    if semester is not None:
        statement = statement.where(Course.semester == semester)
    return list(db.scalars(statement).all())


def create_enrolment(
    payload: EnrolmentCreate,
    db: Session,
    student: Student,
) -> Enrolment:
    db.scalar(select(Student.id).where(Student.id == student.id).with_for_update())
    course = db.get(Course, payload.course_code)
    if course is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    duplicate = db.scalar(
        select(Enrolment.id).where(
            Enrolment.student_id == student.id,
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
            Enrolment.student_id == student.id,
            Enrolment.academic_year == payload.academic_year,
            Enrolment.status == EnrolmentStatus.ZAPISANY,
            Course.semester == course.semester,
        )
    )
    current_credits = int(current_credits or 0)
    if current_credits + course.credits > ECTS_LIMIT_PER_SEMESTER:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Zápisom predmetu '{course.title}' ({course.credits} ECTS) by si prekročil "
                f"maximálny limit 34 ECTS na semester. Aktuálny stav: {current_credits} ECTS."
            ),
        )

    enrolment = Enrolment(
        student_id=student.id,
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

    result = db.scalar(
        select(Enrolment)
        .options(selectinload(Enrolment.course), selectinload(Enrolment.grade))
        .where(Enrolment.id == enrolment.id)
    )
    if result is None:
        raise RuntimeError("The enrollment was committed but could not be reloaded")
    return result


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
