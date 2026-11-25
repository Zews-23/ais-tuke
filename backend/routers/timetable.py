from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from database import get_db
from models import Course, Enrolment, EnrolmentStatus, Student, Teacher, TimetableSlot
from routers.auth import require_student_role, require_teacher_role
from schemas import TimetableSlotResponse


router = APIRouter(prefix="/timetable", tags=["Timetable"])
DEFAULT_ACADEMIC_YEAR = "2026/2027"


def _slot_response(slot: TimetableSlot, student_count: int | None = None) -> TimetableSlotResponse:
    teacher = slot.teacher
    teacher_name = " ".join(
        part
        for part in (
            teacher.title_before,
            teacher.first_name,
            teacher.last_name,
            teacher.title_after,
        )
        if part
    )
    return TimetableSlotResponse(
        id=slot.id,
        course_code=slot.course.code,
        course_title=slot.course.title,
        day_of_week=slot.day_of_week,
        start_time=slot.start_time,
        end_time=slot.end_time,
        slot_type=slot.slot_type,
        room=slot.room,
        teacher_id=teacher.id,
        teacher_name=teacher_name,
        student_count=student_count,
    )


@router.get("/student", response_model=list[TimetableSlotResponse])
def student_timetable(
    academic_year: str = Query(default=DEFAULT_ACADEMIC_YEAR),
    db: Session = Depends(get_db),
    student: Student = Depends(require_student_role),
) -> list[TimetableSlotResponse]:
    slots = db.scalars(
        select(TimetableSlot)
        .join(Course, Course.code == TimetableSlot.course_code)
        .join(Enrolment, Enrolment.course_code == Course.code)
        .options(
            selectinload(TimetableSlot.course),
            selectinload(TimetableSlot.teacher),
        )
        .where(
            Enrolment.student_id == student.id,
            Enrolment.status == EnrolmentStatus.ZAPISANY,
            Enrolment.academic_year == academic_year,
        )
        .order_by(TimetableSlot.day_of_week, TimetableSlot.start_time)
    ).all()
    return [_slot_response(slot) for slot in slots]


@router.get("/teacher", response_model=list[TimetableSlotResponse])
def teacher_timetable(
    db: Session = Depends(get_db),
    teacher: Teacher = Depends(require_teacher_role),
) -> list[TimetableSlotResponse]:
    slots = db.scalars(
        select(TimetableSlot)
        .join(Course, Course.code == TimetableSlot.course_code)
        .options(
            selectinload(TimetableSlot.course),
            selectinload(TimetableSlot.teacher),
        )
        .where(
            (TimetableSlot.teacher_id == teacher.id)
            | (Course.guarantor_id == teacher.id)
        )
        .order_by(TimetableSlot.day_of_week, TimetableSlot.start_time)
    ).all()
    student_counts = {
        course_code: count
        for course_code, count in db.execute(
            select(Enrolment.course_code, func.count(Enrolment.id))
            .where(Enrolment.status == EnrolmentStatus.ZAPISANY)
            .group_by(Enrolment.course_code)
        )
    }
    return [
        _slot_response(slot, student_counts.get(slot.course_code, 0))
        for slot in slots
    ]
