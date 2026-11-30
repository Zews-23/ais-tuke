export type UserRole = 'student' | 'teacher' | 'admin'
export type Semester = 'ZIMNY' | 'LETNY'
export type EnrolmentStatus = 'ZAPISANY' | 'ABSOLVOVANY' | 'NEABSOLVOVANY'
export type GradeType = 'A' | 'B' | 'C' | 'D' | 'E' | 'FX'

export interface UserProfile {
  id: number
  email: string
  first_name: string
  last_name: string
  role: UserRole
  personal_number: string | null
  study_year: number | null
  study_program: string | null
  title_before: string | null
  title_after: string | null
  department: string | null
}

export interface TokenResponse {
  access_token: string
  token_type: string
}

export interface Course {
  code: string
  title: string
  credits: number
  semester: Semester
  guarantor_id: number
  description: string | null
  guarantor_name: string | null
  room: string | null
}

export interface Grade {
  id: number
  midterm_points: number | null
  exam_points: number | null
  final_grade: GradeType | null
  updated_at: string
}

export interface Enrolment {
  id: number
  academic_year: string
  status: EnrolmentStatus
  course: Course
  grade: Grade | null
}

export interface StudentRosterEntry {
  enrolment_id: number
  academic_year: string
  status: EnrolmentStatus
  student: Pick<UserProfile, 'id' | 'email' | 'first_name' | 'last_name' | 'personal_number' | 'study_year' | 'study_program'>
  grade: Grade | null
}

export interface TeacherOverview {
  course_count: number
  student_count: number
  pending_grade_count: number
}

export interface AdminOverview {
  user_count: number
  student_count: number
  teacher_count: number
  course_count: number
  enrolment_count: number
  pending_grade_count: number
}

export interface StudentProfile extends UserProfile {
  current_ects: number
  earned_ects: number
  required_ects: number
  weighted_average: number | null
  completed_courses: number
}

export interface TimetableSlot {
  id: number
  course_code: string
  course_title: string
  day_of_week: 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI'
  start_time: string
  end_time: string
  slot_type: 'LECTURE' | 'LABORATORY'
  room: string
  teacher_id: number
  teacher_name: string
  student_count: number | null
}

export interface StudyPlanCourse {
  course: Course
  state: 'RECOMMENDED' | 'ENROLLED' | 'COMPLETED' | 'NOT_COMPLETED'
  status: EnrolmentStatus | null
  grade: GradeType | null
  midterm_points: number | null
  exam_points: number | null
}

export interface StudyPlanSemester {
  semester: Semester
  enrolled_ects: number
  completed_ects: number
  courses: StudyPlanCourse[]
}

export interface StudentStudyPlan {
  academic_year: string
  required_ects: number
  semesters: StudyPlanSemester[]
}

export interface StudentAnalytics {
  grade_distribution: Record<GradeType, number>
  semester_ects: Array<{
    semester: Semester
    enrolled_ects: number
    completed_ects: number
  }>
  weighted_average: number | null
}

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? '/api'
export const AUTH_TOKEN_KEY = 'ais_token'
export const ACADEMIC_YEAR = '2026/2027'

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
    this.name = 'ApiError'
  }
}

function formatDetail(detail: unknown): string | null {
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    const messages = detail
      .map((item) => {
        if (typeof item === 'string') return item
        if (typeof item === 'object' && item !== null && 'msg' in item) {
          return String(item.msg)
        }
        return null
      })
      .filter((message): message is string => message !== null)
    return messages.length ? messages.join('; ') : null
  }
  if (typeof detail === 'object' && detail !== null && 'msg' in detail) {
    return String(detail.msg)
  }
  return null
}

export function translateApiError(error: unknown): string {
  const status = error instanceof ApiError ? error.status : null
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'detail' in error
        ? formatDetail(error.detail) ?? ''
        : typeof error === 'string'
          ? error
          : ''
  const normalizedMessage = message.toLocaleLowerCase()

  if (status === 401 || normalizedMessage.includes('incorrect email or password')) {
    return 'Nesprávny e-mail alebo heslo.'
  }
  if (normalizedMessage.includes('credit') || normalizedMessage.includes('34')) {
    return 'Prekročený kreditový limit (max. 34 ECTS).'
  }
  if (normalizedMessage.includes('already enrolled')) {
    return 'Na tento predmet ste už zapísaný.'
  }
  if (status === 403) return 'Nemáte oprávnenie na vykonanie tejto akcie.'
  if (status === 422) return 'Neplatné vstupné údaje. Skontrolujte vyplnené polia.'
  if (
    status === 500 ||
    error instanceof TypeError ||
    normalizedMessage.includes('failed to fetch') ||
    normalizedMessage.includes('network')
  ) {
    return 'Chyba servera. Skúste to znova neskôr.'
  }
  if (error instanceof ApiError) return 'Požiadavka zlyhala. Skúste to znova.'
  if (error instanceof Error && error.message.trim()) return error.message
  return 'Požiadavka zlyhala. Skúste to znova.'
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string,
): Promise<T> {
  const headers = new Headers(options.headers)
  headers.set('Accept', 'application/json')
  if (options.body instanceof URLSearchParams) {
    headers.set('Content-Type', 'application/x-www-form-urlencoded')
  } else if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  const accessToken =
    token ??
    (typeof window !== 'undefined' ? window.localStorage.getItem(AUTH_TOKEN_KEY) : null)
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  })

  if (!response.ok) {
    let message = `Request failed (${response.status})`
    try {
      const body: { detail?: unknown; message?: unknown } = await response.json()
      message =
        formatDetail(body.detail) ??
        (typeof body.message === 'string' ? body.message : null) ??
        message
    } catch {
      message = response.statusText || message
    }
    throw new ApiError(message, response.status)
  }
  return response.json() as Promise<T>
}

export function roleOf(user: UserProfile): UserRole {
  return user.role
}
