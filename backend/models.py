from datetime import datetime, timezone
from enum import Enum

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    Enum as SqlEnum,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base


def _enum_values(enum_class: type[Enum]) -> list[str]:
    return [member.value for member in enum_class]


class UserRole(str, Enum):
    STUDENT = "STUDENT"
    TEACHER = "TEACHER"
    ADMIN = "ADMIN"


class SemesterType(str, Enum):
    ZIMNY = "ZIMNY"
    LETNY = "LETNY"


class EnrolmentStatus(str, Enum):
    ZAPISANY = "ZAPISANY"
    ABSOLVOVANY = "ABSOLVOVANY"
    NEABSOLVOVANY = "NEABSOLVOVANY"


class GradeType(str, Enum):
    A = "A"
    B = "B"
    C = "C"
    D = "D"
    E = "E"
    FX = "FX"


class DayOfWeek(str, Enum):
    MON = "MON"
    TUE = "TUE"
    WED = "WED"
    THU = "THU"
    FRI = "FRI"


class TimetableSlotType(str, Enum):
    LECTURE = "LECTURE"
    LABORATORY = "LABORATORY"


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    first_name: Mapped[str] = mapped_column(String(100), nullable=False)
    last_name: Mapped[str] = mapped_column(String(100), nullable=False)
    role: Mapped[UserRole] = mapped_column(
        SqlEnum(UserRole, name="user_role", values_callable=_enum_values),
        nullable=False,
        index=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )

    __mapper_args__ = {
        "polymorphic_on": role,
        "polymorphic_identity": UserRole.ADMIN,
    }


class Student(User):
    personal_number: Mapped[str | None] = mapped_column(String(30), unique=True, nullable=True)
    study_year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    study_program: Mapped[str | None] = mapped_column(String(150), nullable=True)
    department: Mapped[str | None] = mapped_column(String(150), nullable=True)

    enrolments: Mapped[list["Enrolment"]] = relationship(
        back_populates="student",
        cascade="all, delete-orphan",
        foreign_keys="Enrolment.student_id",
    )

    __mapper_args__ = {"polymorphic_identity": UserRole.STUDENT}


class Teacher(User):
    title_before: Mapped[str | None] = mapped_column(String(50), nullable=True)
    title_after: Mapped[str | None] = mapped_column(String(50), nullable=True)
    department: Mapped[str | None] = mapped_column(use_existing_column=True)

    guaranteed_courses: Mapped[list["Course"]] = relationship(
        back_populates="guarantor",
        foreign_keys="Course.guarantor_id",
    )
    given_grades: Mapped[list["Grade"]] = relationship(
        back_populates="teacher",
        foreign_keys="Grade.teacher_id",
    )

    __mapper_args__ = {"polymorphic_identity": UserRole.TEACHER}


class Course(Base):
    __tablename__ = "courses"
    __table_args__ = (CheckConstraint("credits BETWEEN 1 AND 30", name="ck_courses_credits"),)

    code: Mapped[str] = mapped_column(String(30), primary_key=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    credits: Mapped[int] = mapped_column(Integer, nullable=False)
    semester: Mapped[SemesterType] = mapped_column(
        SqlEnum(SemesterType, name="semester_type", values_callable=_enum_values),
        nullable=False,
    )
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    guarantor_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)

    guarantor: Mapped[Teacher] = relationship(
        back_populates="guaranteed_courses",
        foreign_keys=[guarantor_id],
    )
    enrolments: Mapped[list["Enrolment"]] = relationship(
        back_populates="course",
        cascade="all, delete-orphan",
    )
    timetable_slots: Mapped[list["TimetableSlot"]] = relationship(
        back_populates="course",
        cascade="all, delete-orphan",
        order_by="TimetableSlot.day_of_week, TimetableSlot.start_time",
    )

    @property
    def guarantor_name(self) -> str:
        parts = [
            self.guarantor.title_before,
            self.guarantor.first_name,
            self.guarantor.last_name,
            self.guarantor.title_after,
        ]
        return " ".join(part for part in parts if part)

    @property
    def room(self) -> str | None:
        return self.timetable_slots[0].room if self.timetable_slots else None


class Enrolment(Base):
    __tablename__ = "enrolments"
    __table_args__ = (
        UniqueConstraint(
            "student_id", "course_code", "academic_year", name="uq_enrolment_student_course_year"
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False, index=True)
    course_code: Mapped[str] = mapped_column(ForeignKey("courses.code"), nullable=False)
    academic_year: Mapped[str] = mapped_column(String(9), nullable=False)
    status: Mapped[EnrolmentStatus] = mapped_column(
        SqlEnum(EnrolmentStatus, name="enrolment_status", values_callable=_enum_values),
        default=EnrolmentStatus.ZAPISANY,
        nullable=False,
    )
    enrolled_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )

    student: Mapped[Student] = relationship(
        back_populates="enrolments",
        foreign_keys=[student_id],
    )
    course: Mapped[Course] = relationship(back_populates="enrolments")
    grade: Mapped["Grade | None"] = relationship(
        back_populates="enrolment",
        uselist=False,
        cascade="all, delete-orphan",
    )


class Grade(Base):
    __tablename__ = "grades"
    __table_args__ = (
        CheckConstraint(
            "midterm_points IS NULL OR midterm_points BETWEEN 0 AND 40",
            name="ck_grades_midterm_points",
        ),
        CheckConstraint(
            "exam_points IS NULL OR exam_points BETWEEN 0 AND 60",
            name="ck_grades_exam_points",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    enrolment_id: Mapped[int] = mapped_column(
        ForeignKey("enrolments.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    teacher_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    midterm_points: Mapped[float | None] = mapped_column(nullable=True)
    exam_points: Mapped[float | None] = mapped_column(nullable=True)
    final_grade: Mapped[GradeType | None] = mapped_column(
        SqlEnum(GradeType, name="grade_type", values_callable=_enum_values), nullable=True
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    enrolment: Mapped[Enrolment] = relationship(back_populates="grade")
    teacher: Mapped[Teacher] = relationship(back_populates="given_grades", foreign_keys=[teacher_id])


class TimetableSlot(Base):
    __tablename__ = "timetable_slots"
    __table_args__ = (
        CheckConstraint("start_time < end_time", name="ck_timetable_slot_time_order"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    course_code: Mapped[str] = mapped_column(ForeignKey("courses.code"), nullable=False, index=True)
    day_of_week: Mapped[DayOfWeek] = mapped_column(
        SqlEnum(DayOfWeek, name="day_of_week", values_callable=_enum_values),
        nullable=False,
        index=True,
    )
    start_time: Mapped[str] = mapped_column(String(5), nullable=False)
    end_time: Mapped[str] = mapped_column(String(5), nullable=False)
    slot_type: Mapped[TimetableSlotType] = mapped_column(
        SqlEnum(TimetableSlotType, name="timetable_slot_type", values_callable=_enum_values),
        nullable=False,
    )
    room: Mapped[str] = mapped_column(String(50), nullable=False)
    teacher_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False, index=True)

    course: Mapped[Course] = relationship(back_populates="timetable_slots")
    teacher: Mapped[Teacher] = relationship(foreign_keys=[teacher_id])
