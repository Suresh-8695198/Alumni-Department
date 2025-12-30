import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, Calendar, Briefcase, MapPin, DollarSign, User, X } from 'lucide-react';
import { toast } from 'react-toastify';
import axios from 'axios';

const PastPostedJobs = ({ isOpen, onClose, departmentId, departmentName }) => {
  const [pastJobs, setPastJobs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const [confirmJobId, setConfirmJobId] = useState(null);
  const [confirmJobTitle, setConfirmJobTitle] = useState('');

  // Fixed positions for clocks
  const clockPositions = [
    { left: '10%', top: '0%' },
    { left: '20%', top: '20%' },
    { left: '5%', top: '30%' },
    { left: '9%', top: '68%' },
    { left: '50%', top: '20%' },
    { left: '60%', top: '90%' },
    { left: '70%', top: '40%' },
    { left: '80%', top: '70%' },
    { left: '15%', top: '50%' },
    { left: '85%', top: '25%' },
    { left: '25%', top: '45%' },
    { left: '35%', top: '85%' },
    { left: '79%', top: '35%' },
    { left: '55%', top: '65%' },
    { left: '75%', top: '29%' },
  ];

  // Fetch past jobs
  useEffect(() => {
    if (!isOpen || !departmentId) return;

    const fetchPastJobs = async () => {
      try {
        setLoading(true);
        const response = await axios.post('http://localhost:8000/api/get-past-jobs/', {}, {
          withCredentials: true,
          headers: { 'Content-Type': 'application/json' },
        });
        console.log('Past jobs response:', response.data);
        const jobs = (response.data.jobs || []).map(job => ({
          ...job,
          application_deadline: job.application_deadline || new Date().toISOString(),
          degree: job.degree_name || 'Other',
          salary_min: job.salary_min ?? 0,
          salary_max: job.salary_max ?? 0,
          is_paid_internship: job.is_paid_internship ?? 0,
        }));
        setPastJobs(jobs);
        setLoading(false);
      } catch (err) {
        const message = 'Failed to fetch past job posts. Please try again.';
        setError(message);
        setLoading(false);
        toast.error(message);
        console.error('Error fetching past jobs:', err);
      }
    };
    fetchPastJobs();
  }, [isOpen, departmentId]);

  // Format salary text
  const formatSalaryText = (job) => {
    if (job.job_type === 'Internship') {
      return job.is_paid_internship ? 'Paid' : 'Unpaid';
    }
    if (job.salary_min != null && job.salary_max != null) {
      return `$${job.salary_min.toLocaleString()} - $${job.salary_max.toLocaleString()}${job.salary_negotiable ? ' (Negotiable)' : ''}`;
    }
    return 'Salary not specified';
  };

  // Group jobs byyear and month
  const groupedJobs = useMemo(() => {
    const grouped = {};
    pastJobs.forEach(job => {
      const deadline = new Date(job.application_deadline);
      const year = deadline.getFullYear();
      const month = deadline.toLocaleString('default', { month: 'long' });
      const key = `${year}-${month}`;
      if (!grouped[key]) {
        grouped[key] = { year, month, jobs: [] };
      }
      grouped[key].jobs.push(job);
    });
    return Object.values(grouped).sort((a, b) => b.year - a.year || new Date(`1 ${b.month} 2000`) - new Date(`1 ${a.month} 2000`));
  }, [pastJobs]);

  // Open confirmation modal for single job
  const openDeleteConfirm = (jobId, jobTitle) => {
    setConfirmAction('single');
    setConfirmJobId(jobId);
    setConfirmJobTitle(jobTitle);
    setShowConfirmModal(true);
  };

  // Open confirmation modal for all jobs
  const openDeleteAllConfirm = () => {
    setConfirmAction('all');
    setConfirmJobId(null);
    setConfirmJobTitle('');
    setShowConfirmModal(true);
  };

  // Confirm deletion
  const handleConfirmDelete = async () => {
    if (confirmAction === 'single' && confirmJobId) {
      try {
        await axios.post('http://localhost:8000/api/delete-job/', { job_id: confirmJobId }, {
          withCredentials: true,
          headers: { 'Content-Type': 'application/json' },
        });
        setPastJobs(pastJobs.filter(job => job.job_id !== confirmJobId));
        toast.success('Job deleted successfully!');
      } catch (err) {
        toast.error('Failed to delete job. Please try again.');
      }
    } else if (confirmAction === 'all') {
      try {
        await axios.post('http://localhost:8000/api/delete-all-past-jobs/', {}, {
          withCredentials: true,
          headers: { 'Content-Type': 'application/json' },
        });
        setPastJobs([]);
        toast.success('All past jobs deleted successfully!');
      } catch (err) {
        toast.error('Failed to delete all past jobs. Please try again.');
      }
    }
    setShowConfirmModal(false);
  };

  // Degree-specific colors
  const degreeColors = {
    MCA: { bg: 'bg-blue-100', border: 'border-blue-500', text: 'text-blue-900', badge: 'bg-blue-600' },
    'MSc CS': { bg: 'bg-green-100', border: 'border-green-500', text: 'text-green-900', badge: 'bg-green-600' },
    'MSc DS': { bg: 'bg-orange-100', border: 'border-orange-500', text: 'text-orange-900', badge: 'bg-orange-600' },
    Other: { bg: 'bg-purple-100', border: 'border-purple-500', text: 'text-purple-900', badge: 'bg-purple-600' },
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            transition={{ duration: 0.5, ease: 'easeInOut' }}
            className="fixed inset-0 w-full h-full bg-white z-50 overflow-y-auto"
          >
            <style>
              {`
                @keyframes pulse {
                  0% { transform: scale(1); opacity: 0.3; }
                  50% { transform: scale(1.05); opacity: 0.5; }
                  100% { transform: scale(1); opacity: 0.3; }
                }
                @keyframes sparkle {
                  0% { opacity: 0; transform: scale(0); }
                  50% { opacity: 0.8; transform: scale(1); }
                  100% { opacity: 0; transform: scale(0); }
                }
                @keyframes flow {
                  0% { background-position: 0% 50%; }
                  50% { background-position: 100% 50%; }
                  100% { background-position: 0% 50%; }
                }
                @keyframes halo {
                  0% { box-shadow: 0 0 5px rgba(236, 72, 153, 0.5), 0 0 10px rgba(34, 211, 238, 0.5); }
                  50% { box-shadow: 0 0 20px rgba(236, 72, 153, 0.8), 0 0 30px rgba(34, 211, 238, 0.8); }
                  100% { box-shadow: 0 0 5px rgba(236, 72, 153, 0.5), 0 0 10px rgba(34, 211, 238, 0.5); }
                }
                @keyframes clockRotate {
                  from { transform: rotate(0deg); }
                  to { transform: rotate(360deg); }
                }
                .timeline-bg::before {
                  content: '';
                  position: absolute;
                  top: 0;
                  left: 0;
                  right: 0;
                  bottom: 0;
                  background: radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.1), transparent 70%);
                  animation: pulse 5s ease-in-out infinite;
                }
                .timeline-line {
                  background: linear-gradient(180deg, #860cd8ff, #7907c5ff, #340247ff, #4f0cebff);
                  background-size: 400% 400%;
                  animation: flow 8s ease-in-out infinite;
                  box-shadow: 0 0 15px rgba(135, 72, 236, 0.8);
                  position: absolute;
                  z-index: 1;
                  width: 8px;
                  border-radius: 4px;
                }
                .timeline-line::before {
                  content: '';
                  position: absolute;
                  width: 4px;
                  height: 4px;
                  background: rgba(255, 255, 255, 0.8);
                  border-radius: 50%;
                  top: 0;
                  left: 50%;
                  transform: translateX(-50%);
                  animation: sparkle 2s infinite;
                  animation-delay: 0s;
                }
                .timeline-line::after {
                  content: '';
                  position: absolute;
                  width: 4px;
                  height: 4px;
                  background: rgba(255, 255, 255, 0.8);
                  border-radius: 50%;
                  top: 50%;
                  left: 50%;
                  transform: translateX(-50%);
                  animation: sparkle 2s infinite;
                  animation-delay: 1s;
                }
                .timeline-dot {
                  background: radial-gradient(circle, #0413ecff, #0a4fe4ff, #500da8ff, #0984bdff);
                  animation: halo 1.5s ease-in-out infinite;
                  box-shadow: 0 0 10px rgba(157, 72, 236, 0.7);
                  z-index: 2;
                }
                .timeline-dot:hover {
                  transform: scale(1.5);
                  box-shadow: 0 0 25px rgba(15, 26, 184, 1), 0 0 35px rgba(67, 10, 221, 0.8), 0 0 45px rgba(16, 189, 166, 0.6);
                  animation: halo 0.5s ease-in-out infinite;
                }
                .divider {
                  height: 2px;
                  background: linear-gradient(to right, transparent, rgba(236, 72, 153, 0.3), transparent);
                  margin: 2rem 0;
                }
                .pulse-button {
                  position: relative;
                  overflow: hidden;
                }
                .pulse-button::before {
                  content: '';
                  position: absolute;
                  top: 50%;
                  left: 50%;
                  width: 0;
                  height: 0;
                  background: rgba(255, 255, 255, 0.3);
                  border-radius: 50%;
                  transform: translate(-50%, -50%);
                  transition: width 0.6s ease, height 0.6s ease;
                }
                .pulse-button:hover::before {
                  width: 200px;
                  height: 200px;
                }
                .pulse-button:hover {
                  box-shadow: 0 0 0 10px rgba(99, 102, 241, 0.3);
                  animation: pulseEffect 1.5s infinite;
                }
                @keyframes pulseEffect {
                  0% { box-shadow: 0 0 0 0 rgba(99, 102, 241, 0.4); }
                  50% { box-shadow: 0 0 0 10px rgba(99, 102, 241, 0.2); }
                  100% { box-shadow: 0 0 0 0 rgba(99, 102, 241, 0); }
                }
                .modern-card {
                  transition: all 0.3s ease;
                  transform: perspective(1000px);
                }
                .modern-card:hover {
                  transform: perspective(1000px) translateY(-4px) rotateX(2deg) rotateY(2deg);
                  box-shadow: 0 10px 20px rgba(99, 102, 241, 0.3);
                }
                .clock-bg {
                  position: absolute;
                  opacity: 0.15;
                  animation: clockRotate 20s linear infinite;
                  z-index: 0;
                }
                .job-detail-item {
                  display: flex;
                  align-items: center;
                  gap: 0.5rem;
                }
                .confirm-modal {
                  position: fixed;
                  top: 50%;
                  left: 50%;
                  transform: translate(-50%, -50%);
                  z-index: 100;
                  width: 100%;
                  max-width: 400px;
                  background: rgba(255, 255, 255, 0.9);
                  backdrop-filter: blur(10px);
                  border: 2px solid #8b5cf6;
                  border-radius: 16px;
                  padding: 24px;
                  box-shadow: 0 8px 32px rgba(99, 102, 241, 0.4);
                  
                }
                .confirm-backdrop {
                  position: fixed;
                  inset: 0;
                  background: rgba(0, 0, 0, 0.5);
                  backdrop-filter: blur(4px);
                  z-index: 99;
                  
                }
                .confirm-button {
                  background: linear-gradient(to right, #ef4444, #dc2626);
                  box-shadow: 0 0 10px rgba(239, 68, 68, 0.5);
                  transition: all 0.3s ease;
                }
                .confirm-button:hover {
                  box-shadow: 0 0 20px rgba(239, 68, 68, 0.8);
                  transform: scale(1.05);
                }
              `}
            </style>
            <div className="relative w-full h-full">
              {/* Background SVG Clocks */}
              {clockPositions.map((pos, i) => (
                <svg
                  key={i}
                  className="clock-bg"
                  width="100"
                  height="100"
                  viewBox="0 0 100 100"
                  style={{
                    left: pos.left,
                    top: pos.top,
                    transform: `scale(${0.5 + (i % 3) * 0.2})`,
                  }}
                >
                  <circle cx="50" cy="50" r="45" fill="#6B7280" stroke="#6B7280" strokeWidth="5" />
                  <path d="M50 20V50L65 60" stroke="white" strokeWidth="5" strokeLinecap="round" />
                  <circle cx="50" cy="50" r="5" fill="white" />
                </svg>
              ))}
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
                className="relative p-8 max-w-6xl mx-auto bg-white/80 backdrop-blur-lg border-4 border-purple-500 rounded-2xl shadow-2xl mt-16 mb-16 z-10"
              >
                <div className="flex justify-between items-center mb-8">
                  <h2 className="text-4xl font-poppins font-extrabold text-indigo-900 tracking-tight">
                    Past Posted Jobs - {departmentName}
                  </h2>
                  <motion.button
                    onClick={(e) => {
                      e.stopPropagation();
                      console.log('Close button clicked');
                      onClose();
                    }}
                    className="relative text-white bg-indigo-600 hover:bg-indigo-800 rounded-full p-3 transition-all z-50 pulse-button"
                    whileHover={{ scale: 1.2 }}
                    whileTap={{ scale: 0.9 }}
                  >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <circle cx="12" cy="12" r="10" stroke="white" strokeWidth="2" />
                      <path d="M12 6V12L16 14" stroke="white" strokeWidth="2" strokeLinecap="round" />
                      <circle cx="12" cy="12" r="2" fill="white" />
                    </svg>
                  </motion.button>
                </div>
                <motion.button
                  onClick={openDeleteAllConfirm}
                  className="mb-8 flex items-center px-6 py-3 bg-gradient-to-r from-red-500 to-red-700 text-white rounded-lg font-poppins font-semibold hover:from-red-600 hover:to-red-800 transition-all pulse-button shadow-lg"
                  whileHover={{ scale: 1.05, translateY: -2 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Trash2 className="w-5 h-5 mr-2" />
                  Delete All Past Jobs
                </motion.button>
                {loading ? (
                  <div className="flex justify-center items-center h-64">
                    <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : error ? (
                  <div className="text-center text-red-600 bg-red-50 p-6 rounded-xl shadow-md">{error}</div>
                ) : groupedJobs.length === 0 ? (
                  <div className="text-center text-gray-500 bg-white/90 p-8 rounded-xl shadow-md font-poppins">
                    No past job postings available.
                  </div>
                ) : (
                  <div className="relative pl-10">
                    <div className="absolute left-4 top-0 bottom-0 timeline-line" />
                    {groupedJobs.map((group, index) => (
                      <motion.div
                        key={`${group.year}-${group.month}`}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: index * 0.2 }}
                        className="mb-12"
                      >
                        <div className="flex items-center mb-6">
                          <motion.div
                            className="w-4 h-4 rounded-full mr-4 timeline-dot"
                            whileHover={{ scale: 1.5 }}
                          />
                          <h3 className="text-2xl font-poppins font-bold text-indigo-900">
                            {group.month} {group.year}
                          </h3>
                        </div>
                        <div className="space-y-6">
                          {group.jobs.map(job => (
                            <motion.div
                              key={job.job_id}
                              className={`modern-card relative bg-white/90 rounded-xl p-6 shadow-lg border-2 ${degreeColors[job.degree]?.border || 'border-purple-500'} hover:border-indigo-600`}
                              whileHover={{ scale: 1.03 }}
                            >
                              <div className="flex justify-between items-start">
                                <div className="space-y-6">
                                  <h4 className="text-xl font-poppins font-semibold text-indigo-900">{job.job_title || 'N/A'}</h4>
                                  <div className="space-y-4 text-gray-700 text-normal font-poppins">
                                    <div className="job-detail-item flex items-center">
                                      <Briefcase className="w-5 h-5 mr-2 text-indigo-600" />
                                      <span className="font-semibold">Company: </span> {job.company_name || 'N/A'}
                                    </div>
                                    <div className="job-detail-item flex items-center">
                                      <MapPin className="w-5 h-5 mr-2 text-indigo-600" />
                                      <span className="font-semibold">Location: </span> {job.location || 'N/A'}
                                    </div>
                                    <div className="job-detail-item flex items-center">
                                      <Calendar className="w-5 h-5 mr-2 text-indigo-600" />
                                      <span className="font-semibold">Deadline: </span> {job.application_deadline ? new Date(job.application_deadline).toLocaleDateString() : 'N/A'}
                                    </div>
                                    <div className="job-detail-item flex items-center">
                                      <DollarSign className="w-5 h-5 mr-2 text-indigo-600" />
                                      <span className="font-semibold">{job.job_type === 'Internship' ? 'Internship Type: ' : 'Salary: '}</span> {formatSalaryText(job)}
                                    </div>
                                    <div className="job-detail-item flex items-center">
                                      <User className="w-5 h-5 mr-2 text-indigo-600" />
                                      <span className="font-semibold">Posted by: </span> {job.alumni_name || 'N/A'}
                                    </div>
                                  </div>
                                </div>
                                <motion.button
                                  onClick={() => openDeleteConfirm(job.job_id, job.job_title)}
                                  className="flex items-center px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg font-poppins font-semibold hover:from-red-600 hover:to-red-700 transition-all pulse-button"
                                  whileHover={{ scale: 1.05 }}
                                  whileTap={{ scale: 0.95 }}
                                >
                                  <Trash2 className="w-4 h-4 mr-2" />
                                  Delete
                                </motion.button>
                              </div>
                              <motion.span
                                className={`inline-block mt-4 px-3 py-1 text-sm font-semibold text-white rounded-full ${degreeColors[job.degree]?.badge || 'bg-purple-600'}`}
                              >
                                {job.degree}
                              </motion.span>
                            </motion.div>
                          ))}
                        </div>
                        <div className="divider" />
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>
            </div>
          </motion.div>
<AnimatePresence>
  {showConfirmModal && (
    <div className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur flex items-center justify-center overflow-auto" style={{ position: 'fixed !important', inset: '0 !important', zIndex: '9999 !important' }}>
      <motion.div
        className="fixed bg-black/60 backdrop-blur-sm z-[10000]"
        style={{ position: 'fixed !important', inset: '0 !important', zIndex: '10000 !important' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        onClick={() => setShowConfirmModal(false)}
      />
      <motion.div
        className="relative w-full max-w-md bg-white/95 backdrop-blur-lg border-2 border-purple-500 rounded-2xl p-6 shadow-2xl z-[10001] !important"
        style={{
          position: 'fixed !important',
          left: '50% !important',
          top: '50% !important',
          transform: 'translate(-50%, -50%) !important',
          minHeight: '200px',
          maxHeight: '90vh',
          overflowY: 'auto',
        }}
        initial={{ opacity: 0, scale: 0.8, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.8, y: 20 }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
      >
        <div className="flex flex-col items-center mb-6">
          <h3 className="text-2xl font-poppins font-bold text-indigo-900  text-center">
            Confirm Deletion
          </h3>
          <motion.button
            onClick={() => setShowConfirmModal(false)}
            className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 transition-colors"
            whileHover={{ scale: 1.2 }}
            whileTap={{ scale: 0.9 }}
          >
            <X className="w-6 h-6" />
          </motion.button>
        </div>
        <p className="text-gray-700 font-poppins font-semibold text-base leading-relaxed mb-6 text-center px-4">
          {confirmAction === 'single'
            ? `Are you sure you want to delete "${confirmJobTitle}"? This action cannot be undone.`
            : 'Are you sure you want to delete all past jobs? This action cannot be undone.'}
        </p>
        <div className="flex justify-center gap-4">
          <motion.button
            onClick={() => setShowConfirmModal(false)}
            className="px-6 py-3 bg-gray-200 text-gray-800 rounded-lg font-poppins font-semibold hover:bg-gray-300 transition-all shadow-md"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            Cancel
          </motion.button>
          <motion.button
            onClick={handleConfirmDelete}
            className="px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg font-poppins font-semibold hover:from-red-600 hover:to-red-700 shadow-md transition-all"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            Confirm Delete
          </motion.button>
        </div>
      </motion.div>
    </div>
  )}
</AnimatePresence>
        </>
      )}
    </AnimatePresence>
  );
};

export default PastPostedJobs;