from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from database import get_db
from models import (
    Course,
    Enrolment,
    EnrolmentStatus,
    Grade,
    GradeType,
    Teacher,
)
from routers.auth import require_teacher_role
from schemas import GradeInput, GradeResponse, GradeSubmission


router = APIRouter(prefix="/grades", tags=["Grades"])


def save_grade(
    enrolment_id: int,
    payload: GradeInput,
    db: Session,
    teacher: Teacher,
) -> Grade:
    enrolment = db.scalar(
        select(Enrolment)
        .join(Course, Course.code == Enrolment.course_code)
        .options(selectinload(Enrolment.grade))
        .where(
            Enrolment.id == enrolment_id,
            Course.guarantor_id == teacher.id,
        )
    )
    if enrolment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Enrolment not found")

    grade = enrolment.grade
    if grade is None:
        grade = Grade(enrolment_id=enrolment.id, teacher_id=teacher.id)
        db.add(grade)

    grade.midterm_points = payload.midterm_points
    grade.exam_points = payload.exam_points
    grade.final_grade = payload.final_grade
    if payload.final_grade is None:
        enrolment.status = EnrolmentStatus.ZAPISANY
    elif payload.final_grade == GradeType.FX:
        enrolment.status = EnrolmentStatus.NEABSOLVOVANY
    else:
        enrolment.status = EnrolmentStatus.ABSOLVOVANY

    db.commit()
    db.refresh(grade)
    return grade


@router.post("", response_model=GradeResponse, status_code=status.HTTP_201_CREATED)
def create_grade(
    payload: GradeSubmission,
    db: Session = Depends(get_db),
    teacher: Teacher = Depends(require_teacher_role),
) -> Grade:
    return save_grade(payload.enrolment_id, payload, db, teacher)


@router.put("/{enrolment_id}", response_model=GradeResponse)
def update_grade(
    enrolment_id: int,
    payload: GradeInput,
    db: Session = Depends(get_db),
    teacher: Teacher = Depends(require_teacher_role),
) -> Grade:
    return save_grade(enrolment_id, payload, db, teacher)
