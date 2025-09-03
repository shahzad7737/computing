import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import StudentManagement from './pages/StudentManagement';
import TeacherManagement from './pages/TeacherManagement';
import ProgramManagement from './pages/ProgramManagement';
import SemesterManagement from './pages/SemesterManagement';
import SessionManagement from './pages/SessionManagement';
import ClassManagement from './pages/ClassManagement';
import AttendanceManagement from './pages/AttendanceManagement';
import Reports from './pages/Reports';
import Layout from './components/Layout';
import CallLog from './pages/Calllog';

function App() {
  return (
    <Router>
      <AuthProvider>
        <div className="min-h-screen bg-gray-50">
          <Toaster position="top-right" />
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={
              <ProtectedRoute>
                <Layout>
                  <Dashboard />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/students" element={
              <ProtectedRoute roles={['admin', 'coordinator']}>
                <Layout>
                  <StudentManagement />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/teachers" element={
              <ProtectedRoute roles={['admin', 'coordinator']}>
                <Layout>
                  <TeacherManagement />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/programs" element={
              <ProtectedRoute roles={['admin', 'coordinator']}>
                <Layout>
                  <ProgramManagement />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/semesters" element={
              <ProtectedRoute roles={['admin', 'coordinator']}>
                <Layout>
                  <SemesterManagement />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/sessions" element={
              <ProtectedRoute roles={['admin', 'coordinator']}>
                <Layout>
                  <SessionManagement />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/classes" element={
              <ProtectedRoute roles={['admin', 'coordinator']}>
                <Layout>
                  <ClassManagement />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/attendance" element={
              <ProtectedRoute roles={['admin','teacher', 'coordinator']}>
                <Layout>
                  <AttendanceManagement />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/reports" element={
              <ProtectedRoute>
                <Layout>
                  <Reports />
                </Layout>
              </ProtectedRoute>
            } />
             <Route path="/calllog" element={
              <ProtectedRoute>
                <Layout>
                  <CallLog />
                </Layout>
              </ProtectedRoute>
            } />
          </Routes>
        </div>
      </AuthProvider>
    </Router>
  );
}

export default App;