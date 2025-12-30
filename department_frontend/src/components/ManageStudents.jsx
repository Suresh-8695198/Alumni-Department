import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeftIcon, AcademicCapIcon, ExclamationCircleIcon, CheckCircleIcon } from '@heroicons/react/24/outline';
import { Users } from 'lucide-react';

function ManageStudents() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [degrees, setDegrees] = useState([]);
  const [selectedDegree, setSelectedDegree] = useState(null);
  const [students, setStudents] = useState([]);
  const [error, setError] = useState('');
  const [toasts, setToasts] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Pagination and Filter State
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [filterBatch, setFilterBatch] = useState('All');

  // Toast animation variants
  const toastVariants = {
    hidden: { opacity: 0, x: 50 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.4, ease: 'easeOut' } },
    exit: { opacity: 0, x: 50, transition: { duration: 0.3 } },
  };

  // Add toast notification
  const addToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 3000);
  };

  // Validate state
  if (!state?.department_id || !state?.department_name || !state?.email) {
    return (
      <div className="ml-64 p-6 flex items-center justify-center min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="bg-white p-8 rounded-2xl shadow-xl text-red-600 text-xl font-semibold border border-red-100 flex items-center gap-3"
        >
          <ExclamationCircleIcon className="w-8 h-8 text-red-600" />
          Invalid navigation state. Please log in again.
        </motion.div>
      </div>
    );
  }

  // Fetch degrees
  const fetchDegrees = async () => {
    try {
      const response = await axios.post(
        'http://localhost:8000/api/get-degrees/',
        { department_id: state.department_id },
        {
          withCredentials: true,
          headers: { 'Content-Type': 'application/json' },
        }
      );
      if (response.data.status === 'success') {
        setDegrees(response.data.degrees);
      } else {
        setError(response.data.message || 'Unable to load degrees. Please try again.');
        addToast(response.data.message || 'Unable to load degrees.', 'error');
      }
    } catch (err) {
      console.error('Error fetching degrees:', err.response?.data || err.message);
      setError('Unable to load degrees. Please try again.');
      addToast(`Failed to load degrees: ${err.response?.data?.message || err.message}`, 'error');
    }
  };

  // Fetch active students for a specific degree
  const fetchStudents = async (degreeId) => {
    setIsLoading(true);
    try {
      const response = await axios.post(
        'http://localhost:8000/api/get-active-students/',
        { department_id: state.department_id, degree_id: degreeId },
        {
          withCredentials: true,
          headers: { 'Content-Type': 'application/json' },
        }
      );
      if (response.data.status === 'success') {
        const formattedStudents = response.data.students.map(student => {
          let educationText = '-';
          if (Array.isArray(student.education_details) && student.education_details.length > 0) {
            educationText = student.education_details.map(edu => {
              const fields = [
                { key: 'Degree', value: edu.degree || '-' },
                { key: 'Grade', value: edu.grade || '-' },
                { key: 'Field of Study', value: edu.field_of_study || '-' },
                { key: 'Institute', value: edu.institute_name || '-' },
                { key: 'Skills', value: edu.skills || '-' },
                { key: 'Duration', value: `${edu.start_year || '-'}-${edu.end_year || '-'}` },
                { key: 'Description', value: edu.description || '-' },
                { key: 'Activities/Societies', value: edu.activities_and_societies || '-' }
              ];
              return fields
                .filter(field => field.value !== '-' && field.value !== '')
                .map(field => `${field.key}: ${field.value}`)
                .join('; ');
            }).join(' | ');
          }

          let experienceText = '-';
          if (Array.isArray(student.experience_details) && student.experience_details.length > 0) {
            experienceText = student.experience_details.map(exp => {
              const fields = [
                { key: 'Role', value: exp.role || '-' },
                { key: 'Company', value: exp.company || '-' },
                { key: 'Duration', value: `${exp.start_year || '-'}-${exp.end_year || 'Present'}` },
                { key: 'Description', value: exp.description || '-' }
              ];
              return fields
                .filter(field => field.value !== '-' && field.value !== '')
                .map(field => `${field.key}: ${field.value}`)
                .join('; ');
            }).join(' | ');
          }

          return {
            ...student,
            education_details: educationText,
            experience_details: experienceText,
            batch: student.batch || '-',
            about: student.about || '-',
            location: student.location || '-',
            profile_picture_url: student.profile_picture_url || '-',
            linkedin_url: student.linkedin_url || '-',
            github_url: student.github_url || '-',
            portfolio_url: student.portfolio_url || '-',
            dob: student.dob || '-',
            phone: student.phone || '-',
            blood_group: student.blood_group || '-'
          };
        });
        setStudents(formattedStudents);
      } else {
        setError(response.data.message || 'Unable to load students. Please try again.');
        addToast(response.data.message || 'Unable to load students.', 'error');
      }
    } catch (err) {
      console.error('Error fetching active students:', err.response?.data || err.message);
      setError('Unable to load students. Please try again.');
      addToast(`Failed to load students: ${err.response?.data?.message || err.message}`, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDegreeClick = (degree) => {
    setSelectedDegree(degree);
    fetchStudents(degree.id);
  };

  useEffect(() => {
    fetchDegrees();
  }, []);

  useEffect(() => {
    setCurrentPage(1); // Reset to page 1 when search or degree changes
  }, [searchTerm, selectedDegree, filterBatch]);

  // Extract unique batches for filter
  const batches = ['All', ...new Set(students.map(s => s.batch).filter(b => b !== '-'))].sort((a, b) => b.localeCompare(a));

  // Filter students based on search term and batch
  const filteredStudents = students.filter((student) => {
    const term = searchTerm.toLowerCase();
    const result =
      student.name.toLowerCase().includes(term) ||
      student.regno.toLowerCase().includes(term) ||
      student.email.toLowerCase().includes(term);

    const matchesBatch = filterBatch === 'All' || student.batch === filterBatch;

    return result && matchesBatch;
  });

  // Calculate Pagination
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredStudents.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredStudents.length / itemsPerPage);

  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  return (
    <div className="min-h-screen bg-[#f8fafc] font-sans text-slate-800 relative overflow-hidden selection:bg-indigo-100 selection:text-indigo-700">
      {/* Background Decor */}
      <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-b from-indigo-50/50 to-transparent pointer-events-none -z-10" />
      <div className="absolute top-20 right-20 w-72 h-72 bg-purple-100 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob" />
      <div className="absolute top-20 left-20 w-72 h-72 bg-blue-100 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000" />

      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap');
          
          body { font-family: 'Plus Jakarta Sans', sans-serif; }

          .animate-blob {
            animation: blob 7s infinite;
          }
          .animation-delay-2000 {
            animation-delay: 2s;
          }
          @keyframes blob {
            0% { transform: translate(0px, 0px) scale(1); }
            33% { transform: translate(30px, -50px) scale(1.1); }
            66% { transform: translate(-20px, 20px) scale(0.9); }
            100% { transform: translate(0px, 0px) scale(1); }
          }

          /* Premium Scrollbar */
          .custom-scrollbar::-webkit-scrollbar { height: 6px; width: 6px; }
          .custom-scrollbar::-webkit-scrollbar-track { bg: transparent; }
          .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
          .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }

          .glass-panel {
            background: #ffffff;
            border: 1px solid #e2e8f0;
            box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
          }

          .gradient-text {
            background: linear-gradient(135deg, #1e40af 0%, #7c3aed 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
          }

          .table-header-gradient {
            background: linear-gradient(to right, #f8fafc, #f1f5f9);
            border-bottom: 2px solid #e2e8f0;
          }

          .row-hover-effect {
            transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
          }
          .row-hover-effect:hover {
            transform: scale-[1.002] translateY(-1px);
            background-color: #f8fafc;
            box-shadow: 0 4px 20px -2px rgba(0, 0, 0, 0.05); /* Soft shadow lift */
            z-index: 10;
            position: relative;
          }
        `}
      </style>

      <AnimatePresence mode="wait">
        {!selectedDegree ? (
          <motion.div
            key="manage-degrees"
            className="max-w-7xl mx-auto px-6 py-12"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.5 }}
          >
            <div className="text-center mb-16 relative">
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 border border-blue-100 text-blue-700 text-xs font-bold tracking-wide uppercase mb-6 shadow-sm"
              >
                <Users className="w-3.5 h-3.5" />
                Department Portal
              </motion.div>
              <h2 className="text-5xl font-extrabold tracking-tight mb-4 text-slate-900 drop-shadow-sm">
                Active Student <span className="gradient-text">Directory</span>
              </h2>
              <p className="text-slate-500 text-lg max-w-2xl mx-auto font-medium">
                Select a degree program to access and manage real-time student records.
              </p>
            </div>

            {error && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-panel p-6 mb-12 rounded-2xl border-l-4 border-red-500 flex items-start gap-4 shadow-xl shadow-red-50/50 max-w-2xl mx-auto">
                <div className="p-2 bg-red-100 rounded-full flex-shrink-0">
                  <ExclamationCircleIcon className="w-6 h-6 text-red-600" />
                </div>
                <div>
                  <h3 className="text-red-900 font-bold text-lg">Unable to Load Data</h3>
                  <p className="text-red-600 mt-1 leading-relaxed">{error}</p>
                </div>
              </motion.div>
            )}

            {degrees.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {degrees.map((degree, index) => (
                  <motion.div
                    key={degree.id}
                    className="glass-panel rounded-3xl p-8 cursor-pointer group relative overflow-hidden transition-all duration-500 hover:shadow-2xl hover:shadow-indigo-500/10"
                    initial={{ opacity: 0, y: 40 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1, duration: 0.5 }}
                    onClick={() => handleDegreeClick(degree)}
                    whileHover={{ y: -8 }}
                  >
                    <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-indigo-50 to-blue-50 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-150 duration-700 ease-in-out" />

                    <div className="relative z-10">
                      <div className="flex justify-between items-start mb-8">
                        <div className="p-4 bg-white rounded-2xl shadow-lg shadow-indigo-100 group-hover:scale-110 transition-transform duration-300 ring-1 ring-slate-100">
                          <AcademicCapIcon className="w-8 h-8 text-indigo-600" />
                        </div>
                        <span className="px-3 py-1 bg-slate-900 text-white text-xs font-bold rounded-full shadow-lg shadow-slate-200">
                          {degree.duration_years} Year Program
                        </span>
                      </div>

                      <h4 className="text-2xl font-bold text-slate-800 mb-2 leading-tight pr-4">
                        {degree.degree_name}
                      </h4>
                      <p className="text-slate-500 text-sm font-medium mb-8">View active enrollments</p>

                      <div className="flex items-center text-sm font-bold text-indigo-600 group-hover:translate-x-2 transition-transform duration-300">
                        Access Records <ArrowLeftIcon className="w-4 h-4 ml-2 rotate-180" />
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="glass-panel rounded-3xl p-16 text-center max-w-lg mx-auto">
                <div className="bg-slate-50 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner ring-4 ring-white">
                  <Users className="w-10 h-10 text-slate-300" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2">No Programs Found</h3>
                <p className="text-slate-500">Please contact the administrator to set up degree programs.</p>
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="student-list"
            className="w-full max-w-[98%] mx-auto py-6"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            {/* Top Navigation Bar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8 px-2">
              <div>
                <button
                  onClick={() => setSelectedDegree(null)}
                  className="group flex items-center text-sm font-bold text-slate-500 hover:text-indigo-600 transition-colors mb-3 uppercase tracking-wider"
                >
                  <div className="w-8 h-8 rounded-full bg-white shadow-sm border border-slate-100 flex items-center justify-center mr-3 group-hover:bg-indigo-600 group-hover:border-indigo-600 transition-colors">
                    <ArrowLeftIcon className="w-4 h-4 group-hover:text-white transition-colors" />
                  </div>
                  Back to Programs
                </button>
                <h2 className="text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">
                  {selectedDegree.degree_name}
                </h2>
              </div>
            </div>

            {/* Smart Toolbar */}
            <div className="glass-panel p-4 rounded-2xl mb-8 flex flex-col md:flex-row justify-between items-center gap-4 sticky top-4 z-30 shadow-xl shadow-indigo-900/5">

              {/* Filter Group */}
              <div className="flex items-center gap-4 w-full md:w-auto bg-slate-50/50 p-1.5 rounded-xl border border-slate-100">
                <div className="flex items-center gap-2 pl-3">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Rows</span>
                  <select
                    value={itemsPerPage}
                    onChange={(e) => { setItemsPerPage(Number(e.target.value)); setCurrentPage(1); }}
                    className="bg-white border-0 py-1.5 pl-3 pr-8 rounded-lg text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 shadow-sm cursor-pointer hover:bg-slate-50 transition-colors"
                  >
                    {[5, 10, 25, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>

                <div className="w-px h-6 bg-slate-200"></div>

                <div className="flex items-center gap-2 pr-2">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider pl-2">Batch</span>
                  <select
                    value={filterBatch}
                    onChange={(e) => setFilterBatch(e.target.value)}
                    className="bg-white border-0 py-1.5 pl-3 pr-8 rounded-lg text-sm font-bold text-indigo-600 focus:ring-2 focus:ring-indigo-500 shadow-sm cursor-pointer hover:bg-slate-50 transition-colors"
                  >
                    {batches.map(b => (
                      <option key={b} value={b}>{b === 'All' ? 'All Batches' : b}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Search Field */}
              <div className="relative w-full md:w-80 group">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-slate-400 group-focus-within:text-indigo-500 transition-colors" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                  </svg>
                </div>
                <input
                  type="text"
                  placeholder="Search by name, reg no, or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="block w-full pl-10 pr-4 py-2.5 bg-white border-slate-200 rounded-xl text-sm font-medium placeholder-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent shadow-sm transition-all"
                />
              </div>
            </div>

            {/* Data Table */}
            {isLoading ? (
              <div className="glass-panel rounded-3xl p-32 flex justify-center items-center">
                <div className="loading-spinner border-t-indigo-600"></div>
              </div>
            ) : filteredStudents.length > 0 ? (
              <div className="glass-panel rounded-3xl overflow-hidden shadow-2xl shadow-indigo-900/5 border border-white/60">
                <div className="overflow-x-auto custom-scrollbar">
                  <table className="min-w-full divide-y divide-slate-100">
                    <thead className="bg-indigo-600 text-white">
                      <tr>
                        <th scope="col" className="px-6 py-5 text-left text-xs font-bold text-indigo-100 uppercase tracking-widest">Student Profile</th>
                        <th scope="col" className="px-6 py-5 text-left text-xs font-bold text-indigo-100 uppercase tracking-widest">Contact Info</th>
                        <th scope="col" className="px-6 py-5 text-left text-xs font-bold text-indigo-100 uppercase tracking-widest">Batch</th>
                        <th scope="col" className="px-6 py-5 text-left text-xs font-bold text-indigo-100 uppercase tracking-widest">Academics</th>
                        <th scope="col" className="px-6 py-5 text-left text-xs font-bold text-indigo-100 uppercase tracking-widest">Work</th>
                        <th scope="col" className="px-6 py-5 text-center text-xs font-bold text-indigo-100 uppercase tracking-widest">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      <AnimatePresence>
                        {currentItems.map((student, idx) => (
                          <motion.tr
                            key={student.regno}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2, delay: idx * 0.03 }}
                            className="row-hover-effect group even:bg-slate-50"
                          >
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center">
                                <div className="flex-shrink-0 h-14 w-14 relative">
                                  {student.profile_picture_url !== '-' ? (
                                    <img className="h-14 w-14 rounded-full object-cover ring-4 ring-white shadow-md" src={student.profile_picture_url} alt="" />
                                  ) : (
                                    <div className="h-14 w-14 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-xl ring-4 ring-white shadow-md">
                                      {student.name.charAt(0)}
                                    </div>
                                  )}
                                </div>
                                <div className="ml-5">
                                  <div className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">{student.name}</div>
                                  <div className="text-xs font-mono text-slate-400 mt-1">{student.regno}</div>
                                  <div className="flex items-center mt-1.5 text-xs text-slate-500">
                                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-2 animate-pulse"></div>
                                    {student.location}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex flex-col gap-2">
                                <div className="text-sm font-medium text-slate-600 flex items-center gap-2 group-hover:text-indigo-600 transition-colors">
                                  <svg className="w-4 h-4 text-slate-300 group-hover:text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                                  {student.email}
                                </div>
                                <div className="text-sm font-medium text-slate-500 flex items-center gap-2">
                                  <svg className="w-4 h-4 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                                  {student.phone}
                                </div>
                                <div className="flex items-center gap-2 mt-1">
                                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-pink-50 text-pink-700 border border-pink-100">
                                    {student.blood_group}
                                  </span>
                                  <span className="text-xs text-slate-400">Born: {student.dob}</span>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-100 shadow-sm">
                                {student.batch}
                              </span>
                            </td>
                            <td className="px-6 py-4 min-w-[280px]">
                              {student.education_details !== '-' ? (
                                <div className="flex flex-col gap-2 max-h-32 overflow-y-auto pr-2 custom-scrollbar">
                                  {student.education_details.split(' | ').map((entry, i) => (
                                    <div key={i} className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 hover:border-indigo-200 hover:bg-white hover:shadow-sm transition-all text-xs relative overflow-hidden">
                                      <div className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-400 opacity-50"></div>
                                      {entry.split('; ').map((field, j) => (
                                        <div key={j} className="mb-0.5 text-slate-600 pl-2 leading-relaxed">
                                          {field}
                                        </div>
                                      ))}
                                    </div>
                                  ))}
                                </div>
                              ) : <span className="text-xs text-slate-400 italic pl-2 border-l-2 border-slate-200">No records found</span>}
                            </td>
                            <td className="px-6 py-4 min-w-[280px]">
                              {student.experience_details !== '-' ? (
                                <div className="flex flex-col gap-2 max-h-32 overflow-y-auto pr-2 custom-scrollbar">
                                  {student.experience_details.split(' | ').map((entry, i) => (
                                    <div key={i} className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 hover:border-purple-200 hover:bg-white hover:shadow-sm transition-all text-xs relative overflow-hidden">
                                      <div className="absolute left-0 top-0 bottom-0 w-1 bg-purple-400 opacity-50"></div>
                                      {entry.split('; ').map((field, j) => (
                                        <div key={j} className="mb-0.5 text-slate-600 pl-2 leading-relaxed">
                                          {field}
                                        </div>
                                      ))}
                                    </div>
                                  ))}
                                </div>
                              ) : <span className="text-xs text-slate-400 italic pl-2 border-l-2 border-slate-200">No records found</span>}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-center">
                              <div className="flex gap-2 justify-center">
                                {student.linkedin_url !== '-' ? (
                                  <a href={student.linkedin_url} target="_blank" rel="noopener noreferrer" className="w-8 h-8 flex items-center justify-center rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white hover:shadow-lg hover:shadow-blue-500/30 transition-all transform hover:-translate-y-1">
                                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" /></svg>
                                  </a>
                                ) : (
                                  <div className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-100 text-slate-300 cursor-not-allowed">
                                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" /></svg>
                                  </div>
                                )}

                                {student.github_url !== '-' ? (
                                  <a href={student.github_url} target="_blank" rel="noopener noreferrer" className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-800 hover:text-white hover:shadow-lg hover:shadow-slate-800/30 transition-all transform hover:-translate-y-1">
                                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" /></svg>
                                  </a>
                                ) : (
                                  <div className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-100 text-slate-300 cursor-not-allowed">
                                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" /></svg>
                                  </div>
                                )}

                                {student.portfolio_url !== '-' ? (
                                  <a href={student.portfolio_url} target="_blank" rel="noopener noreferrer" className="w-8 h-8 flex items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white hover:shadow-lg hover:shadow-emerald-500/30 transition-all transform hover:-translate-y-1">
                                    <ArrowLeftIcon className="w-4 h-4 rotate-135" />
                                  </a>
                                ) : (
                                  <div className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-100 text-slate-300 cursor-not-allowed">
                                    <ArrowLeftIcon className="w-4 h-4 rotate-135" />
                                  </div>
                                )}
                              </div>
                            </td>
                          </motion.tr>
                        ))}
                      </AnimatePresence>
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <div className="bg-slate-50/50 border-t border-slate-200 px-6 py-4 flex items-center justify-between backdrop-blur-sm">
                  <div className="text-sm font-medium text-slate-500">
                    Showing <span className="font-bold text-slate-900">{indexOfFirstItem + 1}</span> to <span className="font-bold text-slate-900">{Math.min(indexOfLastItem, filteredStudents.length)}</span> of <span className="font-bold text-slate-900">{filteredStudents.length}</span> entries
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => paginate(Math.max(1, currentPage - 1))}
                      disabled={currentPage === 1}
                      className="p-2 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-indigo-600 hover:border-indigo-600 disabled:opacity-40 disabled:hover:text-slate-500 disabled:hover:border-slate-200 transition-all shadow-sm"
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
                    </button>

                    <div className="flex items-center gap-1">
                      {[...Array(totalPages)].map((_, i) => {
                        if (totalPages > 7 && (i > 1 && i < totalPages - 2 && Math.abs(currentPage - (i + 1)) > 1)) {
                          if (i === 2 && currentPage > 4) return <span key={i} className="px-1 text-slate-400">...</span>;
                          if (i === totalPages - 3 && currentPage < totalPages - 3) return null;
                          if (i === totalPages - 3) return <span key={i} className="px-1 text-slate-400">...</span>;
                          return null;
                        }

                        return (
                          <button
                            key={i + 1}
                            onClick={() => paginate(i + 1)}
                            className={`w-8 h-8 rounded-lg text-sm font-bold transition-all shadow-sm ${currentPage === i + 1
                              ? 'bg-indigo-600 text-white shadow-indigo-500/30 ring-2 ring-indigo-200 ring-offset-1'
                              : 'bg-white border border-slate-200 text-slate-600 hover:border-indigo-600 hover:text-indigo-600'
                              }`}
                          >
                            {i + 1}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      onClick={() => paginate(Math.min(totalPages, currentPage + 1))}
                      disabled={currentPage === totalPages}
                      className="p-2 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-indigo-600 hover:border-indigo-600 disabled:opacity-40 disabled:hover:text-slate-500 disabled:hover:border-slate-200 transition-all shadow-sm"
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="glass-panel rounded-3xl p-16 text-center max-w-lg mx-auto mt-10">
                <div className="bg-slate-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner ring-4 ring-white">
                  <Users className="w-10 h-10 text-slate-300" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2">No Students Found</h3>
                <p className="text-slate-500">We couldn't find any students matching your criteria.</p>
                <button
                  onClick={() => { setSearchTerm(''); setFilterBatch('All'); }}
                  className="mt-6 px-6 py-2 bg-indigo-50 text-indigo-700 font-bold rounded-full hover:bg-indigo-100 transition-colors"
                >
                  Clear Filters
                </button>
              </div>
            )}
          </motion.div>
        )}

        {/* Global Toast Container */}
        <div className="fixed top-24 right-6 z-[100] flex flex-col gap-3 pointer-events-none">
          <AnimatePresence>
            {toasts.map((toast) => (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, x: 50, scale: 0.9 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.2 } }}
                className={`pointer-events-auto flex items-center gap-4 px-6 py-4 rounded-2xl shadow-2xl text-white font-semibold min-w-[340px] backdrop-blur-md border border-white/20 ${toast.type === 'success' ? 'bg-gradient-to-r from-emerald-500 to-teal-500' : 'bg-gradient-to-r from-red-500 to-pink-600'
                  }`}
              >
                <div className={`p-1 rounded-full ${toast.type === 'success' ? 'bg-emerald-600/30' : 'bg-red-600/30'}`}>
                  {toast.type === 'success' ? <CheckCircleIcon className="w-6 h-6" /> : <ExclamationCircleIcon className="w-6 h-6" />}
                </div>
                <span className="text-shadow-sm">{toast.message}</span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </AnimatePresence>
    </div>
  );
}

export default ManageStudents;