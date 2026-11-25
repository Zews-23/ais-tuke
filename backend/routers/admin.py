from fastapi import APIRouter, Depends
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from database import get_db
from models import Course, Enrolment, Grade, User, UserRole
from routers.auth import require_admin_role
from schemas import AdminOverview


router = APIRouter(prefix="/admin", tags=["Administration"])


@router.get("/overview", response_model=AdminOverview)
def admin_overview(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin_role),
) -> AdminOverview:
    pending_grade_count = db.scalar(
        select(func.count(Enrolment.id))
        .outerjoin(Grade, Grade.enrolment_id == Enrolment.id)
        .where(or_(Grade.id.is_(None), Grade.final_grade.is_(None)))
    ) or 0
    return AdminOverview(
        user_count=db.scalar(select(func.count(User.id))) or 0,
        student_count=db.scalar(
            select(func.count(User.id)).where(User.role == UserRole.STUDENT)
        ) or 0,
        teacher_count=db.scalar(
            select(func.count(User.id)).where(User.role == UserRole.TEACHER)
        ) or 0,
        course_count=db.scalar(select(func.count(Course.code))) or 0,
        enrolment_count=db.scalar(select(func.count(Enrolment.id))) or 0,
        pending_grade_count=pending_grade_count,
    )
