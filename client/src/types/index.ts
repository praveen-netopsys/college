export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'FINANCE_OFFICER' | 'FACULTY' | 'STUDENT';

export type StudentStatus = 'ACTIVE' | 'SUSPENDED' | 'GRADUATED' | 'DROPPED';
export type FacultyStatus = 'ACTIVE' | 'ON_LEAVE' | 'RESIGNED';
export type FeeStatus = 'PAID' | 'PARTIAL' | 'PENDING' | 'OVERDUE';
export type PaymentMode = 'UPI' | 'CARD' | 'NET_BANKING' | 'CASH' | 'CHEQUE' | 'DD';
export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';

export interface User {
  id: string;
  email: string;
  fullName: string;
  phone?: string | null;
  role: Role;
  isActive?: boolean;
  lastLoginAt?: string | null;
  studentProfile?: {
    id: string;
    rollNumber: string;
    departmentId: string;
    programId: string;
    currentSemester: number;
  } | null;
  facultyProfile?: {
    id: string;
    employeeId: string;
    departmentId: string;
    designation: string;
  } | null;
}

export interface AcademicYear {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

export interface Department {
  id: string;
  code: string;
  name: string;
  hodName?: string | null;
  _count?: {
    programs: number;
    courses: number;
    students: number;
    faculty: number;
  };
}

export interface Program {
  id: string;
  code: string;
  name: string;
  degreeType: 'UG' | 'PG';
  durationYears: number;
  totalSemesters: number;
  departmentId: string;
  department?: { id: string; code: string; name: string };
  _count?: { courses: number; students: number };
}

export interface Course {
  id: string;
  code: string;
  title: string;
  credits: number;
  semesterNumber: number;
  programId: string;
  departmentId: string;
  facultyId?: string | null;
  department?: { id: string; code: string; name: string };
  program?: { id: string; code: string; name: string };
  faculty?: { id: string; user: { fullName: string } } | null;
}

export interface Student {
  id: string;
  userId: string;
  rollNumber: string;
  admissionNumber: string;
  programId: string;
  departmentId: string;
  academicYearId: string;
  currentSemester: number;
  section: string;
  batch: string;
  gender?: string | null;
  guardianName?: string | null;
  guardianPhone?: string | null;
  address?: string | null;
  status: StudentStatus;
  admissionDate: string;
  user: { id: string; email: string; fullName: string; phone?: string | null; isActive: boolean };
  department: { id: string; code: string; name: string };
  program: { id: string; code: string; name: string };
  academicYear: { id: string; name: string };
}

export interface Faculty {
  id: string;
  userId: string;
  employeeId: string;
  departmentId: string;
  designation: string;
  qualification: string;
  specialization?: string | null;
  joiningDate: string;
  salary: string | number;
  status: FacultyStatus;
  user: { id: string; email: string; fullName: string; phone?: string | null; isActive: boolean };
  department: { id: string; code: string; name: string };
  courses?: { id: string; code: string; title: string }[];
}

export interface FeeStructure {
  id: string;
  name: string;
  programId: string;
  academicYearId: string;
  semesterNumber: number;
  tuitionFee: string | number;
  labFee: string | number;
  libraryFee: string | number;
  examFee: string | number;
  otherFee: string | number;
  totalAmount: string | number;
  dueDate: string;
  program: { id: string; code: string; name: string };
  academicYear: { id: string; name: string };
  _count?: { ledgers: number };
}

export interface StudentFeeLedger {
  id: string;
  studentId: string;
  feeStructureId: string;
  totalDue: string | number;
  discount: string | number;
  totalPaid: string | number;
  balance: string | number;
  status: FeeStatus;
  student: {
    rollNumber: string;
    user: { fullName: string; email: string };
    program: { code: string; name: string };
    department: { code: string };
  };
  feeStructure: { id: string; name: string; semesterNumber: number; dueDate: string };
}

export interface FeeTransaction {
  id: string;
  receiptNumber: string;
  amount: string | number;
  paymentMode: PaymentMode;
  referenceNo?: string | null;
  remarks?: string | null;
  paidAt: string;
  status: string;
  student: {
    rollNumber: string;
    user: { fullName: string };
    program: { code: string };
  };
  ledger: { feeStructure: { name: string } };
  collectedBy?: { fullName: string } | null;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  category: 'GENERAL' | 'ACADEMIC' | 'EXAM' | 'FEES' | 'EVENT';
  targetRole?: Role | null;
  isPinned: boolean;
  publishedAt: string;
  department?: { code: string; name: string } | null;
  publishedBy?: { fullName: string; role: Role };
}

export interface AuditLog {
  id: string;
  userEmail?: string | null;
  userRole?: Role | null;
  action: string;
  entity: string;
  entityId?: string | null;
  method: string;
  path: string;
  statusCode: number;
  ipAddress?: string | null;
  details?: Record<string, unknown> | null;
  createdAt: string;
}

export interface PaginatedResult<T> {
  items: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
