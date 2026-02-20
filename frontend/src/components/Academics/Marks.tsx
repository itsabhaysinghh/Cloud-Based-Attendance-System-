import React, { useEffect, useState } from 'react';
import { MarkRecord } from '../../types';

interface MarksProps {
    studentId: string;
}

export default function Marks({ studentId }: MarksProps) {
    const [marks, setMarks] = useState<MarkRecord[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch(`/api/student/${studentId}/marks`)
            .then(res => res.json())
            .then(data => {
                setMarks(data);
                setLoading(false);
            })
            .catch(err => {
                console.error("Failed to fetch marks", err);
                setLoading(false);
            });
    }, [studentId]);

    if (loading) return <div className="p-8 text-center text-gray-500">Loading results...</div>;

    return (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-6 border-b border-gray-200 flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-900">Examination Results</h2>
                <span className="bg-green-100 text-green-800 text-xs font-medium px-2.5 py-0.5 rounded">Latest Semester</span>
            </div>
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Semester</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Subject</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Credits</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Grade</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Marks</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {marks.map((record, idx) => (
                            <tr key={idx} className="hover:bg-gray-50">
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{record.semester}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{record.subject}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{record.credits}</td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                    ${record.grade.startsWith('A') || record.grade === 'O' ? 'bg-green-100 text-green-800' :
                                            record.grade.startsWith('B') ? 'bg-blue-100 text-blue-800' : 'bg-yellow-100 text-yellow-800'}`}>
                                        {record.grade}
                                    </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{record.marks}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
