import React from 'react';
import { Clock, CheckCircle, AlertCircle, BookOpen } from 'lucide-react';
import { StudentDetails } from '../types';

interface DashboardHomeProps {
    studentName: string;
    studentDetails: StudentDetails | null;
}

export default function DashboardHome({ studentName, studentDetails }: DashboardHomeProps) {
    if (!studentDetails) return <div className="p-8 text-center text-gray-500">Loading dashboard...</div>;

    return (
        <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-100">
                <h2 className="text-2xl font-bold text-gray-800">Welcome back, {studentName}! 👋</h2>
                <p className="text-gray-500 mt-1">Here's what's happening today.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white p-6 rounded-lg shadow-sm border border-indigo-100">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-medium text-gray-500">Attendance</h3>
                        <div className="p-2 bg-indigo-50 rounded-full">
                            <CheckCircle className="w-5 h-5 text-indigo-600" />
                        </div>
                    </div>
                    <p className="text-3xl font-bold text-gray-900">{studentDetails.attendance_percentage}%</p>
                    <p className="text-xs text-green-600 mt-2 flex items-center">
                        <span className="w-2 h-2 bg-green-500 rounded-full mr-1"></span>
                        On track
                    </p>
                </div>

                <div className="bg-white p-6 rounded-lg shadow-sm border border-orange-100">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-medium text-gray-500">CGPA</h3>
                        <div className="p-2 bg-orange-50 rounded-full">
                            <BookOpen className="w-5 h-5 text-orange-600" />
                        </div>
                    </div>
                    <p className="text-3xl font-bold text-gray-900">{studentDetails.cgpa}</p>
                    <p className="text-xs text-gray-500 mt-2">Semester {studentDetails.semester}</p>
                </div>

                <div className="bg-white p-6 rounded-lg shadow-sm border border-blue-100">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-medium text-gray-500">Next Class</h3>
                        <div className="p-2 bg-blue-50 rounded-full">
                            <Clock className="w-5 h-5 text-blue-600" />
                        </div>
                    </div>
                    <p className="text-xl font-bold text-gray-900">Data Structures</p>
                    <p className="text-sm text-gray-500 mt-1">10:00 AM • Room 301</p>
                </div>

                <div className="bg-white p-6 rounded-lg shadow-sm border border-red-100">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-medium text-gray-500">Pending Fees</h3>
                        <div className="p-2 bg-red-50 rounded-full">
                            <AlertCircle className="w-5 h-5 text-red-600" />
                        </div>
                    </div>
                    <p className="text-3xl font-bold text-gray-900">₹1,500</p>
                    <p className="text-xs text-red-600 mt-2">Due in 5 days</p>
                </div>
            </div>

            {/* Recent Activity or Notices could go here */}
        </div>
    );
}
