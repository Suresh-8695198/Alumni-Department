// src/App.jsx (full updated code)
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import DepartmentIdForm from './components/DepartmentIdForm';
import OtpVerification from './components/OtpVerification';
import SetPassword from './components/SetPassword';
import Login from './components/Login';
import ForgotPassword from './components/ForgotPassword';
import Dashboard from './components/Dashboard';
import NotImplemented from './components/NotImplemented';
import AddDegree from './components/AddDegree';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import ErrorBoundary from './components/ErrorBoundary';
import './App.css';
import Newsletter from "./pages/NewsLetter";
import SuccessStories from './components/SuccessStories';
import Surveys from './components/Surveys';
import Feedback from './components/Feedback';
import ManageStudents from './components/ManageStudents';
import PendingVerifications from './components/PendingVerifications';
import CompletedVerifications from './components/CompletedVerifications';
import { useState, useEffect } from 'react';
import JobSearch from './components/JobSearch';
import axios from 'axios';

// List of routes that should include Header and Sidebar (authenticated routes)
const authenticatedRoutes = [
  '/dashboard',
  '/add-student',
  '/manage-students',
  '/job-verification/pending',
  '/job-verification/completed',
  '/job-search',
  '/job-search/active',
  '/job-search/saved',
  '/payment',
  '/newsletters',
  '/surveys',
  '/success-stories',
  '/feedbacks',
  '/chats',
];

// PrivateRoute wrapper to check authentication
function PrivateRoute({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuthentication = async () => {
      try {
        const response = await axios.get('http://localhost:8000/api/check-auth/', { withCredentials: true });
        if (response.data.status === 'authenticated') {
          setIsAuthenticated(true);
        } else {
          setIsAuthenticated(false);
        }
      } catch (error) {
        setIsAuthenticated(false);
      } finally {
        setLoading(false);
      }
    };
    checkAuthentication();
  }, []);

  if (loading) {
    return <div>Loading...</div>; // Or a spinner
  }

  return isAuthenticated ? children : <Navigate to="/" replace />;
}

// Wrapper component to handle conditional Header and Sidebar rendering
function LayoutWithHeaderAndSidebar({ children }) {
  const location = useLocation();
  const showHeaderAndSidebar = authenticatedRoutes.includes(location.pathname);

  return (
    <div className="flex flex-col min-h-screen" style={{ background: '#FFFFFF', fontFamily: "'Poppins', sans-serif" }}>
      {showHeaderAndSidebar && <Header />}
      <div className="flex flex-1">
        {showHeaderAndSidebar && <Sidebar />}
        <main
          className="flex-1 transition-all duration-300"
          style={{ marginLeft: showHeaderAndSidebar ? '280px' : '0', paddingTop: showHeaderAndSidebar ? '6rem' : '0' }}
        >
          {children}
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <Router>
      <ErrorBoundary>
        <AnimatePresence mode="wait">
          <Routes>
            <Route
              path="/"
              element={
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.5 }}
                >
                  <DepartmentIdForm />
                </motion.div>
              }
            />
            <Route
              path="/otp-verification"
              element={
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.5 }}
                >
                  <OtpVerification />
                </motion.div>
              }
            />
            <Route
              path="/set-password"
              element={
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.5 }}
                >
                  <SetPassword />
                </motion.div>
              }
            />
            <Route
              path="/login"
              element={
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.5 }}
                >
                  <Login />
                </motion.div>
              }
            />
            <Route
              path="/forgot-password"
              element={
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.5 }}
                >
                  <ForgotPassword />
                </motion.div>
              }
            />
            <Route
              path="/dashboard"
              element={
                <PrivateRoute>
                  <LayoutWithHeaderAndSidebar>
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ duration: 0.5 }}
                    >
                      <Dashboard />
                    </motion.div>
                  </LayoutWithHeaderAndSidebar>
                </PrivateRoute>
              }
            />
            <Route
              path="/add-student"
              element={
                <PrivateRoute>
                  <LayoutWithHeaderAndSidebar>
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ duration: 0.5 }}
                    >
                      <AddDegree />
                    </motion.div>
                  </LayoutWithHeaderAndSidebar>
                </PrivateRoute>
              }
            />
            <Route
              path="/manage-students"
              element={
                <PrivateRoute>
                  <LayoutWithHeaderAndSidebar>
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ duration: 0.5 }}
                    >
                      <ManageStudents />
                    </motion.div>
                  </LayoutWithHeaderAndSidebar>
                </PrivateRoute>
              }
            />
            <Route
              path="/job-verification/pending"
              element={
                <PrivateRoute>
                  <LayoutWithHeaderAndSidebar>
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ duration: 0.5 }}
                    >
                      <PendingVerifications />
                    </motion.div>
                  </LayoutWithHeaderAndSidebar>
                </PrivateRoute>
              }
            />
            <Route
              path="/job-verification/completed"
              element={
                <PrivateRoute>
                  <LayoutWithHeaderAndSidebar>
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ duration: 0.5 }}
                    >
                      <CompletedVerifications />
                    </motion.div>
                  </LayoutWithHeaderAndSidebar>
                </PrivateRoute>
              }
            />
            <Route
              path="/job-search"
              element={
                <LayoutWithHeaderAndSidebar>
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.5 }}
                  >
                    <JobSearch />
                  </motion.div>
                </LayoutWithHeaderAndSidebar>
              }
            />
            <Route
              path="/job-search/active"
              element={
                <LayoutWithHeaderAndSidebar>
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.5 }}
                  >
                    <JobSearch />
                  </motion.div>
                </LayoutWithHeaderAndSidebar>
              }
            />

            <Route
              path="/payment"
              element={
                <PrivateRoute>
                  <LayoutWithHeaderAndSidebar>
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ duration: 0.5 }}
                    >
                      <NotImplemented />
                    </motion.div>
                  </LayoutWithHeaderAndSidebar>
                </PrivateRoute>
              }
            />
            <Route
              path="/newsletters"
              element={
                <PrivateRoute>
                  <LayoutWithHeaderAndSidebar>
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ duration: 0.5 }}
                    >
                      <Newsletter />
                    </motion.div>
                  </LayoutWithHeaderAndSidebar>
                </PrivateRoute>
              }
            />
            <Route
              path="/surveys"
              element={
                <PrivateRoute>
                  <LayoutWithHeaderAndSidebar>
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ duration: 0.5 }}
                    >
                      <Surveys />
                    </motion.div>
                  </LayoutWithHeaderAndSidebar>
                </PrivateRoute>
              }
            />
            <Route
              path="/success-stories"
              element={
                <PrivateRoute>
                  <LayoutWithHeaderAndSidebar>
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ duration: 0.5 }}
                    >
                      <SuccessStories />
                    </motion.div>
                  </LayoutWithHeaderAndSidebar>
                </PrivateRoute>
              }
            />
            <Route
              path="/feedbacks"
              element={
                <PrivateRoute>
                  <LayoutWithHeaderAndSidebar>
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ duration: 0.5 }}
                    >
                      <Feedback />
                    </motion.div>
                  </LayoutWithHeaderAndSidebar>
                </PrivateRoute>
              }
            />
            <Route
              path="/chats"
              element={
                <PrivateRoute>
                  <LayoutWithHeaderAndSidebar>
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ duration: 0.5 }}
                    >
                      <NotImplemented />
                    </motion.div>
                  </LayoutWithHeaderAndSidebar>
                </PrivateRoute>
              }
            />
          </Routes>
        </AnimatePresence>
      </ErrorBoundary>
    </Router>
  );
}

export default App;