import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, Loader2, Search, BriefcaseIcon, X, Download, Printer, MapPin, Clock, DollarSign, Filter, ChevronDown, XCircle } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import periyarLogo from '../assets/Logo.png';

const PendingVerifications = () => {
  const { state } = useLocation();
  const navigate = useNavigate();
  const departmentId = state?.department_id;
  const departmentName = state?.department_name || 'Computer Science Department';
  const sidebarRef = useRef(null);
  const posterRef = useRef(null);

  // State management
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [verifying, setVerifying] = useState({});
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters] = useState({
    jobType: [],
    location: [],
    salaryRange: [],
    postedWithin: '',
    experienceLevel: [],
    workType: [],
  });

  // Debug state
  useEffect(() => {
    console.log('useLocation state:', state);
    console.log('Department ID:', departmentId);
    if (!departmentId) {
      toast.error('Department ID not found. Redirecting to login...');
      setTimeout(() => navigate('/login'), 3000);
    }
  }, [departmentId, navigate]);

  // Debug sidebar state
  useEffect(() => {
    console.log('Sidebar state:', { sidebarOpen, selectedJob });
  }, [sidebarOpen, selectedJob]);

  // Fetch job posts
  useEffect(() => {
    const fetchJobs = async () => {
      try {
        setLoading(true);
        const response = await axios.post('http://localhost:8000/api/get-pending-jobs/', {}, {
          withCredentials: true,
          headers: { 'Content-Type': 'application/json' },
        });
        const validatedJobs = (response.data.jobs || []).map(job => ({
          ...job,
          verified: false,
          salary_min: job.salary_min ?? 0,
          salary_max: job.salary_max ?? 0,
          application_url: job.application_url || 'https://example.com/apply',
          application_start_date: job.application_start_date || new Date().toISOString(),
          application_image: job.application_image || 'https://via.placeholder.com/100?text=Company+Logo',
          alumni_name: job.alumni_name || 'Unknown Poster',
          job_image: job.job_image || null,
          is_paid_internship: job.is_paid_internship ?? 0,
          experience_level: job.experience_level || 'N/A',
          work_type: job.work_type || 'N/A',
        }));
        setJobs(validatedJobs);
        setLoading(false);
        console.log('Fetched jobs:', validatedJobs);
      } catch (err) {
        const message = err.response?.status === 401 ? 'Please log in to view pending jobs' : 'Failed to fetch job posts. Please try again.';
        setError(message);
        setLoading(false);
        toast.error(message);
      }
    };
    if (departmentId) {
      fetchJobs();
    } else {
      setError('Department ID not found. Please log in again.');
      setLoading(false);
    }
  }, [departmentId]);

  // Handle job verification
  const handleVerifyJob = async (jobId) => {
    if (!departmentId) {
      toast.error('Department ID not found');
      navigate('/login');
      return;
    }

    setVerifying((prev) => ({ ...prev, [jobId]: true }));
    try {
      console.log('Sending verify-job request with payload:', { job_id: jobId, department_id: departmentId });
      const response = await axios.post('http://localhost:8000/api/verify-job/', {
        job_id: jobId,
        department_id: departmentId,
      }, {
        withCredentials: true,
        headers: { 'Content-Type': 'application/json' },
      });
      if (response.data.status === 'success') {
        setJobs((prevJobs) => {
          console.log('Removing job_id from jobs:', jobId);
          return prevJobs.filter((job) => job.job_id !== jobId);
        });
        setSidebarOpen(false);
        setSelectedJob(null);
        toast.success('Job verified successfully!');
        console.log('Application URL for job_id', jobId, ':', selectedJob?.application_url);
      } else {
        toast.error(response.data.message || 'Failed to verify job.');
      }
    } catch (err) {
      const message = err.response?.status === 401 ? 'Please log in to verify jobs' : err.response?.data?.message || 'Error verifying job.';
      toast.error(message);
      console.error('Verify job error:', err);
    } finally {
      setVerifying((prev) => ({ ...prev, [jobId]: false }));
    }
  };

  // Close sidebar
  const closeSidebar = () => {
    setSidebarOpen(false);
    setSelectedJob(null);
    console.log('Closing sidebar without removing job');
  };

  // Format salary text to prevent overflow
  const formatSalaryText = (job) => {
    if (job.job_type === 'Internship') {
      return job.is_paid_internship ? 'Paid' : 'Unpaid';
    }
    if (job.salary_min != null && job.salary_max != null) {
      const salaryText = `$${job.salary_min.toLocaleString()} - $${job.salary_max.toLocaleString()}${job.salary_negotiable ? ' (Negotiable)' : ''}`;
      return salaryText.length > 30 ? `${salaryText.substring(0, 27)}...` : salaryText;
    }
    return 'Salary not specified';
  };

  // Download PDF with improved alignment and border visibility
  const downloadPDF = async () => {
    if (!selectedJob) {
      toast.error('No job selected for PDF generation.');
      return;
    }

    if (!posterRef.current) {
      toast.error('Poster content not found.');
      return;
    }

    try {
      const element = posterRef.current;
      // Temporarily adjust styles for PDF capture
      element.style.width = '190mm';
      element.style.height = '277mm';
      element.style.overflow = 'hidden';
      element.style.boxSizing = 'border-box';
      element.style.border = '4mm solid #4B0082'; // Ensure border is visible in PDF

      // Adjust internship badge and QR code container for centering
      const badge = element.querySelector('.job-type-badge');
      if (badge) {
        badge.style.display = 'inline-block';
        badge.style.margin = '0 auto';
      }

      const qrContainer = element.querySelector('.qr-container');
      if (qrContainer) {
        qrContainer.style.display = 'flex';
        qrContainer.style.justifyContent = 'center';
        qrContainer.style.alignItems = 'center';
        qrContainer.style.width = '100%';
      }

      const canvas = await html2canvas(element, {
        scale: 3, // High resolution for better quality
        useCORS: true,
        backgroundColor: '#FFFFFF',
        width: 714, // 190mm at 96dpi
        height: 1042, // 277mm at 96dpi
        windowWidth: 794, // A4 width with margins
        windowHeight: 1123, // A4 height with margins
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = 210;
      const pageHeight = 297;
      const imgWidth = 190;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      const margin = 10;
      const maxImgHeight = pageHeight - 2 * margin;

      let scaleFactor = 1;
      if (imgHeight > maxImgHeight) {
        scaleFactor = maxImgHeight / imgHeight;
      }

      const scaledImgWidth = imgWidth * scaleFactor;
      const scaledImgHeight = imgHeight * scaleFactor;
      const xOffset = (pageWidth - scaledImgWidth) / 2; // Center horizontally
      const yOffset = margin; // Top margin

      pdf.addImage(imgData, 'JPEG', xOffset, yOffset, scaledImgWidth, scaledImgHeight);

      const safeFileName = (selectedJob.job_title || 'Job_Poster').replace(/[^a-zA-Z0-9]/g, '_');
      pdf.save(`Job_Poster_${safeFileName}.pdf`);
      toast.success('PDF downloaded successfully!');

      // Reset styles after capture
      element.style.width = '';
      element.style.height = '';
      element.style.overflow = '';
      element.style.boxSizing = '';
      element.style.border = '4px solid #4B0082';
      if (badge) {
        badge.style.display = '';
        badge.style.margin = '';
      }
      if (qrContainer) {
        qrContainer.style.display = '';
        qrContainer.style.justifyContent = '';
        qrContainer.style.alignItems = '';
        qrContainer.style.width = '';
      }
    } catch (err) {
      console.error('PDF generation error:', err);
      toast.error('Failed to generate PDF. Please try again.');
    }
  };

  // Print sidebar
  const printPoster = () => {
    console.log('Print styles applied');
    window.print();
  };

  // Filter jobs
  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      const matchesSearch =
        job.job_title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job.alumni_name?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesJobType =
        filters.jobType.length === 0 || filters.jobType.includes(job.job_type);

      const matchesLocation =
        filters.location.length === 0 ||
        filters.location.some((loc) => job.location?.toLowerCase().includes(loc.toLowerCase()));

      const matchesSalary =
        filters.salaryRange.length === 0 ||
        filters.salaryRange.some((range) => {
          if (job.job_type === 'Internship') {
            return (
              (range === 'Paid' && job.is_paid_internship) ||
              (range === 'Unpaid' && !job.is_paid_internship)
            );
          }
          const [min, max] = range.split('-').map(Number);
          return job.salary_min >= min && (max ? job.salary_max <= max : true);
        });

      const matchesPostedWithin = !filters.postedWithin || (() => {
        const jobDate = new Date(job.application_start_date);
        const currentDate = new Date('2025-07-27');
        const diffDays = (currentDate - jobDate) / (1000 * 60 * 60 * 24);
        return (
          (filters.postedWithin === '7' && diffDays <= 7) ||
          (filters.postedWithin === '30' && diffDays <= 30) ||
          (filters.postedWithin === '90' && diffDays <= 90)
        );
      })();

      const matchesExperienceLevel =
        filters.experienceLevel.length === 0 ||
        filters.experienceLevel.includes(job.experience_level);

      const matchesWorkType =
        filters.workType.length === 0 || filters.workType.includes(job.work_type);

      return (
        matchesSearch &&
        matchesJobType &&
        matchesLocation &&
        matchesSalary &&
        matchesPostedWithin &&
        matchesExperienceLevel &&
        matchesWorkType
      );
    });
  }, [jobs, searchTerm, filters]);

  // Open sidebar
  const openSidebar = (job) => {
    setSelectedJob(job);
    setSidebarOpen(true);
    console.log('Opening sidebar for job:', job.job_id);
  };

  // Check if job is new (within 7 days)
  const isNewJob = (startDate) => {
    const jobDate = new Date(startDate);
    const currentDate = new Date('2025-07-27');
    const diffDays = (currentDate - jobDate) / (1000 * 60 * 60 * 24);
    return diffDays <= 7;
  };

  // Filter options
  const jobTypeOptions = ['Full-time', 'Internship'];
  const locationOptions = Array.from(new Set(jobs.map((job) => job.location).filter(Boolean)));
  const salaryRangeOptions = [
    '0-50000',
    '50000-100000',
    '100000-150000',
    '150000+',
    'Paid',
    'Unpaid',
  ];
  const postedWithinOptions = [
    { value: '7', label: 'Last 7 Days' },
    { value: '30', label: 'Last 30 Days' },
    { value: '90', label: 'Last 90 Days' },
  ];
  const experienceLevelOptions = ['Entry', 'Mid', 'Senior'];
  const workTypeOptions = ['Remote', 'On-site', 'Hybrid'];

  // Handle filter changes
  const toggleFilter = useCallback((category, value) => {
    setFilters((prev) => {
      const current = prev[category];
      if (Array.isArray(current)) {
        return {
          ...prev,
          [category]: current.includes(value)
            ? current.filter((item) => item !== value)
            : [...current, value],
        };
      }
      return {
        ...prev,
        [category]: prev[category] === value ? '' : value,
      };
    });
  }, []);

  // Clear all filters
  const clearFilters = () => {
    setFilters({
      jobType: [],
      location: [],
      salaryRange: [],
      postedWithin: '',
      experienceLevel: [],
      workType: [],
    });
    setSearchTerm('');
  };

  // Remove individual filter
  const removeFilter = (category, value) => {
    setFilters((prev) => {
      if (Array.isArray(prev[category])) {
        return {
          ...prev,
          [category]: prev[category].filter((item) => item !== value),
        };
      }
      return {
        ...prev,
        [category]: '',
      };
    });
  };

  // Get active filters for summary
  const activeFilters = useMemo(() => {
    const active = [];
    Object.entries(filters).forEach(([category, value]) => {
      if (Array.isArray(value) && value.length > 0) {
        value.forEach((val) => active.push({ category, value: val }));
      } else if (value) {
        active.push({ category, value });
      }
    });
    return active;
  }, [filters]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-50 p-8 font-inter">
      <ToastContainer position="top-right" autoClose={3000} />
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="max-w-7xl mx-auto"
      >
        <div className="flex flex-col gap-6 mb-12">
          <h1 className="text-5xl font-extrabold text-indigo-900 flex items-center tracking-tight font-bebas">
            <BriefcaseIcon className="w-12 h-12 mr-4 text-purple-700" />
            Job Opportunities
          </h1>
          {/* Enhanced Filter Section */}
          <div className="relative">
            <motion.button
              onClick={() => setFilterOpen(!filterOpen)}
              className="flex items-center px-6 py-3 rounded-full bg-gradient-to-r from-blue-700 to-blue-600 text-white text-lg font-bold shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <Filter className="w-6 h-6 mr-3" />
              Filters
              <ChevronDown className={`w-6 h-6 ml-3 transform ${filterOpen ? 'rotate-180' : ''} transition-transform duration-300`} />
            </motion.button>
            <AnimatePresence>
              {filterOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -30, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -30, scale: 0.95 }}
                  transition={{ duration: 0.4, ease: 'easeOut' }}
                  className="absolute top-16 left-0 right-0 bg-white/90 backdrop-blur-xl rounded-2xl shadow-2xl p-8 z-50 border border-purple-300/50"
                  style={{
                    backgroundImage: 'radial-gradient(circle, rgba(139, 92, 246, 0.1) 1px, transparent 1px)',
                    backgroundSize: '8px 8px',
                    boxShadow: '0 10px 30px rgba(139, 92, 246, 0.3), 0 0 20px rgba(0, 206, 209, 0.2)',
                  }}
                >
                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-extrabold text-indigo-900">Filter Jobs</h2>
                    <button
                      onClick={clearFilters}
                      className="flex items-center px-4 py-2 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-700 transition-all duration-300"
                    >
                      <XCircle className="w-6 h-6 mr-2" />
                      Clear All
                    </button>
                  </div>
                  {/* Active Filters Summary */}
                  {activeFilters.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-6">
                      {activeFilters.map(({ category, value }, index) => (
                        <motion.div
                          key={`${category}-${value}-${index}`}
                          className="flex items-center px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-base font-semibold"
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.8 }}
                        >
                          {category === 'postedWithin'
                            ? postedWithinOptions.find((opt) => opt.value === value)?.label || value
                            : value}
                          <button
                            onClick={() => removeFilter(category, value)}
                            className="ml-2 text-purple-600 hover:text-purple-800"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </motion.div>
                      ))}
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                    {/* Search Input */}
                    <div>
                      <label className="block text-lg font-bold text-indigo-900 mb-3">Search</label>
                      <div className="relative">
                        <Search className="w-6 h-6 absolute left-4 top-1/2 transform -translate-y-1/2 text-purple-500" />
                        <input
                          type="text"
                          placeholder="Search jobs, companies, or alumni..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="w-full pl-12 pr-4 py-3 rounded-xl bg-white/80 shadow-lg focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all duration-300 text-gray-800 text-base placeholder-gray-400 border border-purple-200/50"
                        />
                      </div>
                    </div>
                    {/* Job Type Filter */}
                    <div>
                      <label className="block text-lg font-bold text-indigo-900 mb-3">Job Type</label>
                      <div className="space-y-3">
                        {jobTypeOptions.map((type) => (
                          <motion.div
                            key={type}
                            className="flex items-center bg-white/50 rounded-lg p-2 hover:bg-purple-50 transition-all duration-200"
                            whileHover={{ scale: 1.03, boxShadow: '0 4px 10px rgba(139, 92, 246, 0.2)' }}
                          >
                            <input
                              type="checkbox"
                              checked={filters.jobType.includes(type)}
                              onChange={() => toggleFilter('jobType', type)}
                              className="h-5 w-5 text-purple-600 rounded border-gray-300 focus:ring-purple-500"
                            />
                            <span className="ml-3 text-base font-semibold text-gray-800">{type}</span>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                    {/* Location Filter */}
                    <div>
                      <label className="block text-lg font-bold text-indigo-900 mb-3">Location</label>
                      <div className="space-y-3 max-h-118 overflow-y-auto scrollbar-thin scrollbar-thumb-purple-500 scrollbar-track-purple-100">
                        {locationOptions.map((loc) => (
                          <motion.div
                            key={loc}
                            className="flex items-center bg-white/50 rounded-lg p-2 hover:bg-purple-50 transition-all duration-200"
                            whileHover={{ scale: 1.03, boxShadow: '0 4px 10px rgba(139, 92, 246, 0.2)' }}
                          >
                            <input
                              type="checkbox"
                              checked={filters.location.includes(loc)}
                              onChange={() => toggleFilter('location', loc)}
                              className="h-5 w-5 text-purple-600 rounded border-gray-300 focus:ring-purple-500"
                            />
                            <span className="ml-3 text-base font-semibold text-gray-800">{loc}</span>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                    {/* Salary Range Filter */}
                    <div>
                      <label className="block text-lg font-bold text-indigo-900 mb-3">Salary/Internship Type</label>
                      <div className="space-y-3">
                        {salaryRangeOptions.map((range) => (
                          <motion.div
                            key={range}
                            className="flex items-center bg-white/50 rounded-lg p-2 hover:bg-purple-50 transition-all duration-200"
                            whileHover={{ scale: 1.03, boxShadow: '0 4px 10px rgba(139, 92, 246, 0.2)' }}
                          >
                            <input
                              type="checkbox"
                              checked={filters.salaryRange.includes(range)}
                              onChange={() => toggleFilter('salaryRange', range)}
                              className="h-5 w-5 text-purple-600 rounded border-gray-300 focus:ring-purple-500"
                            />
                            <span className="ml-3 text-base font-semibold text-gray-800">
                              {range.includes('-')
                                ? `$${parseInt(range.split('-')[0]).toLocaleString()} - ${
                                    range.split('-')[1]
                                      ? `$${parseInt(range.split('-')[1]).toLocaleString()}`
                                      : '+'
                                  }`
                                : range}
                            </span>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                    {/* Posted Within Filter */}
                    <div>
                      <label className="block text-lg font-bold text-indigo-900 mb-3">Posted Within</label>
                      <div className="space-y-3">
                        {postedWithinOptions.map((option) => (
                          <motion.div
                            key={option.value}
                            className="flex items-center bg-white/50 rounded-lg p-2 hover:bg-purple-50 transition-all duration-200"
                            whileHover={{ scale: 1.03, boxShadow: '0 4px 10px rgba(139, 92, 246, 0.2)' }}
                          >
                            <input
                              type="radio"
                              checked={filters.postedWithin === option.value}
                              onChange={() => toggleFilter('postedWithin', option.value)}
                              className="h-5 w-5 text-purple-600 border-gray-300 focus:ring-purple-500"
                            />
                            <span className="ml-3 text-base font-semibold text-gray-800">{option.label}</span>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {!departmentId && (
          <div className="text-center text-red-600 bg-red-50 p-4 rounded-xl mb-6 font-inter">
            Error: Department ID not found. Please log in again.
          </div>
        )}

        {loading ? (
          <div className="flex justify-center items-center h-64">
            <Loader2 className="w-12 h-12 text-purple-600 animate-spin" />
          </div>
        ) : error ? (
          <div className="text-center text-red-600 bg-red-50 p-4 rounded-xl font-inter">{error}</div>
        ) : filteredJobs.length === 0 ? (
          <div className="text-center text-gray-500 bg-white p-6 rounded-xl shadow-md font-inter">No job opportunities available.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <AnimatePresence>
              {filteredJobs.map((job, index) => (
                <motion.div
                  key={job.job_id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.5, ease: 'easeOut', delay: index * 0.1 }}
                  onClick={() => openSidebar(job)}
                  whileHover={{ scale: 0.99, boxShadow: '0 0 30px rgba(139, 92, 246, 0.9)' }}
                  className="relative bg-white/10 backdrop-blur-2xl bg-gradient-to-br from-purple-400/30 to-indigo-400/30 rounded-3xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden cursor-pointer ring-2 ring-purple-600 hover:ring-4 hover:ring-purple-900"
                  style={{
                    backgroundImage: 'radial-gradient(rgba(139,92,246,0.2) 1px, transparent 1px)',
                    backgroundSize: '10px 10px',
                  }}
                >
                  <div className="absolute inset-0 bg-[linear-gradient(45deg,rgba(139,92,246,0.15),transparent)] opacity-0 hover:opacity-100 transition-opacity duration-300"></div>
                  {isNewJob(job.application_start_date) && (
                    <motion.div
                      className="absolute top-2 left-2 bg-gradient-to-r from-green-500 to-emerald-500 text-white text-xs font-bold uppercase px-3 py-1 rounded-full shadow-lg hover:shadow-xl"
                      animate={{ scale: [1, 1.05, 1] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                    >
                      New
                    </motion.div>
                  )}
                  {job.job_type === 'Internship' && (
                    <motion.div
                      className="absolute top-2 right-2 bg-gradient-to-r from-teal-500 to-cyan-500 text-white text-xs font-bold uppercase px-3 py-1 rounded-full shadow-lg hover:shadow-xl transform rotate-3 translate-x-2 -translate-y-2"
                      animate={{ scale: [1, 1.05, 1] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                    >
                      Featured
                    </motion.div>
                  )}
                  <div className="p-10 sm:p-12 relative z-10">
                    <motion.img
                      src={job.application_image}
                      alt={`${job.company_name} Logo`}
                      className="absolute top-12 right-8 w-14 h-14 object-contain rounded-full ring-4 ring-purple-400/50 shadow-lg"
                      onError={(e) => (e.target.src = 'https://via.placeholder.com/100?text=Company+Logo')}
                      whileHover={{ scale: 1.2 }}
                      transition={{ duration: 0.2 }}
                    />
                    <h2 className="text-3xl sm:text-4xl font-black bg-clip-text text-transparent bg-gradient-to-r from-purple-900 to-indigo-900 mb-6 pr-24 font-bebas uppercase tracking-tight" style={{ textShadow: '0 2px 4px rgba(0,0,0,0.3)' }}>{job.job_title || 'Untitled Job'}</h2>
                    <div className="space-y-6 text-gray-700 text-xl font-semibold leading-relaxed tracking-wide">
                      <div className="flex items-center">
                        <motion.span whileHover={{ scale: 1.6 }} transition={{ duration: 0.2 }}>
                          <BriefcaseIcon className="w-10 h-10 mr-3 text-purple-600" />
                        </motion.span>
                        <span className="font-bold text-indigo-800">Company:</span> {job.company_name || 'N/A'}
                      </div>
                      {job.job_type && (
                        <motion.div
                          className={`bg-gradient-to-r ${job.job_type === 'Internship' ? 'from-teal-500 to-cyan-500' : 'from-indigo-500 to-blue-500'} text-white text-sm font-bold uppercase px-4 py-1 rounded-full shadow-lg hover:shadow-xl mx-auto w-fit`}
                          animate={{ scale: [1, 1.05, 1] }}
                          transition={{ duration: 1.5, repeat: Infinity }}
                        >
                          {job.job_type}
                        </motion.div>
                      )}
                      <div className="flex items-center">
                        <motion.span whileHover={{ scale: 1.6 }} transition={{ duration: 0.2 }}>
                          <MapPin className="w-10 h-10 mr-3 text-purple-600" />
                        </motion.span>
                        <span className="font-bold text-indigo-800">Location:</span> {job.location || 'N/A'}
                      </div>
                      <div className="flex items-center">
                        <motion.span whileHover={{ scale: 1.6 }} transition={{ duration: 0.2 }}>
                          <BriefcaseIcon className="w-10 h-10 mr-3 text-purple-600" />
                        </motion.span>
                        <span className="font-bold text-indigo-800">Job Type:</span> {job.job_type || 'N/A'}
                      </div>
                      <div className="flex items-center">
                        <motion.span whileHover={{ scale: 1.6 }} transition={{ duration: 0.2 }}>
                          <Clock className="w-10 h-10 mr-3 text-purple-600" />
                        </motion.span>
                        <span className="font-bold text-indigo-800">Deadline:</span> {job.application_deadline ? new Date(job.application_deadline).toLocaleDateString() : 'N/A'}
                      </div>
                      <div className="flex items-center">
                        <motion.span whileHover={{ scale: 1.6 }} transition={{ duration: 0.2 }}>
                          <DollarSign className="w-10 h-10 mr-3 text-purple-600" />
                        </motion.span>
                        <span className="font-bold text-indigo-800">{job.job_type === 'Internship' ? 'Internship Type' : 'Salary'}:</span>{' '}
                        <span className="max-w-[200px] text-left break-words">
                          {formatSalaryText(job)}
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* Right Sidebar (Poster Design) */}
        <AnimatePresence>
          {sidebarOpen && selectedJob && (
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.4, ease: 'easeInOut' }}
              className="fixed top-0 right-0 h-full w-[50vw] min-w-[400px] max-w-[900px] bg-gradient-to-br from-indigo-50 to-purple-50 shadow-2xl z-50 overflow-y-auto print:w-[210mm] print:h-[297mm] print:shadow-none print:bg-white sm:w-full border-l-4 border-indigo-600"
            >
              <motion.div
                ref={sidebarRef}
                className="relative p-6 font-inter flex flex-col items-center justify-start min-h-[297mm] print:p-[10mm] print:h-[297mm] print:box-border space-y-4 z-10 bg-gradient-to-br from-white/90 to-purple-100/90 m-4 rounded-3xl shadow-xl print:m-0 print:bg-white print:rounded-none print:visible"
                style={{
                  backgroundImage: 'linear-gradient(135deg, rgba(139, 92, 246, 0.1) 0%, rgba(0, 206, 209, 0.1) 100%), radial-gradient(circle, rgba(75, 0, 130, 0.15) 2px, transparent 2px)',
                  backgroundSize: 'cover, 8px 8px',
                  boxShadow: '0 10px 30px rgba(75, 0, 130, 0.2), 0 0 20px rgba(0, 206, 209, 0.3)',
                }}
              >
                <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-indigo-700 to-purple-700 rounded-t-3xl print:h-[2mm]"></div>
                <div className="absolute bottom-0 right-0 w-full h-2 bg-gradient-to-r from-purple-700 to-indigo-700 rounded-b-3xl print:h-[2mm]"></div>
                <button
                  onClick={closeSidebar}
                  className="absolute top-4 right-6 text-indigo-700 hover:text-indigo-900 transition-colors print:hidden z-10"
                  data-print-hidden="true"
                >
                  <X className="w-8 h-8" />
                </button>

                <motion.div
                  ref={posterRef}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                  className="relative z-10 flex flex-col items-center space-y-3 w-full max-w-[190mm] bg-white rounded-2xl shadow-2xl print:shadow-none print:rounded-none print:w-[190mm] print:h-[277mm] border-4 border-indigo-700 print:visible"
                  style={{ fontFamily: "'Roboto', sans-serif", boxShadow: '0 15px 40px rgba(75, 0, 130, 0.3), 0 0 25px rgba(0, 206, 209, 0.4)' }}
                >
                  <div className="w-full h-20 relative print:h-[20mm] overflow-hidden">
                    <svg className="absolute top-0 left-0 w-full h-full" viewBox="0 0 1000 60" preserveAspectRatio="none">
                      <path
                        fill="url(#headerGradient)"
                        d="M0,30C100,36,200,48,300,48C400,48,500,36,600,30C700,24,800,24,900,30C1000,36,1000,36,1000,36V0H0V30Z"
                      />
                      <defs>
                        <linearGradient id="headerGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" style={{ stopColor: '#6B21A8', stopOpacity: 1 }} />
                          <stop offset="100%" style={{ stopColor: '#3B0764', stopOpacity: 1 }} />
                        </linearGradient>
                      </defs>
                    </svg>
                  </div>

                  <div className="text-center -mt-6">
                    <motion.img
                      src={periyarLogo}
                      alt="Periyar University Logo"
                      className="w-32 h-32 mx-auto rounded-full border-8 border-purple-700 print:w-[60mm] print:h-[60mm] print:border-[2mm] print:border-[1mm]"
                      onError={(e) => {
                        console.error('Failed to load university logo:', {
                          url: e.target.src,
                          error: e.nativeEvent,
                          status: e.target.status || 'N/A',
                        });
                        e.target.src = 'https://via.placeholder.com/150?text=Periyar+Logo';
                      }}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.5, ease: 'easeOut' }}
                    />
                    <h2 className="mt-2 text-4xl font-extrabold text-purple-800 font-poppins tracking-wide print:text-[24pt]" style={{ textShadow: '2px 2px 6px rgba(0,0,0,0.3)' }}>
                      Periyar University
                    </h2>
                    <p className="mt-1 text-base font-semibold text-gray-900 print:text-[10pt] font-roboto leading-relaxed">
                      NAAC A++ Grade (CGPA 3.61) | NIRF Rank 26 | State Public University Rank 1
                    </p>
                    <p className="mt-1 text-sm text-gray-700 print:text-[8pt] font-roboto leading-relaxed">
                      Salem-636011, Tamil Nadu, India
                    </p>
                    <p className="mt-1 text-base font-bold text-indigo-700 font-poppins print:text-[10pt] leading-relaxed">
                      Alumni Association Periyar University
                    </p>
                  </div>

                  <motion.div
                    className="w-4/5 h-1 bg-gradient-to-r from-indigo-700 to-purple-700 rounded-full print:h-[1mm]"
                    initial={{ width: 0 }}
                    animate={{ width: '80%' }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                  ></motion.div>

                  <div className="w-full px-6 py-3 bg-white rounded-lg shadow-md print:shadow-none print:rounded-none border-2 border-purple-500">
                    <div className="flex flex-col md:flex-row gap-5 justify-center items-start">
                      <div className="flex-1 text-center space-y-2.5">
                        <h3 className="text-3xl font-extrabold text-indigo-900 font-poppins leading-tight print:text-[20pt]" style={{ textShadow: '1px 1px 3px rgba(0,0,0,0.2)' }}>
                          {selectedJob.job_title || 'N/A'}
                        </h3>
                        <p className="text-xl font-semibold text-gray-900 print:text-[14pt] font-roboto leading-tight">
                          {selectedJob.company_name || 'N/A'}
                        </p>
                        {selectedJob.job_type && (
                          <div className="flex justify-center">
                            <motion.span
                              className={`inline-block px-4 py-1 text-sm font-semibold text-white uppercase rounded-full shadow-lg print:text-[8pt] mx-auto job-type-badge ${
                                selectedJob.job_type === 'Internship'
                                  ? 'bg-gradient-to-r from-teal-600 to-cyan-600'
                                  : 'bg-gradient-to-r from-indigo-700 to-blue-700'
                              }`}
                              whileHover={{ scale: 1.1 }}
                              transition={{ duration: 0.2 }}
                            >
                              {selectedJob.job_type}
                            </motion.span>
                          </div>
                        )}
                        {selectedJob.application_image && (
                          <motion.img
                            src={selectedJob.application_image}
                            alt={`${selectedJob.company_name} Logo`}
                            className="w-16 h-16 mx-auto rounded-full border-2 border-indigo-400 shadow-lg print:w-[18mm] print:h-[18mm] print:border-[1mm]"
                            onError={(e) => (e.target.src = 'https://via.placeholder.com/80?text=Company+Logo')}
                            whileHover={{ scale: 1.1 }}
                            transition={{ duration: 0.2 }}
                          />
                        )}
                        <div className="mt-3 space-y-1.5 text-gray-900 text-sm font-medium print:text-[9pt] font-roboto flex flex-col items-center leading-relaxed">
                          {[
                            { icon: BriefcaseIcon, label: 'Job Type', value: selectedJob.job_type || 'N/A' },
                            { icon: MapPin, label: 'Location', value: selectedJob.location || 'N/A' },
                            {
                              icon: Clock,
                              label: 'Start Date',
                              value: selectedJob.application_start_date
                                ? new Date(selectedJob.application_start_date).toLocaleDateString()
                                : 'N/A',
                            },
                            {
                              icon: Clock,
                              label: 'Deadline',
                              value: selectedJob.application_deadline
                                ? new Date(selectedJob.application_deadline).toLocaleDateString()
                                : 'N/A',
                            },
                            {
                              icon: DollarSign,
                              label: selectedJob.job_type === 'Internship' ? 'Internship Type' : 'Salary',
                              value: formatSalaryText(selectedJob),
                            },
                          ].map((item, index) => (
                            <motion.div
                              key={index}
                              className="flex items-center w-full max-w-[280px]"
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ duration: 0.5, delay: index * 0.1 }}
                            >
                              <item.icon className="w-5 h-5 text-indigo-700 print:w-[10pt] print:h-[10pt] flex-shrink-0" />
                              <span className="flex-grow text-left pl-3">
                                <span className="font-semibold text-indigo-900 inline-block w-[110px]">{item.label}:</span>
                                <span className="inline-block max-w-[150px] break-words">{item.value}</span>
                              </span>
                            </motion.div>
                          ))}
                        </div>
                      </div>
                      {selectedJob.job_image && (
                        <motion.div
                          className="flex-1 flex justify-center items-start"
                          initial={{ opacity: 0, rotate: -5 }}
                          animate={{ opacity: 1, rotate: 2 }}
                          transition={{ duration: 0.5 }}
                        >
                          <div className="relative bg-white p-2 rounded-xl shadow-lg transform rotate-3 print:rotate-0 print:shadow-none print:p-0 print:border-[1mm] border-3 border-purple-400" style={{ boxShadow: '0 15px 25px rgba(142, 10, 182, 0.3), 0 0 10px rgba(76, 0, 130, 0.5)' }}>
                            <img
                              src={selectedJob.job_image}
                              alt={`${selectedJob.company_name} Job Image`}
                              className="w-full max-w-[220px] h-[280px] object-cover rounded-lg print:w-[65mm] print:h-[80mm]"
                              onError={(e) => (e.target.src = 'https://via.placeholder.com/240x320?text=Job+Image')}
                            />
                          </div>
                        </motion.div>
                      )}
                    </div>
                  </div>

                  <motion.div
                    className="flex flex-col items-center mt-3 print:mt-1.5 qr-container"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                  >
                    <motion.div
                      animate={{ scale: [1, 1.03, 1] }}
                      transition={{ duration: 2, repeat: Infinity }}
                      style={{ boxShadow: '0 10px 20px rgba(0, 206, 209, 0.6)' }}
                    >
                      <QRCodeCanvas
                        value={selectedJob.application_url}
                        size={140}
                        bgColor="#ffffff"
                        fgColor="#000000"
                        level="H"
                        includeMargin={true}
                        className="border-4 border-indigo-700 rounded-xl shadow-lg print:border-[2mm] print:shadow-none print:size-[60mm]"
                        onError={(e) => console.error('QRCode render error:', e)}
                      />
                    </motion.div>
                    <p className="mt-2 text-base font-semibold text-gray-900 text-center print:text-[9pt] font-roboto leading-relaxed">
                      Scan to Apply for{' '}
                      <span className="font-bold text-indigo-700">{selectedJob.job_title || 'this job'}</span>
                    </p>
                    <p className="mt-1 text-xs font-medium text-white bg-gradient-to-r from-teal-600 to-cyan-600 px-4 py-2 rounded-lg break-all font-mono print:text-[8pt] print:bg-transparent print:px-0 max-w-[340px] text-center">
                      <a
                        href={selectedJob.application_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:underline font-semibold text-white print:text-indigo-900"
                      >
                        {selectedJob.application_url}
                      </a>
                    </p>
                  </motion.div>

                  <div className="w-full mt-3 h-16 relative print:h-[15mm] overflow-hidden">
                    <svg className="absolute bottom-0 left-0 w-full h-full" viewBox="0 0 1000 60" preserveAspectRatio="none">
                      <path
                        fill="url(#footerGradient)"
                        d="M0,30C100,24,200,12,300,12C400,12,500,24,600,30C700,36,800,36,900,30C1000,24,1000,24,1000,24V60H0V30Z"
                      />
                      <defs>
                        <linearGradient id="footerGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" style={{ stopColor: '#6B21A8', stopOpacity: 1 }} />
                          <stop offset="100%" style={{ stopColor: '#3B0764', stopOpacity: 1 }} />
                        </linearGradient>
                      </defs>
                    </svg>
                    <p className="absolute bottom-2 left-0 right-0 text-center text-sm font-medium text-white print:text-[8pt] print:text-indigo-900 print:bg-transparent font-roboto">
                      Generated by Department of {departmentName}
                    </p>
                  </div>
                </motion.div>

                <div className="mt-6 flex flex-row flex-wrap justify-center gap-4 print:hidden">
                  {[
                    {
                      onClick: () => handleVerifyJob(selectedJob.job_id),
                      disabled: verifying[selectedJob.job_id] || selectedJob.verified || !departmentId,
                      bg: 'bg-teal-600 hover:bg-teal-700',
                      text: verifying[selectedJob.job_id]
                        ? 'Verifying...'
                        : selectedJob.verified
                        ? 'Verified'
                        : 'Verify Job',
                      icon: verifying[selectedJob.job_id] ? (
                        <Loader2 className="w-6 h-6 mr-2 animate-spin" />
                      ) : (
                        <CheckCircle className="w-6 h-6 mr-2" />
                      ),
                    },
                    {
                      onClick: () => {
                        navigator.clipboard.writeText(selectedJob.application_url);
                        toast.success('URL copied to clipboard!');
                      },
                      bg: 'bg-indigo-600 hover:bg-indigo-700',
                      text: 'Copy URL',
                      icon: (
                        <svg
                          className="w-6 h-6 mr-2"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                          ></path>
                        </svg>
                      ),
                    },
                    {
                      onClick: downloadPDF,
                      bg: 'bg-amber-600 hover:bg-amber-700',
                      text: 'Download PDF',
                      icon: <Download className="w-6 h-6 mr-2" />,
                    },
                    {
                      onClick: printPoster,
                      bg: 'bg-blue-600 hover:bg-blue-700',
                      text: 'Print',
                      icon: <Printer className="w-6 h-6 mr-2" />,
                    },
                  ].map((btn, index) => (
                    <button
                      key={index}
                      onClick={btn.onClick}
                      disabled={btn.disabled}
                      className={`flex items-center px-5 py-3 rounded-lg text-white text-base font-semibold transition-all duration-300 shadow-lg font-roboto ${
                        btn.disabled ? 'bg-gray-300 cursor-not-allowed' : btn.bg
                      } print:hidden`}
                      data-print-hidden="true"
                    >
                      {btn.icon}
                      {btn.text}
                    </button>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700;800&family=Poppins:wght@600;700&family=Roboto:wght@400;500;700&display=swap');

          @media print {
            body, html {
              margin: 0;
              padding: 0;
              width: 210mm;
              height: 297mm;
              overflow: hidden;
            }
            body * {
              visibility: hidden;
            }
            .print\\:w-[210mm], .print\\:w-[210mm] *, .print\\:visible, .print\\:visible * {
              visibility: visible !important;
            }
            .print\\:w-[210mm] {
              position: absolute;
              left: 0;
              top: 0;
              width: 210mm;
              height: 297mm;
              box-sizing: border-box;
              background: white;
              overflow: hidden;
              margin: 0;
              padding: 10mm;
              display: flex;
              justify-content: center;
              align-items: flex-start;
            }
            .print\\:hidden, [data-print-hidden="true"] {
              display: none !important;
            }
            .print\\:border-none {
              border: none;
            }
            .print\\:shadow-none {
              box-shadow: none;
            }
            .print\\:bg-white {
              background: white;
            }
            @page {
              size: A4;
              margin: 0;
            }
            .font-roboto {
              font-family: 'Roboto', sans-serif;
            }
            .font-poppins {
              font-family: 'Poppins', sans-serif;
            }
            .font-inter {
              font-family: 'Inter', sans-serif;
            }
            /* Custom Scrollbar */
            .scrollbar-thin::-webkit-scrollbar {
              width: 6px;
            }
            .scrollbar-thin::-webkit-scrollbar-track {
              background: rgba(139, 92, 246, 0.1);
              border-radius: 3px;
            }
            .scrollbar-thin::-webkit-scrollbar-thumb {
              background: rgba(139, 92, 246, 0.5);
              border-radius: 3px;
            }
            .scrollbar-thin::-webkit-scrollbar-thumb:hover {
              background: rgba(139, 92, 246, 0.7);
            }
            svg {
              overflow: hidden;
            }
          }
        `}
      </style>
    </div>
  );
};

export default PendingVerifications;