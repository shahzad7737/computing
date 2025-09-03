import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth API
export const authAPI = {
  login: async (email: string, password: string) => {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },
  getMe: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  }
};

// Student API
export const studentAPI = {
  getAll: async () => {
    const response = await api.get('/students');
    return response.data;
  },
  getById: async (id: string) => {
    const response = await api.get(`/students/${id}`);
    return response.data;
  },
  create: async (data: any) => {
    const response = await api.post('/students', data);
    return response.data;
  },
  update: async (id: string, data: any) => {
    const response = await api.put(`/students/${id}`, data);
    return response.data;
  },
  delete: async (id: string) => {
    const response = await api.delete(`/students/${id}`);
    return response.data;
  }
};

// Teacher API
export const teacherAPI = {
  getAll: async () => {
    const response = await api.get('/teachers');
    return response.data;
  },
  getById: async (id: string) => {
    const response = await api.get(`/teachers/${id}`);
    return response.data;
  },
  create: async (data: any) => {
    const response = await api.post('/teachers', data);
    return response.data;
  },
  update: async (id: string, data: any) => {
    const response = await api.put(`/teachers/${id}`, data);
    return response.data;
  },
  delete: async (id: string) => {
    const response = await api.delete(`/teachers/${id}`);
    return response.data;
  }
};

// Program API
export const programAPI = {
  getAll: async () => {
    const response = await api.get('/programs');
    return response.data;
  },
  create: async (data: any) => {
    const response = await api.post('/programs', data);
    return response.data;
  },
  update: async (id: string, data: any) => {
    const response = await api.put(`/programs/${id}`, data);
    return response.data;
  },
  delete: async (id: string) => {
    const response = await api.delete(`/programs/${id}`);
    return response.data;
  }
};

// Semester API
export const semesterAPI = {
  getAll: async () => {
    const response = await api.get('/semesters');
    return response.data;
  },
  getByProgram: async (programId: string) => {
    const response = await api.get(`/semesters/program/${programId}`);
    return response.data;
  },
  create: async (data: any) => {
    const response = await api.post('/semesters', data);
    return response.data;
  },
  update: async (id: string, data: any) => {
    const response = await api.put(`/semesters/${id}`, data);
    return response.data;
  },
  delete: async (id: string) => {
    const response = await api.delete(`/semesters/${id}`);
    return response.data;
  }
};

// Session API
export const sessionAPI = {
  getAll: async () => {
    const response = await api.get('/sessions');
    return response.data;
  },
  create: async (data: any) => {
    const response = await api.post('/sessions', data);
    return response.data;
  },
  update: async (id: string, data: any) => {
    const response = await api.put(`/sessions/${id}`, data);
    return response.data;
  },
  delete: async (id: string) => {
    const response = await api.delete(`/sessions/${id}`);
    return response.data;
  }
};

// Class API
export const classAPI = {
  getAll: async () => {
    const response = await api.get('/classes');
    return response.data;
  },
  getById: async (id: string) => {
    const response = await api.get(`/classes/${id}`);
    return response.data;
  },
  create: async (data: any) => {
    const response = await api.post('/classes', data);
    return response.data;
  },
  update: async (id: string, data: any) => {
    const response = await api.put(`/classes/${id}`, data);
    return response.data;
  },
  delete: async (id: string) => {
    const response = await api.delete(`/classes/${id}`);
    return response.data;
  }
};

// Attendance API
export const attendanceAPI = {
  getByClass: async (classId: string, date?: string) => {
    const params = date ? `?date=${date}` : '';
    const response = await api.get(`/attendance/class/${classId}${params}`);
    return response.data;
  },
  create: async (data: any) => {
    const response = await api.post('/attendance', data);
    return response.data;
  },
  update: async (id: string, data: any) => {
    const response = await api.put(`/attendance/${id}`, data);
    return response.data;
  },
  getStudentSummary: async (studentId: string) => {
    const response = await api.get(`/attendance/student/${studentId}/summary`);
    return response.data;
  }
};

// Dashboard API
export const dashboardAPI = {
  getStats: async () => {
    const response = await api.get('/dashboard/stats');
    return response.data;
  },
  getTeacherStats: async (teacherId: string) => {
    const response = await api.get(`/dashboard/teacher/${teacherId}`);
    return response.data;
  }
};

// Reports API
export const reportsAPI = {
  getClassReport: async (classId: string, startDate?: string, endDate?: string) => {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    
    const response = await api.get(`/reports/class/${classId}/pdf?${params.toString()}`, {
      responseType: 'blob'
    });
    return response.data;
  },
  getStudentSemesterRecord: async (studentId: string) => {
    const response = await api.get(`/reports/student/${studentId}/semester`);
    return response.data;
  },
  getTodayAbsentees: async () => {
    const response = await api.get('/reports/today-absentees');
    return response.data;
  }
  ,
  // ✅ NEW: Save absentee remark
  saveRemark: async (data: { student: string; classId: string; date: string; remark: string }) => {
    const response = await api.post('/absentees/remark', data);
    return response.data;
  },

  // ✅ NEW: Fetch absentee history (with optional date filter)
  getAbsenteesHistory: async (startDate?: string, endDate?: string) => {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);

    const response = await api.get(`/absentees/history?${params.toString()}`);
    return response.data;
  },

  // ✅ NEW: Export absentee history to PDF
  exportAbsenteesHistory: async (startDate?: string, endDate?: string) => {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);}
};

// Absentees API
export const absenteesAPI = {
  saveRemark: async (data: { student: string; classId: string; date: string; remark: string }) => {
    const response = await api.post('/absentees/remark', data);
    return response.data;
  },
  // Optional: if later you want to fetch remarks by student/class/date
  getRemarksByStudent: async (studentId: string) => {
    const response = await api.get(`/absentees/student/${studentId}`);
    return response.data;
  },
  getRemarksByClass: async (classId: string) => {
    const response = await api.get(`/absentees/class/${classId}`);
    return response.data;
  },
  getCallLog: async (date: string) => {
    const response = await api.get(`/absentees/call-log?date=${date}`);
    return response.data;
  }
};
