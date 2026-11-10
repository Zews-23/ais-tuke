export const ECTS_LIMIT = 34

export const AUTH_TOKEN_KEY = 'ais_token'
export const AUTH_ROLE_KEY = 'ais_user_role'

export type Grade = 'A' | 'B' | 'C' | 'D' | 'E' | 'FX'

export type SubjectType = 'povinný' | 'povinne voliteľný' | 'výberový'
export type Semester = 'zimný' | 'letný'

export interface Department {
  code: string
  name: string
}

export const departments: Department[] = [
  { code: 'KPI', name: 'Katedra počítačov a informatiky' },
  { code: 'KKUI', name: 'Katedra kybernetiky a umelej inteligencie' },
  { code: 'KM', name: 'Katedra matematiky a teoretickej informatiky' },
  { code: 'KEMT', name: 'Katedra elektroniky a multimediálnych telekomunikácií' },
]

export interface Subject {
  code: string
  name: string
  description: string
  department: string
  type: SubjectType
  semester: Semester
  ects: number
  guarantor: string
}

export interface Enrolment {
  code: string
  continuousPoints: number
  examPoints: number | null
  grade: Grade | null
}

export const subjectCatalog: Subject[] = [
  { code: 'KPI/AIS', name: 'Architektúra informačných systémov', description: 'Návrh viacvrstvových a distribuovaných architektúr IS.', department: 'KPI', type: 'povinný', semester: 'zimný', ects: 6, guarantor: 'doc. Ing. Martin Kováč, PhD.' },
  { code: 'KM/MAT2', name: 'Matematika II', description: 'Integrálny počet, rady a diferenciálne rovnice.', department: 'KM', type: 'povinný', semester: 'zimný', ects: 8, guarantor: 'prof. RNDr. Eva Tóthová, CSc.' },
  { code: 'KKUI/UI', name: 'Umelá inteligencia', description: 'Prehľadávanie stavového priestoru, logika a plánovanie.', department: 'KKUI', type: 'povinne voliteľný', semester: 'zimný', ects: 6, guarantor: 'doc. Ing. Lucia Bartková, PhD.' },
  { code: 'KPI/TP', name: 'Tímový projekt', description: 'Agilný vývoj softvéru v študentských tímoch.', department: 'KPI', type: 'povinný', semester: 'zimný', ects: 4, guarantor: 'Ing. Tomáš Šimko, PhD.' },
  { code: 'KPI/DB', name: 'Databázové systémy', description: 'Relačný model, SQL, normalizácia a transakcie.', department: 'KPI', type: 'povinný', semester: 'zimný', ects: 5, guarantor: 'Ing. Peter Horváth, PhD.' },
  { code: 'KPI/PS', name: 'Počítačové siete', description: 'Model TCP/IP, smerovanie a sieťová bezpečnosť.', department: 'KPI', type: 'povinný', semester: 'zimný', ects: 6, guarantor: 'doc. Ing. Michal Varga, PhD.' },
  { code: 'KPI/SI', name: 'Softvérové inžinierstvo', description: 'Životný cyklus softvéru, modelovanie v UML a testovanie.', department: 'KPI', type: 'povinne voliteľný', semester: 'zimný', ects: 10, guarantor: 'prof. Ing. Jana Kollárová, PhD.' },
  { code: 'KPI/WT', name: 'Webové technológie', description: 'Moderné frontendové a serverové webové aplikácie.', department: 'KPI', type: 'povinne voliteľný', semester: 'zimný', ects: 5, guarantor: 'Ing. Andrej Polák, PhD.' },
  { code: 'KEMT/MM', name: 'Multimediálne systémy', description: 'Kódovanie obrazu, zvuku a streamovanie médií.', department: 'KEMT', type: 'výberový', semester: 'zimný', ects: 4, guarantor: 'doc. Ing. Roman Hudák, PhD.' },
  { code: 'KPI/PRAX', name: 'Odborná prax', description: 'Semestrálna stáž v partnerskej IT spoločnosti.', department: 'KPI', type: 'výberový', semester: 'zimný', ects: 12, guarantor: 'Ing. Katarína Lukáčová, PhD.' },
  { code: 'KKUI/SU', name: 'Strojové učenie', description: 'Klasifikácia, regresia a neurónové siete v praxi.', department: 'KKUI', type: 'povinne voliteľný', semester: 'letný', ects: 6, guarantor: 'doc. Ing. Lucia Bartková, PhD.' },
  { code: 'KM/PAS', name: 'Pravdepodobnosť a štatistika', description: 'Náhodné veličiny, odhady a testovanie hypotéz.', department: 'KM', type: 'povinný', semester: 'letný', ects: 6, guarantor: 'RNDr. Igor Benko, PhD.' },
  { code: 'KPI/OS', name: 'Operačné systémy', description: 'Procesy, plánovanie, pamäť a súborové systémy.', department: 'KPI', type: 'povinný', semester: 'letný', ects: 6, guarantor: 'doc. Ing. Martin Kováč, PhD.' },
  { code: 'KEMT/SS', name: 'Spracovanie signálov', description: 'Číslicové filtre, Fourierova transformácia a spektrá.', department: 'KEMT', type: 'výberový', semester: 'letný', ects: 5, guarantor: 'Ing. Roman Hudák, PhD.' },
]

