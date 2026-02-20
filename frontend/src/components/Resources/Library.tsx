import React, { useEffect, useState } from 'react';
import { LibraryBook } from '../../types';
import { BookOpen, Calendar } from 'lucide-react';

interface LibraryProps {
    studentId: string;
}

export default function Library({ studentId }: LibraryProps) {
    const [books, setBooks] = useState<LibraryBook[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch(`/api/student/${studentId}/library`)
            .then(res => res.json())
            .then(data => {
                setBooks(data);
                setLoading(false);
            })
            .catch(err => {
                console.error("Failed to fetch library books", err);
                setLoading(false);
            });
    }, [studentId]);

    if (loading) return <div className="p-8 text-center text-gray-500">Loading library record...</div>;

    return (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-bold text-gray-900">Library Book Status</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
                {books.map((book) => (
                    <div key={book.id} className="border border-gray-200 rounded-lg p-4 flex flex-col justify-between hover:shadow-md transition-shadow">
                        <div className="flex items-start justify-between">
                            <div className="flex items-start space-x-3">
                                <div className="p-2 bg-indigo-50 rounded-lg">
                                    <BookOpen className="w-6 h-6 text-indigo-600" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-gray-900 line-clamp-2">{book.title}</h3>
                                    <p className="text-xs text-gray-500 mt-1">ID: {book.id}</p>
                                </div>
                            </div>
                            <span className={`px-2 py-1 text-xs font-medium rounded-full 
                ${book.status === 'Borrowed' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'}`}>
                                {book.status}
                            </span>
                        </div>

                        <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-xs text-gray-400 flex items-center mb-1">
                                    <Calendar className="w-3 h-3 mr-1" /> Issued
                                </p>
                                <p className="text-sm font-medium text-gray-700">{new Date(book.confirmDate).toLocaleDateString()}</p>
                            </div>
                            <div>
                                <p className="text-xs text-gray-400 flex items-center mb-1">
                                    <Calendar className="w-3 h-3 mr-1" /> Due / Returned
                                </p>
                                <p className={`text-sm font-medium ${book.status === 'Borrowed' ? 'text-red-600' : 'text-green-600'}`}>
                                    {new Date(book.returnDate).toLocaleDateString()}
                                </p>
                            </div>
                        </div>
                    </div>
                ))}

                {books.length === 0 && (
                    <div className="col-span-full py-12 text-center text-gray-500">
                        No books currently issued.
                    </div>
                )}
            </div>
        </div>
    );
}
