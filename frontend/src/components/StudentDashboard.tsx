import React, { useState, useEffect } from 'react';
import { Student, AttendanceRecord, StudentDetails } from '../types';
import Camera from './Camera';
import Sidebar from './Sidebar';
import DashboardHome from './DashboardHome';
import TimeTable from './Academics/TimeTable';
import Marks from './Academics/Marks';
import Fees from './Admin/Fees';
import Library from './Resources/Library';
import { UserCircle, Menu, CheckCircle, AlertCircle } from 'lucide-react';
import { detectFace, verifyFace, registerStudentFace } from '../utils/faceApi';

interface StudentDashboardProps {
  student: Student;
  onLogout: () => void;
}

export default function StudentDashboard({ student, onLogout }: StudentDashboardProps) {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [studentDetails, setStudentDetails] = useState<StudentDetails | null>(null);

  // Attendance states
  const [isAttendanceActive, setIsAttendanceActive] = useState(false);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusType, setStatusType] = useState<'success' | 'error' | 'info'>('info');
  const [showCamera, setShowCamera] = useState(false);

  // Load student details
  useEffect(() => {
    fetch(`/api/student/${student.id}/details`)
      .then(res => res.json())
      .then(data => setStudentDetails(data))
      .catch(err => console.error("Failed to fetch student details", err));
  }, [student.id]);

  // Load attendance records
  useEffect(() => {
    const records = JSON.parse(localStorage.getItem('attendanceRecords') || '[]');
    setAttendanceRecords(records.filter((record: AttendanceRecord) => record.studentId === student.id));
  }, [student.id]);

  // Check attendance status
  useEffect(() => {
    const checkAttendanceStatus = () => {
      const status = localStorage.getItem('attendanceStatus');
      setIsAttendanceActive(status === 'active');
    };
    window.addEventListener('storage', checkAttendanceStatus);
    checkAttendanceStatus();
    return () => window.removeEventListener('storage', checkAttendanceStatus);
  }, []);

  const showMessage = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setStatusMessage(message);
    setStatusType(type);
    setTimeout(() => setStatusMessage(null), 5000);
  };

  const handleCapture = async (imageData: string) => {
    setIsProcessing(true);
    showMessage("Processing image...", 'info');
    setShowCamera(false); // Hide camera while processing

    try {
      if (student.isFirstLogin) {
        // Registration Flow
        console.log("Registering face...");

        // Use the new register endpoint
        const regResult = await registerStudentFace(student.id, imageData);

        if (regResult.success && regResult.faceId) {
          const updatedStudent = {
            ...student,
            faceImage: imageData,
            faceId: regResult.faceId,
            isFirstLogin: false,
          };

          const users = JSON.parse(localStorage.getItem('users') || '[]');
          const updatedUsers = users.map((u: Student) =>
            u.id === student.id ? updatedStudent : u
          );

          localStorage.setItem('users', JSON.stringify(updatedUsers));
          showMessage("Face registered successfully! You can now mark attendance.", 'success');
          // Force reload to update parent state (simplest way without prop drilling setStudent)
          window.location.reload();
        } else {
          throw new Error(regResult.message || "Registration failed");
        }

      } else {
        // Attendance Flow
        if (!isAttendanceActive) {
          showMessage("Attendance is not currently active.", 'error');
          setIsProcessing(false);
          return;
        }

        console.log("Detecting face...");
        // 1. Detect face (temp)
        const newFaceId = await detectFace(imageData);

        // 2. Verify against registered face
        const users = JSON.parse(localStorage.getItem('users') || '[]');
        const currentStudent = users.find((u: Student) => u.id === student.id);

        if (!currentStudent || !currentStudent.faceId) {
          throw new Error("Registration data missing. Please contact admin.");
        }

        console.log("Verifying...");
        const result = await verifyFace(currentStudent.faceId, newFaceId, student.id);

        if (result.success && result.isPresent) {
          const newRecord: AttendanceRecord = {
            date: new Date().toLocaleDateString(),
            studentId: student.id,
            studentName: student.name,
            status: 'present',
            timestamp: new Date().toISOString(),
          };

          const allRecords = JSON.parse(localStorage.getItem('attendanceRecords') || '[]');
          // Check if already marked today
          const alreadyMarked = allRecords.some((r: AttendanceRecord) =>
            r.studentId === student.id && r.date === newRecord.date
          );

          if (alreadyMarked) {
            showMessage("Attendance already marked for today.", 'info');
          } else {
            const updatedRecords = [...allRecords, newRecord];
            localStorage.setItem('attendanceRecords', JSON.stringify(updatedRecords));
            setAttendanceRecords(updatedRecords.filter((r: AttendanceRecord) => r.studentId === student.id));
            showMessage("Attendance marked successfully!", 'success');
          }
        } else {
          showMessage(result.message || "Face verification failed. Please try again.", 'error');
        }
      }
    } catch (error) {
      console.error(error);
      showMessage(error instanceof Error ? error.message : "An error occurred", 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  // Render Attendance Content (kept from original for the 'attendance' tab)
  const renderAttendanceContent = () => (
    <div className="space-y-8">
      {/* Mark Attendance Section */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Mark Attendance</h3>
        </div>
        <div className="p-8 text-center bg-gray-50">
          {!isAttendanceActive ? (
            <div className="max-w-md mx-auto">
              <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertCircle className="w-8 h-8 text-yellow-600" />
              </div>
              <h4 className="text-lg font-medium text-gray-900 mb-2">Attendance Inactive</h4>
              <p className="text-gray-500">Wait for your teacher to start the attendance session.</p>
            </div>
          ) : showCamera ? (
            <div className="max-w-lg mx-auto bg-black rounded-lg overflow-hidden">
              <Camera onCapture={handleCapture} />
              <button
                onClick={() => setShowCamera(false)}
                className="w-full py-2 bg-gray-800 text-white text-sm hover:bg-gray-700"
              >
                Cancel Camera
              </button>
            </div>
          ) : isProcessing ? (
            <div className="flex flex-col items-center justify-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mb-4"></div>
              <p className="text-gray-600">Verifying identity...</p>
            </div>
          ) : (
            <div>
              <button
                onClick={() => setShowCamera(true)}
                className="px-8 py-4 bg-indigo-600 text-white rounded-lg shadow-md hover:bg-indigo-700 hover:shadow-lg transition-all transform hover:-translate-y-0.5 font-medium text-lg flex items-center mx-auto"
              >
                <UserCircle className="w-6 h-6 mr-3" />
                Mark Attendance Now
              </button>
              <p className="mt-4 text-sm text-gray-500">
                Ensure you are in a well-lit environment and facing the camera directly.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* History */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Attendance History</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Time</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {attendanceRecords.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-6 py-4 text-center text-gray-500">No attendance records found.</td>
                </tr>
              ) : (
                attendanceRecords.slice().reverse().map((record, idx) => (
                  <tr key={idx}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{record.date}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(record.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                        {record.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardHome studentName={student.name} studentDetails={studentDetails} />;
      case 'attendance':
        return renderAttendanceContent();
      case 'timetable':
        return <TimeTable studentId={student.id} />;
      case 'marks':
        return <Marks studentId={student.id} />;
      case 'fees':
        return <Fees studentId={student.id} />;
      case 'library':
        return <Library studentId={student.id} />;
      case 'profile':
        return (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 max-w-2xl mx-auto">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Student Profile</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-500">Name</label>
                <p className="text-lg text-gray-900 font-medium">{student.name}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-500">Email</label>
                <p className="text-lg text-gray-900 font-medium">{student.email}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-500">Student ID</label>
                <p className="text-lg text-gray-900 font-medium">{student.id}</p>
              </div>
              {studentDetails && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-500">Program</label>
                    <p className="text-lg text-gray-900 font-medium">{studentDetails.program}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-500">Batch</label>
                    <p className="text-lg text-gray-900 font-medium">{studentDetails.batch}</p>
                  </div>
                </>
              )}
            </div>
          </div>
        );
      default:
        return <DashboardHome studentName={student.name} studentDetails={studentDetails} />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onLogout={onLogout}
        studentName={student.name}
        isOpen={isSidebarOpen}
        toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
      />

      {/* Main Content */}
      <div className="flex-1 lg:ml-64 transition-all duration-300">
        {/* Header (Mobile Only) */}
        <div className="lg:hidden bg-white h-16 shadow-sm border-b border-gray-200 flex items-center justify-between px-4 sticky top-0 z-10">
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="p-2 -ml-2 rounded-md text-gray-600 hover:bg-gray-100"
          >
            <Menu className="w-6 h-6" />
          </button>
          <span className="font-bold text-indigo-600">Student Portal</span>
          <div className="w-8" /> {/* Spacer */}
        </div>

        {/* Status Messages (Overlay) */}
        {statusMessage && (
          <div className="fixed top-20 right-4 z-50 animate-in fade-in slide-in-from-top-4">
            <div className={`p-4 rounded-lg shadow-lg flex items-center border ${statusType === 'success' ? 'bg-green-50 text-green-800 border-green-200' :
              statusType === 'error' ? 'bg-red-50 text-red-800 border-red-200' :
                'bg-blue-50 text-blue-800 border-blue-200'
              }`}>
              {statusType === 'success' ? <CheckCircle className="w-5 h-5 mr-3" /> :
                statusType === 'error' ? <AlertCircle className="w-5 h-5 mr-3" /> :
                  <AlertCircle className="w-5 h-5 mr-3" />}
              {statusMessage}
            </div>
          </div>
        )}

        {/* Content Area */}
        <main className="p-4 sm:p-6 lg:p-8">
          {student.isFirstLogin ? (
            <div className="bg-white rounded-lg shadow-lg p-8 max-w-2xl mx-auto text-center mt-10">
              <div className="mb-6">
                <div className="w-20 h-20 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <UserCircle className="w-10 h-10 text-indigo-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">Welcome, {student.name}!</h2>
                <p className="text-gray-600 mt-2">To get started, please register your face for the attendance system.</p>
              </div>

              <div className="space-y-6">
                {!showCamera && !isProcessing && (
                  <button
                    onClick={() => setShowCamera(true)}
                    className="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
                  >
                    Start Face Registration
                  </button>
                )}

                {showCamera && (
                  <div className="bg-gray-900 rounded-lg p-1">
                    <Camera onCapture={handleCapture} />
                    <button
                      onClick={() => setShowCamera(false)}
                      className="mt-2 text-white text-sm hover:underline"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                {isProcessing && (
                  <div className="flex flex-col items-center py-8">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mb-4"></div>
                    <p className="text-gray-600">Processing registration...</p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            renderContent()
          )}
        </main>
      </div>
    </div>
  );
}