export const initialEnrolments: Enrolment[] = [
  { code: 'KPI/AIS', continuousPoints: 35, examPoints: 52, grade: 'A' },
  { code: 'KM/MAT2', continuousPoints: 30.5, examPoints: 44, grade: 'B' },
  { code: 'KKUI/UI', continuousPoints: 26, examPoints: null, grade: null },
  { code: 'KPI/TP', continuousPoints: 18, examPoints: null, grade: null },
]

export function findDepartment(code: string): Department | undefined {
  return departments.find((d) => d.code === code)
}

export function findSubject(code: string): Subject | undefined {
  return subjectCatalog.find((subject) => subject.code === code)
}

export type ClassKind = 'Prednáška' | 'Cvičenie' | 'Laboratórium'

export interface TimetableEntry {
  id: string
  code: string
  title: string
  kind: ClassKind
  day: 0 | 1 | 2 | 3 | 4
  start: number
  end: number
  room: string
}

export const weekDays = ['Pondelok', 'Utorok', 'Streda', 'Štvrtok', 'Piatok'] as const

export const timetable: TimetableEntry[] = [
  { id: 't1', code: 'KPI/AIS', title: 'Architektúra informačných systémov', kind: 'Prednáška', day: 0, start: 9, end: 11, room: 'P27' },
  { id: 't2', code: 'KPI/DB', title: 'Databázové systémy', kind: 'Cvičenie', day: 0, start: 13, end: 15, room: 'L9-B521' },
  { id: 't3', code: 'KM/MAT2', title: 'Matematika II', kind: 'Prednáška', day: 1, start: 8, end: 10, room: 'BS-P1' },
  { id: 't4', code: 'KPI/AIS', title: 'Architektúra informačných systémov', kind: 'Cvičenie', day: 1, start: 14, end: 16, room: 'L9-B527' },
  { id: 't5', code: 'KPI/SI', title: 'Softvérové inžinierstvo', kind: 'Prednáška', day: 2, start: 10, end: 12, room: 'P25' },
  { id: 't6', code: 'KM/MAT2', title: 'Matematika II', kind: 'Cvičenie', day: 2, start: 15, end: 17, room: 'V4-102' },
  { id: 't7', code: 'KPI/DB', title: 'Databázové systémy', kind: 'Prednáška', day: 3, start: 9, end: 11, room: 'P27' },
  { id: 't8', code: 'KPI/SI', title: 'Softvérové inžinierstvo', kind: 'Laboratórium', day: 3, start: 13, end: 16, room: 'L9-A015' },
  { id: 't9', code: 'KPI/TP', title: 'Tímový projekt', kind: 'Cvičenie', day: 4, start: 10, end: 12, room: 'L9-B523' },
]

export type ExamStatus = 'hodnotené' | 'prihlásený' | 'čaká na hodnotenie' | 'nesplnené'

export interface ExamTerm {
  id: string
  code: string
  title: string
  date: string
  time: string
  room: string
  attempt: '1. riadny' | '1. opravný' | '2. opravný'
  status: ExamStatus
  result?: string
}

export const examTerms: ExamTerm[] = [
  { id: 'e1', code: 'KPI/AIS', title: 'Architektúra informačných systémov', date: '2027-01-12', time: '09:00', room: 'P27', attempt: '1. riadny', status: 'hodnotené', result: 'A (87 b)' },
  { id: 'e2', code: 'KM/MAT2', title: 'Matematika II', date: '2027-01-15', time: '08:00', room: 'BS-P1', attempt: '1. riadny', status: 'hodnotené', result: 'B (74.5 b)' },
  { id: 'e3', code: 'KPI/SI', title: 'Softvérové inžinierstvo', date: '2027-01-19', time: '10:00', room: 'P25', attempt: '1. riadny', status: 'hodnotené', result: 'A (92.5 b)' },
  { id: 'e4', code: 'KPI/DB', title: 'Databázové systémy', date: '2027-01-22', time: '13:00', room: 'L9-B521', attempt: '1. riadny', status: 'čaká na hodnotenie' },
  { id: 'e5', code: 'KPI/TP', title: 'Tímový projekt', date: '2027-01-27', time: '10:00', room: 'L9-B523', attempt: '1. riadny', status: 'prihlásený' },
]

export interface StudentDocument {
  id: string
  name: string
  description: string
  issued: string
  fileName: string
}

export const studentDocuments: StudentDocument[] = [
  { id: 'd1', name: 'Potvrdenie o návšteve školy', description: 'Pre úrady, Sociálnu poisťovňu a zamestnávateľa', issued: '2026-09-21', fileName: 'potvrdenie-o-navsteve-skoly.txt' },
  { id: 'd2', name: 'Výpis z výsledkov štúdia', description: 'Prehľad absolvovaných predmetov a hodnotení', issued: '2026-11-02', fileName: 'vypis-vysledkov-studia.txt' },
  { id: 'd3', name: 'Žiadosť o ubytovanie', description: 'Formulár pre študentské domovy TUKE', issued: '2026-06-15', fileName: 'ziadost-o-ubytovanie.txt' },
  { id: 'd4', name: 'Rozhodnutie o prijatí', description: 'Rozhodnutie o prijatí na štúdium', issued: '2025-07-10', fileName: 'rozhodnutie-o-prijati.txt' },
]

export const student = {
  name: 'Ján Novák',
  role: 'Študent',
  personalNumber: '123456',
  programme: 'Informatika, 2. roč. Bc.',
  initials: 'JN',
}

export function formatDate(iso: string): string {
  const [year, month, day] = iso.split('-')
  return `${Number(day)}. ${Number(month)}. ${year}`
}
