export type UserRole = 'teacher' | 'student';

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  isFirstLogin?: boolean;
}

export interface Student extends User {
  faceImage?: string;
  faceId?: string; // Add this property for face recognition
  isFirstLogin: boolean;
}

export interface AttendanceRecord {
  date: string;
  studentId: string;
  studentName: string;
  status: 'present' | 'absent';
  timestamp: string;
}

export interface TimetableEntry {
  time: string;
  subject: string;
  location: string;
}

export interface Timetable {
  [day: string]: TimetableEntry[];
}

export interface MarkRecord {
  semester: string;
  subject: string;
  marks: number;
  grade: string;
  credits: number;
}

export interface FeeRecord {
  id: string;
  description: string;
  amount: number;
  dueDate: string;
  status: 'Paid' | 'Pending' | 'Overdue';
  paymentDate: string | null;
}

export interface LibraryBook {
  id: string;
  title: string;
  confirmDate: string;
  returnDate: string;
  status: 'Borrowed' | 'Returned';
}

export interface StudentDetails {
  id: string;
  program: string;
  batch: string;
  semester: number;
  cgpa: number;
  attendance_percentage: number;
}
