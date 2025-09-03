import React, { useState, useEffect } from 'react';
import { attendanceAPI, classAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Calendar, Users, CheckCircle, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';

interface AttendanceRecord {
  student: {
    _id: string;
    name: string;
    rollNo: string;
  };
  status: 'present' | 'absent';
}

const AttendanceManagement: React.FC = () => {
  const { user } = useAuth();
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [students, setStudents] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasExistingAttendance, setHasExistingAttendance] = useState(false);

  useEffect(() => {
    fetchClasses();
  }, []);

  useEffect(() => {
    if (selectedClass) {
      checkExistingAttendance();
    }
  }, [selectedClass, selectedDate]);

  const fetchClasses = async () => {
    try {
      const data = await classAPI.getAll();
      setClasses(data);
    } catch (error) {
      toast.error('Error fetching classes');
    }
  };

  const checkExistingAttendance = async () => {
    try {
      const attendance = await attendanceAPI.getByClass(selectedClass, selectedDate);
      if (attendance.length > 0) {
        setHasExistingAttendance(true);
        const attendanceRecord = attendance[0];
        setStudents(attendanceRecord.students);
      } else {
        setHasExistingAttendance(false);
        // Load class students
        const selectedClassData = classes.find((cls: any) => cls._id === selectedClass);
        if (selectedClassData) {
          const studentList = (selectedClassData as any).students.map((student: any) => ({
            student: {
              _id: student._id,
              name: student.name,
              rollNo: student.rollNo
            },
            status: 'present' as const
          }));
          setStudents(studentList);
        }
      }
    } catch (error) {
      console.error('Error checking attendance:', error);
    }
  };

  const handleAttendanceChange = (studentId: string, status: 'present' | 'absent') => {
    setStudents(prev =>
      prev.map(record =>
        record.student._id === studentId
          ? { ...record, status }
          : record
      )
    );
  };

  const handleSubmit = async () => {
    if (!selectedClass || students.length === 0) {
      toast.error('Please select a class and ensure students are loaded');
      return;
    }

    setLoading(true);
    try {
      const attendanceData = {
        classId: selectedClass,
        date: selectedDate,
        students: students.map(record => ({
          student: record.student._id,
          status: record.status
        }))
      };

      if (hasExistingAttendance && user?.role === 'coordinator') {
        // Update existing attendance (only coordinators can do this)
        const existingAttendance = await attendanceAPI.getByClass(selectedClass, selectedDate);
        await attendanceAPI.update(existingAttendance[0]._id, { students: attendanceData.students });
        toast.success('Attendance updated successfully');
      } else if (!hasExistingAttendance) {
        await attendanceAPI.create(attendanceData);
        toast.success('Attendance marked successfully');
        setHasExistingAttendance(true);
      } else {
        toast.error('Attendance already exists for this date. Only coordinators can update it.');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error saving attendance');
    } finally {
      setLoading(false);
    }
  };

  const presentCount = students.filter(record => record.status === 'present').length;
  const absentCount = students.filter(record => record.status === 'absent').length;
  const attendancePercentage = students.length > 0 ? (presentCount / students.length) * 100 : 0;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">Attendance Management</h1>

      {/* Controls */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Class</label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="w-full rounded-md border-gray-300 border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select Class</option>
              {classes.map((cls: any) => (
                <option key={cls._id} value={cls._id}>
                  {cls.name} - {cls.program?.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Date</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full rounded-md border-gray-300 border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {hasExistingAttendance && (
          <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <p className="text-yellow-800 text-sm">
              Attendance already exists for this date. 
              {user?.role === 'coordinator' ? ' You can update it.' : ' Only coordinators can update it.'}
            </p>
          </div>
        )}
      </div>

      {/* Statistics */}
      {students.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <div className="flex items-center">
              <Users className="h-8 w-8 text-blue-600" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-600">Total Students</p>
                <p className="text-xl font-bold text-gray-900">{students.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <div className="flex items-center">
              <CheckCircle className="h-8 w-8 text-green-600" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-600">Present</p>
                <p className="text-xl font-bold text-gray-900">{presentCount}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <div className="flex items-center">
              <XCircle className="h-8 w-8 text-red-600" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-600">Absent</p>
                <p className="text-xl font-bold text-gray-900">{absentCount}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <div className="flex items-center">
              <Calendar className="h-8 w-8 text-blue-600" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-600">Attendance %</p>
                <p className="text-xl font-bold text-gray-900">{attendancePercentage.toFixed(1)}%</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Student List */}
      {students.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Mark Attendance</h2>
            <button
              onClick={handleSubmit}
              disabled={loading || (!hasExistingAttendance && user?.role !== 'teacher' && user?.role !== 'coordinator')}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Saving...' : (hasExistingAttendance ? 'Update Attendance' : 'Mark Attendance')}
            </button>
          </div>

          <div className="divide-y divide-gray-200">
            {students.map((record) => (
              <div key={record.student._id} className="p-4 flex items-center justify-between hover:bg-gray-50">
                <div>
                  <p className="font-medium text-gray-900">{record.student.name}</p>
                  <p className="text-sm text-gray-500">{record.student.rollNo}</p>
                </div>
                
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleAttendanceChange(record.student._id, 'present')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      record.status === 'present'
                        ? 'bg-green-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-green-100'
                    }`}
                  >
                    Present
                  </button>
                  <button
                    onClick={() => handleAttendanceChange(record.student._id, 'absent')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      record.status === 'absent'
                        ? 'bg-red-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-red-100'
                    }`}
                  >
                    Absent
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendanceManagement;