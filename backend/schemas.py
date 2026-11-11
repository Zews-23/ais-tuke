from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

from models import (
    DayOfWeek,
    EnrolmentStatus,
    GradeType,
    SemesterType,
    TimetableSlotType,
    UserRole,
)


class UserBase(BaseModel):
    email: EmailStr
    first_name: str
    last_name: str


class UserCreate(UserBase):
    password: str = Field(min_length=8)
    role: UserRole = UserRole.STUDENT


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class LoginCredentials(BaseModel):
    username: str | None = None
    email: EmailStr | None = None
    password: str

    @model_validator(mode="after")
    def require_username_or_email(self) -> "LoginCredentials":
        if not self.username and not self.email:
            raise ValueError("username or email is required")
        return self

    @property
    def login_email(self) -> str:
        return self.email if self.email is not None else self.username or ""


class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    role: Literal["student", "teacher", "admin"]
    personal_number: str | None = None
    study_year: int | None = None
    study_program: str | None = None
    title_before: str | None = None
    title_after: str | None = None
    department: str | None = None

    @field_validator("role", mode="before")
    @classmethod
    def normalize_role(cls, value: UserRole | str) -> str:
        return value.value.lower() if isinstance(value, UserRole) else str(value).lower()


class StudentResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    personal_number: str | None
    study_year: int | None
    study_program: str | None


class CourseCreate(BaseModel):
    code: str
    title: str
    credits: int = Field(ge=1, le=30)
    semester: SemesterType
    guarantor_id: int
    description: str | None = None


class CourseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    code: str
    title: str
    credits: int
    semester: SemesterType
    guarantor_id: int
    description: str | None
    guarantor_name: str | None = None
    room: str | None = None


class GradeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    midterm_points: float | None
    exam_points: float | None
    final_grade: GradeType | None
    updated_at: datetime


class EnrolmentCreate(BaseModel):
    course_code: str
    academic_year: str = "2026/2027"


class EnrolmentDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    academic_year: str
    status: EnrolmentStatus
    course: CourseResponse
    grade: GradeResponse | None = None


class StudentRosterEntry(BaseModel):
    enrolment_id: int = Field(validation_alias="id")
    academic_year: str
    status: EnrolmentStatus
    student: StudentResponse
    grade: GradeResponse | None = None


class GradeInput(BaseModel):
    midterm_points: float | None = Field(default=None, ge=0, le=40)
    exam_points: float | None = Field(default=None, ge=0, le=60)
    final_grade: GradeType | None = None


class GradeSubmission(GradeInput):
    enrolment_id: int


class TeacherOverview(BaseModel):
    course_count: int
    student_count: int
    pending_grade_count: int


class AdminOverview(BaseModel):
    user_count: int
    student_count: int
    teacher_count: int
    course_count: int
    enrolment_count: int
    pending_grade_count: int


class StudentProfileResponse(UserResponse):
    current_ects: int
    earned_ects: int
    required_ects: int
    weighted_average: float | None
    completed_courses: int


class TimetableSlotResponse(BaseModel):
    id: int
    course_code: str
    course_title: str
    day_of_week: DayOfWeek
    start_time: str
    end_time: str
    slot_type: TimetableSlotType
    room: str
    teacher_id: int
    teacher_name: str
    student_count: int | None = None


class StudyPlanCourse(BaseModel):
    course: CourseResponse
    state: str
    status: EnrolmentStatus | None = None
    grade: GradeType | None = None
    midterm_points: float | None = None
    exam_points: float | None = None


class StudyPlanSemester(BaseModel):
    semester: SemesterType
    enrolled_ects: int
    completed_ects: int
    courses: list[StudyPlanCourse]


class StudentStudyPlanResponse(BaseModel):
    academic_year: str
    required_ects: int
    semesters: list[StudyPlanSemester]


class GradeDistribution(BaseModel):
    A: int
    B: int
    C: int
    D: int
    E: int
    FX: int


class SemesterEctsStat(BaseModel):
    semester: SemesterType
    enrolled_ects: int
    completed_ects: int


class StudentAnalyticsResponse(BaseModel):
    grade_distribution: GradeDistribution
    semester_ects: list[SemesterEctsStat]
    weighted_average: float | None
