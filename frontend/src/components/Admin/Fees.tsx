import React, { useEffect, useState } from 'react';
import { FeeRecord } from '../../types';
import { AlertCircle, CheckCircle, Clock } from 'lucide-react';

interface FeesProps {
    studentId: string;
}

export default function Fees({ studentId }: FeesProps) {
    const [fees, setFees] = useState<FeeRecord[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch(`/api/student/${studentId}/fees`)
            .then(res => res.json())
            .then(data => {
                setFees(data);
                setLoading(false);
            })
            .catch(err => {
                console.error("Failed to fetch fees", err);
                setLoading(false);
            });
    }, [studentId]);

    if (loading) return <div className="p-8 text-center text-gray-500">Loading fee details...</div>;

    return (
        <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-6 border-b border-gray-200">
                    <h2 className="text-xl font-bold text-gray-900">Fee Payment Status</h2>
                </div>
                <div className="divide-y divide-gray-200">
                    {fees.map((fee) => (
                        <div key={fee.id} className="p-6 flex items-center justify-between hover:bg-gray-50 transition-colors">
                            <div className="flex items-center space-x-4">
                                <div className={`p-3 rounded-full 
                  ${fee.status === 'Paid' ? 'bg-green-100' :
                                        fee.status === 'Overdue' ? 'bg-red-100' : 'bg-yellow-100'}`}>
                                    {fee.status === 'Paid' ? <CheckCircle className="w-6 h-6 text-green-600" /> :
                                        fee.status === 'Overdue' ? <AlertCircle className="w-6 h-6 text-red-600" /> :
                                            <Clock className="w-6 h-6 text-yellow-600" />}
                                </div>
                                <div>
                                    <h3 className="text-lg font-medium text-gray-900">{fee.description}</h3>
                                    <p className="text-sm text-gray-500">Due Date: {new Date(fee.dueDate).toLocaleDateString()}</p>
                                </div>
                            </div>
                            <div className="text-right">
                                <p className="text-xl font-bold text-gray-900">₹{fee.amount.toLocaleString()}</p>
                                <p className={`text-sm font-medium mt-1
                  ${fee.status === 'Paid' ? 'text-green-600' :
                                        fee.status === 'Overdue' ? 'text-red-600' : 'text-yellow-600'}`}>
                                    {fee.status}
                                </p>
                                {fee.paymentDate && <p className="text-xs text-gray-400 mt-1">Paid on: {new Date(fee.paymentDate).toLocaleDateString()}</p>}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
