from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from models import EnrolmentStatus, GradeType, SemesterType, UserRole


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


class StudentResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    personal_number: str
    study_year: int
    study_program: str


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
