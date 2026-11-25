from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from database import get_db
from models import Course, Enrolment, EnrolmentStatus, GradeType, SemesterType, Student
from routers.auth import require_student_role
from schemas import (
    CourseResponse,
    GradeDistribution,
    SemesterEctsStat,
    StudentAnalyticsResponse,
    StudentProfileResponse,
    StudentStudyPlanResponse,
    StudyPlanCourse,
    StudyPlanSemester,
)


router = APIRouter(prefix="/student", tags=["Student"])
GRADE_POINTS = {
    GradeType.A: 1.0,
    GradeType.B: 1.5,
    GradeType.C: 2.0,
    GradeType.D: 2.5,
    GradeType.E: 3.0,
    GradeType.FX: 4.0,
}
GRADE_CODES = tuple(GradeType)


def _student_enrolments(db: Session, student_id: int, academic_year: str) -> list[Enrolment]:
    statement = (
        select(Enrolment)
        .join(Course, Course.code == Enrolment.course_code)
        .options(selectinload(Enrolment.course), selectinload(Enrolment.grade))
        .where(
            Enrolment.student_id == student_id,
            Enrolment.academic_year == academic_year,
        )
        .order_by(Course.semester, Course.code)
    )
    return list(db.scalars(statement).all())


def _weighted_average(enrolments: list[Enrolment]) -> float | None:
    graded = [
        enrolment
        for enrolment in enrolments
        if enrolment.grade is not None and enrolment.grade.final_grade is not None
    ]
    credits = sum(enrolment.course.credits for enrolment in graded)
    if not credits:
        return None
    weighted_points = sum(
        GRADE_POINTS[enrolment.grade.final_grade] * enrolment.course.credits
        for enrolment in graded
        if enrolment.grade is not None and enrolment.grade.final_grade is not None
    )
    return round(weighted_points / credits, 2)


@router.get("/profile", response_model=StudentProfileResponse)
def student_profile(
    academic_year: str = Query(default="2026/2027"),
    db: Session = Depends(get_db),
    student: Student = Depends(require_student_role),
) -> StudentProfileResponse:
    enrolments = _student_enrolments(db, student.id, academic_year)
    return StudentProfileResponse(
        id=student.id,
        email=student.email,
        first_name=student.first_name,
        last_name=student.last_name,
        role="student",
        personal_number=student.personal_number,
        study_year=student.study_year,
        study_program=student.study_program,
        department=student.department,
        current_ects=sum(
            enrolment.course.credits
            for enrolment in enrolments
            if enrolment.status == EnrolmentStatus.ZAPISANY
        ),
        earned_ects=sum(
            enrolment.course.credits
            for enrolment in enrolments
            if enrolment.status == EnrolmentStatus.ABSOLVOVANY
        ),
        required_ects=34,
        weighted_average=_weighted_average(enrolments),
        completed_courses=sum(
            enrolment.status == EnrolmentStatus.ABSOLVOVANY for enrolment in enrolments
        ),
    )


@router.get("/study-plan", response_model=StudentStudyPlanResponse)
def student_study_plan(
    academic_year: str = Query(default="2026/2027"),
    db: Session = Depends(get_db),
    student: Student = Depends(require_student_role),
) -> StudentStudyPlanResponse:
    enrolments = _student_enrolments(db, student.id, academic_year)
    enrolments_by_course = {enrolment.course_code: enrolment for enrolment in enrolments}
    courses = list(
        db.scalars(
            select(Course)
            .options(selectinload(Course.guarantor), selectinload(Course.timetable_slots))
            .order_by(Course.semester, Course.code)
        ).all()
    )

    semester_plans: list[StudyPlanSemester] = []
    for semester in SemesterType:
        planned_courses = []
        enrolled_ects = 0
        completed_ects = 0
        for course in courses:
            if course.semester != semester:
                continue
            enrolment = enrolments_by_course.get(course.code)
            if enrolment is None:
                state = "RECOMMENDED"
            elif enrolment.status == EnrolmentStatus.ABSOLVOVANY:
                state = "COMPLETED"
            elif enrolment.status == EnrolmentStatus.NEABSOLVOVANY:
                state = "NOT_COMPLETED"
            else:
                state = "ENROLLED"

            if enrolment is not None:
                enrolled_ects += course.credits
                if enrolment.status == EnrolmentStatus.ABSOLVOVANY:
                    completed_ects += course.credits
            planned_courses.append(
                StudyPlanCourse(
                    course=CourseResponse.model_validate(course),
                    state=state,
                    status=enrolment.status if enrolment else None,
                    grade=enrolment.grade.final_grade if enrolment and enrolment.grade else None,
                    midterm_points=(
                        enrolment.grade.midterm_points
                        if enrolment and enrolment.grade
                        else None
                    ),
                    exam_points=(
                        enrolment.grade.exam_points if enrolment and enrolment.grade else None
                    ),
                )
            )
        semester_plans.append(
            StudyPlanSemester(
                semester=semester,
                enrolled_ects=enrolled_ects,
                completed_ects=completed_ects,
                courses=planned_courses,
            )
        )

    return StudentStudyPlanResponse(
        academic_year=academic_year,
        required_ects=34,
        semesters=semester_plans,
    )


@router.get("/analytics", response_model=StudentAnalyticsResponse)
def student_analytics(
    academic_year: str = Query(default="2026/2027"),
    db: Session = Depends(get_db),
    student: Student = Depends(require_student_role),
) -> StudentAnalyticsResponse:
    enrolments = _student_enrolments(db, student.id, academic_year)
    distribution = {grade.name: 0 for grade in GRADE_CODES}
    semester_stats = []
    for grade in GRADE_CODES:
        distribution[grade.name] = sum(
            enrolment.grade is not None and enrolment.grade.final_grade == grade
            for enrolment in enrolments
        )

    for semester in SemesterType:
        semester_enrolments = [
            enrolment for enrolment in enrolments if enrolment.course.semester == semester
        ]
        semester_stats.append(
            SemesterEctsStat(
                semester=semester,
                enrolled_ects=sum(item.course.credits for item in semester_enrolments),
                completed_ects=sum(
                    item.course.credits
                    for item in semester_enrolments
                    if item.status == EnrolmentStatus.ABSOLVOVANY
                ),
            )
        )

    return StudentAnalyticsResponse(
        grade_distribution=GradeDistribution(**distribution),
        semester_ects=semester_stats,
        weighted_average=_weighted_average(enrolments),
    )
