import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, Loader2, Search, Briefcase, Clock as ClockIcon, Globe, BriefcaseIcon, Calendar, Star, Users, Laptop, Mail, Phone, BookOpen, Home, Code, Building, Navigation, X, Download, Printer, MapPin, Clock, DollarSign, Filter, ChevronDown, XCircle, User, ChevronUp } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import periyarLogo from '../assets/Logo.png';
import PastPostedJobs from './PastPostedJobs';
const CompletedVerifications = () => {
  const { state } = useLocation();
  const navigate = useNavigate();
  const departmentId = state?.department_id;
  const departmentName = state?.department_name;
  const sidebarRef = useRef(null);
  const posterRef = useRef(null);
  const [pastJobsOpen, setPastJobsOpen] = useState(false);
  // State management
  const [jobs, setJobs] = useState([]);
  const [degreesWithCounts, setDegreesWithCounts] = useState([]); // New state for dynamic degrees
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedAlumni, setSelectedAlumni] = useState(null);
  const [expandedDegrees, setExpandedDegrees] = useState({});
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
  // Fetch department-specific degrees
  useEffect(() => {
    const fetchDegrees = async () => {
      try {
        const response = await axios.post('http://localhost:8000/api/get-degrees/', { department_id: departmentId }, {
          withCredentials: true,
          headers: { 'Content-Type': 'application/json' },
        });
        const degrees = response.data.degrees || [];
        console.log('Fetched degrees:', degrees);
        setDegreesWithCounts(degrees);
        // Initialize expanded degrees
        setExpandedDegrees(degrees.reduce((acc, degree) => ({
          ...acc,
          [degree.degree_name]: true,
        }), {}));
      } catch (err) {
        console.error('Error fetching degrees:', err);
        toast.error('Failed to fetch department degrees. Please try again.');
      }
    };
    if (departmentId) {
      fetchDegrees();
    }
  }, [departmentId]);
  // Fetch verified job posts
  useEffect(() => {
    const fetchJobs = async () => {
      try {
        setLoading(true);
        const response = await axios.post('http://localhost:8000/api/get-verified-jobs/', {}, {
          withCredentials: true,
          headers: { 'Content-Type': 'application/json' },
        });
        const validatedJobs = (response.data.jobs || []).map(job => {
          console.log('Job data:', job); // Debug job data
          return {
            ...job,
            verified: true,
            salary_min: job.salary_min ?? 0,
            salary_max: job.salary_max ?? 0,
            application_url: job.application_url || 'https://example.com/apply',
            application_start_date: job.application_start_date || new Date().toISOString(),
            application_image: job.application_image || 'https://via.placeholder.com/100?text=Company+Logo',
            alumni_name: job.alumni_name || 'Unknown Poster',
            alumni_profile_picture: job.alumni_profile_picture || null,
            job_image: job.job_image || null,
            is_paid_internship: job.is_paid_internship ?? 0,
            experience_level: job.experience_level || 'N/A',
            work_type: job.work_type || 'N/A',
            alumni_email: job.alumni_email || 'N/A',
            alumni_phone: job.alumni_phone || 'N/A',
            alumni_location: job.alumni_location || 'N/A',
            alumni_dob: job.alumni_dob || null,
            alumni_about: job.alumni_about || 'No description available',
            alumni_education_details: job.education_details ? JSON.parse(job.education_details) : [],
            alumni_experience_details: job.experience_details ? JSON.parse(job.experience_details) : [],
            alumni_linkedin_url: job.linkedin_url || null,
            alumni_github_url: job.github_url || null,
            alumni_portfolio_url: job.portfolio_url || null,
            degree: job.degree_name || 'Other',
          };
        });
        setJobs(validatedJobs);
        setLoading(false);
        console.log('Fetched verified jobs:', validatedJobs);
      } catch (err) {
        const message = err.response?.status === 401 ? 'Please log in to view verified jobs' : 'Failed to fetch verified job posts. Please try again.';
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
  // Close sidebar
  const closeSidebar = () => {
    setSidebarOpen(false);
    setSelectedJob(null);
  };
  // Open alumni modal
  const openAlumniModal = (alumni) => {
    console.log('Opening alumni modal for:', alumni); // Debug alumni data
    setSelectedAlumni(alumni);
    setModalOpen(true);
  };
  // Close alumni modal
  const closeAlumniModal = () => {
    setModalOpen(false);
    setSelectedAlumni(null);
  };
  // Format salary text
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
  // Generate default avatar
  const getDefaultAvatar = (name, size = 'large') => {
    const initials = name
      ? name
          .split(' ')
          .map(word => word.charAt(0))
          .slice(0, 2)
          .join('')
          .toUpperCase()
      : 'NA';
    console.log('Generating default avatar for:', name, 'Initials:', initials); // Debug avatar
    return (
      <motion.div
        className={`${
          size === 'large' ? 'w-40 h-40 text-2xl' : 'w-10 h-10 text-sm'
        } rounded-full bg-gradient-to-br from-violet-600 to-violet-800 flex items-center justify-center text-white font-poppins font-bold shadow-lg border-2 border-white/30`}
        whileHover={{ scale: 1.05, boxShadow: '0 8px 24px rgba(79, 70, 229, 0.5)' }}
        transition={{ duration: 0.2 }}
      >
        {initials}
      </motion.div>
    );
  };
  // Download PDF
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
      const canvas = await html2canvas(posterRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#FFFFFF',
        width: 714,
        height: 1010,
        windowWidth: 794,
        windowHeight: 1123,
      });
      const imgData = canvas.toDataURL('image/jpeg', 1.0);
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = 210;
      const pageHeight = 297;
      const imgWidth = 190;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      const maxImgHeight = pageHeight - 20;
      const scaleFactor = imgHeight > maxImgHeight ? maxImgHeight / imgHeight : 1;
      const scaledImgWidth = imgWidth * scaleFactor;
      const scaledImgHeight = imgHeight * scaleFactor;
      const xOffset = (pageWidth - scaledImgWidth) / 2;
      const yOffset = (pageHeight - scaledImgHeight) / 2;
      pdf.addImage(imgData, 'JPEG', xOffset, yOffset, scaledImgWidth, scaledImgHeight);
      const safeFileName = (selectedJob.job_title || 'Job_Poster').replace(/[^a-zA-Z0-9]/g, '_');
      pdf.save(`Job_Poster_${safeFileName}.pdf`);
      toast.success('PDF downloaded successfully!');
    } catch (err) {
      console.error('PDF generation error:', err);
      toast.error('Failed to generate PDF. Please try again.');
    }
  };
  // Print sidebar
  const printPoster = () => {
    window.print();
  };
  // Filter jobs
  const filteredJobs = useMemo(() => {
    const currentDate = new Date('2025-09-03');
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
      const matchesDeadline = new Date(job.application_deadline) >= currentDate;
      return (
        matchesSearch &&
        matchesJobType &&
        matchesLocation &&
        matchesSalary &&
        matchesPostedWithin &&
        matchesExperienceLevel &&
        matchesWorkType &&
        matchesDeadline
      );
    });
  }, [jobs, searchTerm, filters]);
  // Group jobs by degree
  const groupedJobs = useMemo(() => {
    const grouped = {};
    // Initialize all department degrees with zero jobs
    degreesWithCounts.forEach((degree) => {
      grouped[degree.degree_name] = [];
    });
    // Populate jobs into their respective degrees
    filteredJobs.forEach((job) => {
      const degree = job.degree || 'Other';
      if (!grouped[degree]) {
        grouped[degree] = [];
      }
      grouped[degree].push(job);
    });
    return grouped;
  }, [filteredJobs, degreesWithCounts]);
  // Get job counts for each degree
  const getJobCount = (degreeName) => {
    return groupedJobs[degreeName]?.length || 0;
  };
  // Toggle degree section
  const toggleDegree = (degree) => {
    setExpandedDegrees((prev) => ({
      ...prev,
      [degree]: !prev[degree],
    }));
  };
  // Open sidebar
  const openSidebar = (job) => {
    setSelectedJob(job);
    setSidebarOpen(true);
  };
  // Check if job is new (within 7 days)
  const isNewJob = (startDate) => {
    const jobDate = new Date(startDate);
    const currentDate = new Date('2025-09-03');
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
  // Degree-specific colors
  const degreeColors = {
    MCA: {
      bg: 'bg-blue-100',
      border: 'border-blue-500',
      text: 'text-blue-900',
      badge: 'bg-blue-600',
    },
    'MSc CS': {
      bg: 'bg-green-100',
      border: 'border-green-500',
      text: 'text-green-900',
      badge: 'bg-green-600',
    },
    'MSc DS': {
      bg: 'bg-orange-100',
      border: 'border-orange-500',
      text: 'text-orange-900',
      badge: 'bg-orange-600',
    },
    Other: {
      bg: 'bg-purple-100',
      border: 'border-purple-500',
      text: 'text-purple-900',
      badge: 'bg-purple-600',
    },
  };
  return (
    <div className="min-h-screen bg-gray-50 p-8 font-sans">
      <ToastContainer position="top-right" autoClose={3000} />
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="max-w-7xl mx-auto"
      >
        <div className="flex flex-col gap-8 mb-12">
          <div className="flex justify-between items-center">
            <h1 className="text-5xl font-poppins font-extrabold text-indigo-900 flex items-center tracking-tight">
              <BriefcaseIcon className="w-12 h-12 mr-4 text-indigo-600" />
              Verified Job Opportunities
            </h1>
            <motion.button
              onClick={() => setPastJobsOpen(true)}
              className="flex items-center px-6 py-3 rounded-full bg-purple-600 text-white text-lg font-poppins font-bold shadow-lg hover:bg-purple-700 transition-all duration-300"
              whileHover={{ scale: 1.05, translateY: -2 }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 300 }}
            >
              <ClockIcon className="w-6 h-6 mr-3" />
              Past Posted Jobs
            </motion.button>
          </div>
          {/* Enhanced Filter Section */}
          <div className="relative">
            <motion.button
              onClick={() => setFilterOpen(!filterOpen)}
              className="flex items-center px-6 py-3 rounded-full bg-blue-500 text-white text-lg font-poppins font-bold shadow-lg hover:bg-blue-600 transition-all duration-300"
              whileHover={{ scale: 1.05, translateY: -2 }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 300 }}
            >
              <Filter className="w-6 h-6 mr-3" />
              Filters
              <ChevronDown className={`w-6 h-6 ml-3 transform ${filterOpen ? 'rotate-180' : ''} transition-transform duration-300`} />
            </motion.button>
            <AnimatePresence>
              {filterOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -50, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -50, scale: 0.95 }}
                  transition={{ duration: 0.4, ease: 'easeOut' }}
                  className="absolute top-16 left-0 right-0 bg-white rounded-3xl shadow-2xl p-8 z-50 max-w-7xl mx-auto overflow-hidden border border-blue-500"
                  style={{
                    backgroundImage: `
                      url("data:image/svg+xml,%3Csvg width='80' height='80' viewBox='0 0 80 80' xmlns='http://www.w3.org/2000/svg'%3E%3Ccircle cx='40' cy='40' r='12' fill='rgba(147,197,253,0.1)'/%3E%3Ccircle cx='20' cy='20' r='8' fill='rgba(209,213,219,0.15)'/%3E%3Ccircle cx='60' cy='60' r='10' fill='rgba(147,197,253,0.12)'/%3E%3Ccircle cx='30' cy='60' r='6' fill='rgba(209,213,219,0.1)'/%3E%3C/svg%3E")
                    `,
                    backgroundPosition: 'center',
                    backgroundRepeat: 'repeat',
                    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.1), inset 0 0 10px rgba(255, 255, 255, 0.2)',
                  }}
                >
                  <style>
                    {`
                      @keyframes floatCircle {
                        0% { transform: translate(0, 0); opacity: 0.3; }
                        50% { transform: translate(6px, -6px); opacity: 0.6; }
                        100% { transform: translate(0, 0); opacity: 0.3; }
                      }
                      .filter-header {
                        background: linear-gradient(to right, #0045cfff, #042153ff);
                        backdrop-filter: blur(8px);
                        box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
                        border-radius: 1rem;
                        margin-bottom: 24px;
                        color:white;
                      }
                      .filter-card {
                        position: relative;
                        overflow: hidden;
                        border-radius: 1.5rem;
                        background: rgba(255, 255, 255, 0.8);
                        backdrop-filter: blur(6px);
                        border: 1px solid rgba(147, 197, 253, 0.3);
                      }
                      .filter-card::before {
                        content: '';
                        position: absolute;
                        inset: -1px;
                        background: linear-gradient(45deg, #bfdbfe, #93c5fd);
                        z-index: -1;
                      }
                      .filter-card::after {
                        content: '';
                        position: absolute;
                        inset: 1px;
                        background: rgba(255, 255, 255, 0.8);
                        border-radius: 1.375rem;
                        z-index: -1;
                      }
                      .circle-pattern::before {
                        content: '';
                        position: absolute;
                        top: 0;
                        left: 0;
                        right: 0;
                        bottom: 0;
                        background: radial-gradient(circle at 50% 50%, rgba(147,197,253,0.15), transparent 70%);
                        animation: floatCircle 5s ease-in-out infinite;
                        pointer-events: none;
                      }
                      .divider {
                        height: 1px;
                        background: linear-gradient(to right, transparent, rgba(147,197,253,0.3), transparent);
                        margin: 16px 0;
                      }
                      .ripple {
                        position: relative;
                        overflow: hidden;
                      }
                      .ripple::after {
                        content: '';
                        position: absolute;
                        top: 50%;
                        left: 50%;
                        width: 0;
                        height: 0;
                        background: rgba(147,197,253,0.2);
                        border-radius: 50%;
                        transform: translate(-50%, -50%);
                        animation: rippleEffect 0.6s ease-out;
                      }
                      @keyframes rippleEffect {
                        0% { width: 0; height: 0; opacity: 0.5; }
                        100% { width: 200px; height: 200px; opacity: 0; }
                      }
                    `}
                  </style>
                  <div className="relative circle-pattern">
                    <div className="filter-header text-gray-900 rounded-t-2xl p-6 z-10">
                      <div className="flex justify-between items-center max-w-7xl mx-auto">
                        <h2 className="text-xl font-poppins text-white font-bold tracking-tight">Refine Your Job Search</h2>
                        <motion.button
                          onClick={clearFilters}
                          className="flex items-center px-4 py-2 rounded-lg bg-blue-500 text-white font-semibold hover:bg-blue-600 transition-all duration-300 ripple"
                          whileHover={{ scale: 1.05, translateY: -2 }}
                          whileTap={{ scale: 0.95 }}
                          transition={{ type: 'spring', stiffness: 300 }}
                        >
                          <XCircle className="w-5 h-5 mr-2" />
                          Clear All
                        </motion.button>
                      </div>
                    </div>
                    <div className="divider" />
                    {activeFilters.length > 0 && (
                      <motion.div
                        className="flex flex-wrap gap-3 mb-8 max-w-7xl mx-auto"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, staggerChildren: 0.1 }}
                      >
                        {activeFilters.map(({ category, value }, index) => (
                          <motion.div
                            key={`${category}-${value}-${index}`}
                            className="flex items-center px-4 py-2 bg-white text-gray-900 rounded-full text-sm font-poppins font-semibold border border-blue-200 hover:bg-blue-50 transition-all duration-200"
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.8 }}
                            whileHover={{ scale: 1.05, translateY: -2, boxShadow: '0 4px 12px rgba(59, 130, 246, 0.2)' }}
                            transition={{ type: 'spring', stiffness: 300 }}
                          >
                            <Filter className="w-4 h-4 mr-2 text-blue-500" />
                            {category === 'postedWithin'
                              ? postedWithinOptions.find((opt) => opt.value === value)?.label || value
                              : value}
                            <button
                              onClick={() => {
                                console.log(`Removing filter: ${category} = ${value}`);
                                removeFilter(category, value);
                              }}
                              className="ml-2 text-blue-500 hover:text-blue-700 transition-colors ripple"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </motion.div>
                        ))}
                      </motion.div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto">
                      <motion.div
                        className="filter-card rounded-2xl p-6 shadow-md transition-all duration-300"
                        whileHover={{ scale: 1.03, translateY: -4, boxShadow: '0 15px 40px rgba(59, 130, 246, 0.2)' }}
                        whileTap={{ scale: 0.98 }}
                        transition={{ type: 'spring', stiffness: 300 }}
                      >
                        <label className="block text-xl font-poppins font-bold text-gray-900 mb-4 flex items-center">
                          <Search className="w-5 h-5 mr-2 text-blue-500" />
                          Search Jobs
                        </label>
                        <div className="relative">
                          <Search className="w-6 h-6 absolute left-4 top-1/2 transform -translate-y-1/2 text-blue-500" />
                          <input
                            type="text"
                            placeholder="Search jobs, companies, or alumni..."
                            value={searchTerm}
                            onChange={(e) => {
                              console.log('Search term updated:', e.target.value);
                              setSearchTerm(e.target.value);
                            }}
                            className="w-full pl-12 pr-4 py-3 rounded-xl bg-white/80 shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-400 transition-all duration-300 text-gray-800 text-base placeholder-gray-400 border border-blue-200 hover:border-blue-300"
                          />
                        </div>
                      </motion.div>
                      {[
                        {
                          label: 'Job Type',
                          options: jobTypeOptions,
                          filterKey: 'jobType',
                          multiSelect: true,
                          icon: <Briefcase className="w-5 h-5 mr-2 text-blue-500" />,
                          optionIcons: {
                            'Software Engineer': <Code className="w-5 h-5 mr-2 text-blue-500" />,
                            'Corporate': <Building className="w-5 h-5 mr-2 text-blue-500" />,
                          },
                        },
                        {
                          label: 'Location',
                          options: locationOptions,
                          filterKey: 'location',
                          multiSelect: true,
                          scrollable: true,
                          icon: <MapPin className="w-5 h-5 mr-2 text-blue-500" />,
                          optionIcons: {
                            'New York': <Map className="w-5 h-5 mr-2 text-blue-500" />,
                            'San Francisco': <Navigation className="w-5 h-5 mr-2 text-blue-500" />,
                          },
                        },
                        {
                          label: 'Salary/Internship',
                          options: salaryRangeOptions,
                          filterKey: 'salaryRange',
                          multiSelect: true,
                          icon: <DollarSign className="w-5 h-5 mr-2 text-blue-500" />,
                          optionIcons: {
                            '0-50000': <DollarSign className="w-5 h-5 mr-2 text-blue-500" />,
                            '50000-100000': <DollarSign className="w-5 h-5 mr-2 text-blue-500" />,
                          },
                        },
                        {
                          label: 'Posted Within',
                          options: postedWithinOptions.map(opt => opt.value),
                          labels: postedWithinOptions,
                          filterKey: 'postedWithin',
                          multiSelect: false,
                          icon: <Calendar className="w-5 h-5 mr-2 text-blue-500" />,
                          optionIcons: {
                            '24h': <Clock className="w-5 h-5 mr-2 text-blue-500" />,
                            '7d': <Calendar className="w-5 h-5 mr-2 text-blue-500" />,
                          },
                        },
                        {
                          label: 'Experience Level',
                          options: experienceLevelOptions,
                          filterKey: 'experienceLevel',
                          multiSelect: true,
                          icon: <Star className="w-5 h-5 mr-2 text-blue-500" />,
                          optionIcons: {
                            'Entry Level': <Users className="w-5 h-5 mr-2 text-blue-500" />,
                            'Mid Level': <Star className="w-5 h-5 mr-2 text-blue-500" />,
                          },
                        },
                        {
                          label: 'Work Type',
                          options: workTypeOptions,
                          filterKey: 'workType',
                          multiSelect: true,
                          icon: <Globe className="w-5 h-5 mr-2 text-blue-500" />,
                          optionIcons: {
                            'Remote': <Laptop className="w-5 h-5 mr-2 text-blue-500" />,
                            'On-site': <Home className="w-5 h-5 mr-2 text-blue-500" />,
                          },
                        },
                      ].map((section, index) => (
                        <motion.div
                          key={section.label}
                          className={`filter-card rounded-2xl p-6 shadow-md transition-all duration-300 ${section.scrollable ? 'max-h-64 overflow-y-auto scrollbar-thin scrollbar-thumb-blue-400 scrollbar-track-white' : ''}`}
                          whileHover={{ scale: 1.03, translateY: -4, boxShadow: '0 15px 40px rgba(59, 130, 246, 0.2)' }}
                          whileTap={{ scale: 0.98 }}
                          transition={{ type: 'spring', stiffness: 300 }}
                        >
                          <label className="block text-xl font-poppins font-bold text-gray-900 mb-4 flex items-center">
                            {section.icon}
                            {section.label}
                          </label>
                          <div className="divider" />
                          <div className="space-y-3">
                            {section.options.map((option, idx) => (
                              <motion.div
                                key={option}
                                className="flex items-center justify-between bg-white/80 rounded-lg p-3 hover:bg-blue-50 transition-all duration-200 cursor-pointer ripple"
                                whileHover={{ scale: 1.02, translateY: -2, boxShadow: '0 6px 15px rgba(59, 130, 246, 0.15)' }}
                                whileTap={{ scale: 0.98, rotate: 1 }}
                                transition={{ type: 'spring', stiffness: 300 }}
                                onClick={() => {
                                  console.log(`Toggling filter: ${section.filterKey} = ${option}`);
                                  toggleFilter(section.filterKey, option);
                                }}
                              >
                                <span className="text-base font-medium text-gray-800 flex items-center">
                                  {section.optionIcons[option] || section.icon}
                                  {section.labels
                                    ? section.labels.find((opt) => opt.value === option)?.label || option
                                    : section.filterKey === 'salaryRange' && option.includes('-')
                                      ? `$${parseInt(option.split('-')[0]).toLocaleString()} - ${option.split('-')[1] ? `$${parseInt(option.split('-')[1]).toLocaleString()}` : '+'}`
                                      : option}
                                </span>
                                <div className="relative inline-flex items-center cursor-pointer pointer-events-auto">
                                  <input
                                    type={section.multiSelect ? 'checkbox' : 'radio'}
                                    checked={section.multiSelect ? filters[section.filterKey].includes(option) : filters[section.filterKey] === option}
                                    onChange={(e) => {
                                      e.stopPropagation();
                                      console.log(`Input toggled: ${section.filterKey} = ${option}, checked: ${e.target.checked}`);
                                      toggleFilter(section.filterKey, option);
                                    }}
                                    className="sr-only peer"
                                  />
                                  <motion.div
                                    className="w-12 h-6 bg-gray-200 rounded-full peer peer-checked:bg-blue-500 after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-6 shadow-sm hover:shadow-md"
                                    whileTap={{ scale: 0.9, rotate: 5 }}
                                    transition={{ type: 'spring', stiffness: 400 }}
                                  />
                                </div>
                              </motion.div>
                            ))}
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        {!departmentId && (
          <div className="text-center text-red-600 bg-red-50 p-4 rounded-xl mb-6">
            Error: Department ID not found. Please log in again.
          </div>
        )}
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
          </div>
        ) : error ? (
          <div className="text-center text-red-600 bg-red-50 p-4 rounded-xl">{error}</div>
        ) : Object.keys(groupedJobs).length === 0 ? (
          <div className="text-center text-gray-500 bg-white p-6 rounded-xl shadow-md">No verified job opportunities available.</div>
        ) : (
          <div className="space-y-12">
            {Object.entries(groupedJobs).map(([degree, jobs], index) => {
              const degreeObj = degreesWithCounts.find(d => d.degree_name === degree);
              return (
                <motion.div
                  key={degree}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.2 }}
                  className={`relative ${degreeColors[degree]?.bg || 'bg-purple-100'} backdrop-blur-md rounded-2xl shadow-2xl p-6 border-4 ${degreeColors[degree]?.border || 'border-purple-500/50'}`}
                  style={{
                    backgroundImage: 'radial-gradient(circle, rgba(59, 130, 246, 0.15) 1px, transparent 1px)',
                    backgroundSize: '12px 12px',
                  }}
                >
                  <div className="absolute inset-0 bg-blue-200/20 opacity-0 hover:opacity-100 transition-opacity duration-300 rounded-2xl"></div>
                  <div
                    className="flex justify-between items-center cursor-pointer mb-4 relative z-10"
                    onClick={() => toggleDegree(degree)}
                  >
                    <div className="flex items-center">
                      <motion.div
                        className={`w-2 h-2 ${degreeColors[degree]?.badge || 'bg-purple-600'} rounded-full mr-3`}
                        animate={{ scale: [1, 1.2, 1] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      ></motion.div>
                      <h2 className={`text-2xl font-poppins font-extrabold ${degreeColors[degree]?.text || 'text-purple-900'}`}>
                        {degree} ({degreeObj?.duration_years || 'N/A'} years)
                      </h2>
                      <span className={`ml-3 ${degreeColors[degree]?.badge || 'bg-purple-600'} text-white text-sm font-semibold px-2 py-1 rounded-full`}>
                        {getJobCount(degree)} {getJobCount(degree) === 1 ? 'Job' : 'Jobs'}
                      </span>
                    </div>
                    <motion.div
                      animate={{ rotate: expandedDegrees[degree] ? 0 : 180 }}
                      transition={{ duration: 0.3 }}
                    >
                      <ChevronUp className={`w-6 h-6 ${degreeColors[degree]?.text || 'text-purple-600'}`} />
                    </motion.div>
                  </div>
                  <AnimatePresence>
                    {expandedDegrees[degree] && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.4, ease: 'easeInOut' }}
                        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
                      >
                        {jobs.map((job, index) => (
                          <motion.div
                            key={job.job_id}
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            transition={{ duration: 0.5, ease: 'easeOut', delay: index * 0.1 }}
                            onClick={() => openSidebar(job)}
                            whileHover={{ scale: 1.05, boxShadow: '0 15px 30px rgba(59,130,246,0.3)' }}
                            className={`relative bg-white/80 backdrop-blur-lg rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300 overflow-hidden cursor-pointer border-4 ${degreeColors[degree]?.border || 'border-purple-500/50'} hover:border-indigo-600`}
                            style={{
                              backgroundImage: 'radial-gradient(circle, rgba(59, 130, 246, 0.15) 1px, transparent 1px)',
                              backgroundSize: '12px 12px',
                            }}
                          >
                            <div className="absolute inset-0 bg-blue-300/20 opacity-0 hover:opacity-100 transition-opacity duration-300"></div>
                            {isNewJob(job.application_start_date) && (
                              <motion.div
                                className="absolute top-3 left-3 bg-green-600 text-white text-xs font-bold uppercase px-3 py-1 rounded-full shadow-md"
                                animate={{ scale: [1, 1.05, 1] }}
                                transition={{ duration: 1.5, repeat: Infinity }}
                              >
                                New
                              </motion.div>
                            )}
                            {job.job_type === 'Internship' && (
                              <motion.div
                                className="absolute top-3 right-3 bg-indigo-600 text-white text-xs font-bold uppercase px-3 py-1 mb-7 rounded-full shadow-md"
                                animate={{ scale: [1, 1.05, 1] }}
                                transition={{ duration: 1.5, repeat: Infinity }}
                              >
                                Featured
                              </motion.div>
                            )}
                            <div className="p-8 relative z-10">
                              <motion.img
                                src={job.application_image}
                                alt={`${job.company_name} Logo`}
                                className="absolute top-12 right-6 w-16 h-16 object-contain rounded-full border-4 border-indigo-400/50 shadow-lg"
                                onError={(e) => (e.target.src = 'https://via.placeholder.com/100?text=Company+Logo')}
                                whileHover={{ scale: 1.15 }}
                                transition={{ duration: 0.2 }}
                              />
                              <h2 className="text-3xl font-poppins font-extrabold text-indigo-900 pr-20 leading-tight">{job.job_title || 'Untitled Job'}</h2>
                              <div className="mt-6 space-y-5 text-gray-700 text-lg font-medium leading-relaxed">
                                <div className="flex items-center">
                                  <motion.span whileHover={{ scale: 1.2 }} transition={{ duration: 0.2 }}>
                                    <BriefcaseIcon className="w-8 h-8 mr-3 text-indigo-600" />
                                  </motion.span>
                                  <span className="font-semibold text-indigo-800">Company:</span> {job.company_name || 'N/A'}
                                </div>
                                {job.job_type && (
                                  <motion.span
                                    className="inline-block px-4 py-1 text-sm font-semibold text-white uppercase rounded-full shadow-md bg-indigo-600"
                                    animate={{ scale: [1, 1.05, 1] }}
                                    transition={{ duration: 1.5, repeat: Infinity }}
                                  >
                                    {job.job_type}
                                  </motion.span>
                                )}
                                <div className="flex items-center">
                                  <motion.span whileHover={{ scale: 1.2 }} transition={{ duration: 0.2 }}>
                                    <MapPin className="w-8 h-8 mr-3 text-indigo-600" />
                                  </motion.span>
                                  <span className="font-semibold text-indigo-800">Location:</span> {job.location || 'N/A'}
                                </div>
                                <div className="flex items-center">
                                  <motion.span whileHover={{ scale: 1.2 }} transition={{ duration: 0.2 }}>
                                    <Clock className="w-8 h-8 mr-3 text-indigo-600" />
                                  </motion.span>
                                  <span className="font-semibold text-indigo-800">Deadline:</span> {job.application_deadline ? new Date(job.application_deadline).toLocaleDateString() : 'N/A'}
                                </div>
                                <div className="flex items-center">
                                  <motion.span whileHover={{ scale: 1.2 }} transition={{ duration: 0.2 }}>
                                    <DollarSign className="w-8 h-8 mr-3 text-indigo-600" />
                                  </motion.span>
                                  <span className="font-semibold text-indigo-800">{job.job_type === 'Internship' ? 'Internship Type' : 'Salary'}:</span>{' '}
                                  <span className="max-w-[180px] truncate">{formatSalaryText(job)}</span>
                                </div>
                                <div className="flex items-center">
                                  {job.alumni_profile_picture ? (
                                    <motion.img
                                      src={job.alumni_profile_picture}
                                      alt={`${job.alumni_name} Profile`}
                                      className="w-10 h-10 mr-3 rounded-full border-2 border-indigo-400 cursor-pointer"
                                      onError={(e) => {
                                        console.log('Profile image failed to load for:', job.alumni_name); // Debug image failure
                                        e.target.style.display = 'none';
                                        e.target.nextSibling.style.display = 'flex';
                                      }}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        openAlumniModal(job);
                                      }}
                                      whileHover={{ scale: 1.15 }}
                                      transition={{ duration: 0.2 }}
                                    />
                                  ) : null}
                                  <motion.div
                                    className="w-10 h-10 mr-3 rounded-full bg-indigo-600 flex items-center justify-center text-white text-sm font-poppins font-bold cursor-pointer border-2 border-indigo-400"
                                    style={{ display: job.alumni_profile_picture ? 'none' : 'flex' }}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openAlumniModal(job);
                                    }}
                                    whileHover={{ scale: 1.15, boxShadow: '0 4px 12px rgba(79, 70, 229, 0.3)' }}
                                    transition={{ duration: 0.2 }}
                                  >
                                    {job.alumni_name
                                      ? job.alumni_name
                                          .split(' ')
                                          .map(word => word.charAt(0))
                                          .slice(0, 2)
                                          .join('')
                                          .toUpperCase()
                                      : 'NA'}
                                  </motion.div>
                                  <span className="font-semibold text-indigo-800">Posted by:</span>{' '}
                                  <span className="max-w-[180px] truncate">{job.alumni_name}</span>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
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
              className="fixed top-0 right-0 h-full w-[50vw] min-w-[400px] max-w-[900px] bg-indigo-50 shadow-2xl z-50 overflow-y-auto print:w-[210mm] print:h-[297mm] print:shadow-none print:bg-white sm:w-full border-l-4 border-indigo-600"
            >
              <motion.div
                ref={sidebarRef}
                className="relative p-6 flex flex-col items-center justify-start min-h-[297mm] print:p-[10mm] print:h-[297mm] print:box-border space-y-4 bg-white/90 rounded-3xl shadow-xl print:m-0 print:bg-white print:rounded-none"
                style={{
                  backgroundImage: 'radial-gradient(circle, rgba(79, 70, 229, 0.15) 2px, transparent 2px)',
                  backgroundSize: '8px 8px',
                }}
              >
                <div className="absolute top-0 left-0 w-full h-2 bg-indigo-600 rounded-t-3xl print:h-[2mm]"></div>
                <div className="absolute bottom-0 right-0 w-full h-2 bg-indigo-600 rounded-b-3xl print:h-[2mm]"></div>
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
                  className="relative z-10 flex flex-col items-center space-y-4 w-full max-w-[190mm] bg-white rounded-2xl shadow-2xl print:shadow-none print:rounded-none print:w-[190mm] print:h-[277mm] border-4 border-indigo-600/50"
                >
                  <div className="w-full h-20 relative print:h-[20mm] overflow-hidden">
                    <svg className="absolute top-0 left-0 w-full h-full" viewBox="0 0 1000 60" preserveAspectRatio="none">
                      <path
                        fill="#4F46E5"
                        d="M0,30C100,36,200,48,300,48C400,48,500,36,600,30C700,24,800,24,900,30C1000,36,1000,36,1000,36V0H0V30Z"
                      />
                    </svg>
                  </div>
                  <div className="text-center -mt-6">
                    <motion.img
                      src={periyarLogo}
                      alt="Periyar University Logo"
                      className="w-32 h-32 mx-auto rounded-full border-8 border-indigo-700 print:w-[60mm] print:h-[60mm] print:border-[2mm]"
                      onError={(e) => (e.target.src = 'https://via.placeholder.com/150?text=Periyar+Logo')}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.5, ease: 'easeOut' }}
                    />
                    <h2 className="mt-2 text-4xl font-poppins font-extrabold text-indigo-900 tracking-wide print:text-[24pt]">
                      Periyar University
                    </h2>
                    <p className="mt-1 text-base font-medium text-gray-800 print:text-[10pt]">
                      NAAC A++ Grade (CGPA 3.61) | NIRF Rank 26 | State Public University Rank 1
                    </p>
                    <p className="mt-1 text-sm text-gray-600 print:text-[8pt]">
                      Salem-636011, Tamil Nadu, India
                    </p>
                    <p className="mt-1 text-base font-semibold text-indigo-700 print:text-[10pt]">
                      Alumni Association Periyar University
                    </p>
                  </div>
                  <motion.div
                    className="w-4/5 h-1 bg-indigo-600 rounded-full print:h-[1mm]"
                    initial={{ width: 0 }}
                    animate={{ width: '80%' }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                  ></motion.div>
                  <div className="w-full px-6 py-4 bg-white rounded-lg shadow-md print:shadow-none print:rounded-none border-2 border-indigo-500/50">
                    <div className="flex flex-col md:flex-row gap-6 justify-center items-start">
                      <div className="flex-1 text-center space-y-3">
                        <h3 className="text-3xl font-poppins font-extrabold text-indigo-900 leading-tight print:text-[20pt]">
                          {selectedJob.job_title || 'N/A'}
                        </h3>
                        <p className="text-xl font-semibold text-gray-800 print:text-[14pt]">
                          {selectedJob.company_name || 'N/A'}
                        </p>
                        {selectedJob.job_type && (
                          <motion.span
                            className="inline-block px-4 py-1 text-sm font-semibold text-white uppercase rounded-full shadow-md bg-indigo-600 print:text-[8pt]"
                            whileHover={{ scale: 1.05 }}
                            transition={{ duration: 0.2 }}
                          >
                            {selectedJob.job_type}
                          </motion.span>
                        )}
                        {selectedJob.application_image && (
                          <motion.img
                            src={selectedJob.application_image}
                            alt={`${selectedJob.company_name} Logo`}
                            className="w-16 h-16 mx-auto rounded-full border-2 border-indigo-400 shadow-md print:w-[18mm] print:h-[18mm] print:border-[1mm]"
                            onError={(e) => (e.target.src = 'https://via.placeholder.com/80?text=Company+Logo')}
                            whileHover={{ scale: 1.1 }}
                            transition={{ duration: 0.2 }}
                          />
                        )}
                        <div className="mt-4 space-y-2 text-gray-800 text-base font-medium print:text-[9pt] flex flex-col items-center">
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
                            {
                              icon: User,
                              label: 'Posted by',
                              value: selectedJob.alumni_name,
                              onClick: (e) => {
                                e.stopPropagation();
                                openAlumniModal(selectedJob);
                              },
                            },
                          ].map((item, index) => (
                            <motion.div
                              key={index}
                              className="flex items-center w-full max-w-[280px]"
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ duration: 0.5, delay: index * 0.1 }}
                            >
                              <item.icon
                                className="w-6 h-6 text-indigo-600 print:w-[10pt] print:h-[10pt] flex-shrink-0"
                                onClick={item.onClick}
                              />
                              <span className="flex-grow text-left pl-3">
                                <span className="font-semibold text-indigo-800 inline-block w-[110px]">{item.label}:</span>
                                <span className="inline-block max-w-[150px] break-words">{item.value}</span>
                              </span>
                            </motion.div>
                          ))}
                        </div>
                      </div>
                      {selectedJob.job_image && (
                        <motion.div
                          className="flex-1 flex justify-center items-start"
                          initial={{ opacity: 0, rotate: -3 }}
                          animate={{ opacity: 1, rotate: 2 }}
                          transition={{ duration: 0.5 }}
                        >
                          <div className="relative bg-white p-2 rounded-xl shadow-lg transform rotate-2 print:rotate-0 print:shadow-none print:p-0 border-2 border-indigo-400/50">
                            <img
                              src={selectedJob.job_image}
                              alt={`${selectedJob.company_name} Job Image`}
                              className="w-full max-w-[220px] h-[300px] object-cover rounded-lg print:w-[65mm] print:h-[85mm]"
                              onError={(e) => (e.target.src = 'https://via.placeholder.com/240x320?text=Job+Image')}
                            />
                          </div>
                        </motion.div>
                      )}
                    </div>
                  </div>
                  <motion.div
                    className="flex flex-col items-center mt-4 print:mt-2"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                  >
                    <motion.div
                      animate={{ scale: [1, 1.03, 1] }}
                      transition={{ duration: 2, repeat: Infinity }}
                    >
                      <QRCodeCanvas
                        value={selectedJob.application_url}
                        size={140}
                        bgColor="#ffffff"
                        fgColor="#000000"
                        level="H"
                        includeMargin={true}
                        className="border-4 border-indigo-600 rounded-xl shadow-md print:border-[2mm] print:shadow-none print:size-[65mm]"
                      />
                    </motion.div>
                    <p className="mt-2 text-base font-medium text-gray-800 text-center print:text-[9pt]">
                      Scan to Apply for{' '}
                      <span className="font-semibold text-indigo-700">{selectedJob.job_title || 'this job'}</span>
                    </p>
                    <p className="mt-1 text-sm font-medium text-white bg-indigo-600 px-4 py-2 rounded-lg break-all max-w-[340px] print:text-[8pt] print:bg-transparent print:px-0">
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
                  <div className="w-full mt-4 h-20 relative print:h-[18mm] overflow-hidden">
                    <svg className="absolute bottom-0 left-0 w-full h-full" viewBox="0 0 1000 60" preserveAspectRatio="none">
                      <path
                        fill="#4F46E5"
                        d="M0,30C100,24,200,12,300,12C400,12,500,24,600,30C700,36,800,36,900,30C1000,24,1000,24,1000,24V60H0V30Z"
                      />
                    </svg>
                    <p className="absolute bottom-3 left-0 right-0 text-center text-sm font-medium text-white print:text-[8pt] print:text-indigo-900 print:bg-transparent">
                      Generated by Department of {departmentName}
                    </p>
                  </div>
                </motion.div>
                <div className="mt-6 flex flex-row flex-wrap justify-center gap-4 print:hidden">
                  {[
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
                            d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                          ></path>
                        </svg>
                      ),
                    },
                    {
                      onClick: downloadPDF,
                      bg: 'bg-green-600 hover:bg-green-700',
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
                      className={`flex items-center px-5 py-3 rounded-lg text-white text-base font-semibold transition-all duration-300 shadow-md ${btn.bg} print:hidden`}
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
        {/* Enhanced Alumni Profile Modal */}
        <AnimatePresence>
          {modalOpen && selectedAlumni && (
            <motion.div
              initial={{ y: '-100%' }}
              animate={{ y: 0 }}
              exit={{ y: '-100%' }}
              transition={{ duration: 0.4, ease: 'easeInOut' }}
              className="fixed top-0 left-0 w-full h-[95vh] bg-white/95 overflow-y-auto z-50 border-b-4 border-purple-300"
              style={{
                backgroundImage: `
                  url("data:image/svg+xml,%3Csvg width='80' height='80' viewBox='0 0 80 80' xmlns='http://www.w3.org/2000/svg'%3E%3Ccircle cx='40' cy='40' r='12' fill='rgba(139,92,246,0.1)'/%3E%3Ccircle cx='20' cy='20' r='8' fill='rgba(250,204,21,0.1)'/%3E%3Ccircle cx='60' cy='60' r='10' fill='rgba(139,92,246,0.12)'/%3E%3Ccircle cx='30' cy='60' r='6' fill='rgba(250,204,21,0.1)'/%3E%3C/svg%3E")
                `,
                backgroundSize: '80px 80px',
                backgroundPosition: 'center',
                backgroundRepeat: 'repeat',
              }}
            >
              <style>
                {`
                  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Playfair+Display:wght@700&display=swap');
                  @import url('https://fonts.googleapis.com/css2?family=Oleo+Script+Swash+Caps:wght@400;700&family=Oleo+Script:wght@400;700&family=Poppins:ital,wght@0,100;0,200;0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,100;1,200;1,300;1,400;1,500;1,600;1,700;1,800;1,900&display=swap');
                  .font-oleo { font-family: 'Oleo Script Swash Caps'; }
                  .font-inter { font-family: 'Inter', sans-serif; }
                  .font-playfair { font-family: 'Playfair Display', serif; }
                  @keyframes floatCircle {
                    0% { transform: translate(0, 0); opacity: 0.3; }
                    50% { transform: translate(4px, -4px); opacity: 0.5; }
                    100% { transform: translate(0, 0); opacity: 0.3; }
                  }
                  @keyframes pulseEffect {
                    0% { box-shadow: 0 0 0 0 rgba(139,92,246,0.4); }
                    50% { box-shadow: 0 0 0 8px rgba(139,92,246,0.2); }
                    100% { box-shadow: 0 0 0 0 rgba(139,92,246,0); }
                  }
                  .modal-bg::before {
                    content: '';
                    position: absolute;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background: radial-gradient(circle at 50% 50%, rgba(139,92,246,0.1), transparent 70%);
                    animation: floatCircle 6s ease-in-out infinite;
                    pointer-events: none;
                  }
                  .main-card {
                    min-height: 400px;
                    background: rgba(255, 255, 255, 0.9);
                    border-radius: 1.5rem;
                    padding: 1.5rem;
                    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.05);
                    transition: transform 0.3s ease, box-shadow 0.3s ease;
                  }
                  .main-card:hover {
                    transform: translateY(-5px);
                    box-shadow: 0 15px 40px rgba(139, 92, 246, 0.1);
                  }
                  .section {
                    padding: 1rem;
                    border-left: 4px solid;
                    min-height: 350px;
                  }
                  .pulse {
                    position: relative;
                    overflow: hidden;
                  }
                  .pulse:hover {
                    animation: pulseEffect 1.5s infinite;
                  }
                `}
              </style>
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3 }}
                className="max-w-6xl mx-auto bg-white/90 rounded-3xl p-10 mt-16 border border-purple-200 shadow-xl modal-bg"
              >
                <div className="bg-gradient-to-r from-violet-600 to-violet-800 bg-opacity-20 text-white rounded-t-2xl p-6 -mx-10 -mt-10 mb-8 flex justify-between items-center">
                  <h2 className="text-3xl font-oleo font-bold tracking-tight">Alumni Profile</h2>
                  <motion.button
                    onClick={() => closeAlumniModal?.()}
                    className="text-yellow-400 hover:text-yellow-500 transition-colors pulse"
                    whileHover={{ scale: 1.2, rotate: 90 }}
                    whileTap={{ scale: 0.9 }}
                    transition={{ type: 'spring', stiffness: 200 }}
                  >
                    <X className="w-6 h-6" />
                  </motion.button>
                </div>
                <motion.div
                  className="main-card"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5 }}
                >
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Profile Section */}
                    <motion.div
                      className="section border-purple-500"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.5 }}
                    >
                      <h3 className="text-2xl font-playfair font-semibold text-gray-900 mb-6 flex items-center">
                        <User className="w-6 h-6 mr-2 text-purple-500" />
                        Profile
                      </h3>
                      <div className="flex flex-col items-center">
                        {selectedAlumni.alumni_profile_picture ? (
                          <motion.img
                            src={selectedAlumni.alumni_profile_picture}
                            alt={`${selectedAlumni.alumni_name || 'Alumni'} Profile`}
                            className="w-32 h-32 rounded-full border-4 border-purple-500 shadow-lg mb-4 object-cover"
                            onError={(e) => {
                              console.log('Profile image failed for:', selectedAlumni.alumni_name || 'Unknown');
                              e.target.style.display = 'none';
                              e.target.nextSibling.style.display = 'flex';
                            }}
                            whileHover={{ scale: 1.05, boxShadow: '0 8px 24px rgba(139,92,246,0.3)' }}
                            transition={{ type: 'spring', stiffness: 200 }}
                          />
                        ) : null}
                        <div style={{ display: selectedAlumni.alumni_profile_picture ? 'none' : 'flex' }}>
                          {getDefaultAvatar(selectedAlumni.alumni_name, 'large')}
                        </div>
                        <div className="mt-4 space-y-2 text-center">
                          <p className="text-lg font-inter font-semibold text-gray-800">Name: {selectedAlumni.alumni_name || 'N/A'}</p>
                          <p className="text-sm font-inter text-gray-600">Email: {selectedAlumni.alumni_email || 'N/A'}</p>
                          <p className="text-sm font-inter text-gray-600">Phone: {selectedAlumni.alumni_phone || 'N/A'}</p>
                          <p className="text-sm font-inter text-gray-600">Location: {selectedAlumni.alumni_location || 'N/A'}</p>
                          <p className="text-sm font-inter text-gray-600">
                            DOB: {selectedAlumni.alumni_dob ? new Date(selectedAlumni.alumni_dob).toLocaleDateString() : 'N/A'}
                          </p>
                          <p className="text-sm font-inter text-gray-600">About: {selectedAlumni.alumni_about || 'N/A'}</p>
                        </div>
                        <div className="mt-6 flex flex-wrap justify-center gap-4">
                          {selectedAlumni.alumni_linkedin_url && (
                            <motion.a
                              href={selectedAlumni.alumni_linkedin_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center px-4 py-2 bg-gradient-to-r from-purple-500 to-purple-700 text-white rounded-lg hover:bg-purple-800 transition-all duration-300 shadow-md pulse"
                              whileHover={{ scale: 1.05, translateY: -2, boxShadow: '0 6px 20px rgba(139,92,246,0.3)' }}
                              whileTap={{ scale: 0.95 }}
                              transition={{ type: 'spring', stiffness: 200 }}
                            >
                              <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.32 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.79M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/>
                              </svg>
                              LinkedIn
                            </motion.a>
                          )}
                          {selectedAlumni.alumni_github_url && (
                            <motion.a
                              href={selectedAlumni.alumni_github_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center px-4 py-2 bg-gradient-to-r from-gray-700 to-gray-900 text-white rounded-lg hover:bg-gray-950 transition-all duration-300 shadow-md pulse"
                              whileHover={{ scale: 1.05, translateY: -2, boxShadow: '0 6px 20px rgba(31,41,55,0.3)' }}
                              whileTap={{ scale: 0.95 }}
                              transition={{ type: 'spring', stiffness: 200 }}
                            >
                              <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.29 1.08 2.85.82.09-.65.35-1.08.63-1.33-2.22-.25-4.55-1.11-4.55-4.92 0-1.08.38-1.96 1.01-2.65-.1-.25-.44-1.26.1-2.62 0 0 .83-.27 2.72 1.01A9.37 9.37 0 0 1 12 6.82c.83 0 1.67.11 2.46.33 1.89-1.28 2.72-1.01 2.72-1.01.54 1.36.2 2.37.1 2.62.63.69 1.01 1.57 1.01 2.65 0 3.82-2.34 4.66-4.57 4.91.36.31.68.92.68 1.86v2.76c0 .27.16.59.67.5A10 10 0 0 0 22 12a10 10 0 0 0-10-10z"/>
                              </svg>
                              GitHub
                            </motion.a>
                          )}
                          {selectedAlumni.alumni_portfolio_url && (
                            <motion.a
                              href={selectedAlumni.alumni_portfolio_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center px-4 py-2 bg-gradient-to-r from-yellow-500 to-yellow-700 text-white rounded-lg hover:bg-yellow-800 transition-all duration-300 shadow-md pulse"
                              whileHover={{ scale: 1.05, translateY: -2, boxShadow: '0 6px 20px rgba(250,204,21,0.3)' }}
                              whileTap={{ scale: 0.95 }}
                              transition={{ type: 'spring', stiffness: 200 }}
                            >
                              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/>
                              </svg>
                              Portfolio
                            </motion.a>
                          )}
                        </div>
                      </div>
                    </motion.div>
      
                    {/* Education Section */}
                    <motion.div
                      className="section border-green-500"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.5, delay: 0.1 }}
                    >
                      <h3 className="text-2xl font-playfair font-semibold text-gray-900 mb-6 flex items-center">
                        <BookOpen className="w-6 h-6 mr-2 text-green-500" />
                        Education
                      </h3>
                      <div className="flex flex-col items-center">
                        <motion.img
                          src={selectedAlumni.alumni_profile_picture || 'https://via.placeholder.com/128?text=Edu'}
                          alt={`${selectedAlumni.alumni_name || 'Education'} Profile`}
                          className="w-32 h-32 rounded-full border-4 border-green-500 shadow-lg mb-4 object-cover"
                          onError={(e) => (e.target.src = 'https://via.placeholder.com/128?text=Edu')}
                          whileHover={{ scale: 1.05, boxShadow: '0 8px 24px rgba(34,197,94,0.3)' }}
                          transition={{ type: 'spring', stiffness: 200 }}
                        />
                        {selectedAlumni.alumni_education_details?.length > 0 ? (
                          <div className="mt-4 space-y-2 text-center w-full">
                            {selectedAlumni.alumni_education_details.map((edu, index) => (
                              <motion.div
                                key={index}
                                className="p-3 bg-white/80 rounded-lg hover:bg-green-50 transition-all duration-200 pulse"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.5, delay: index * 0.1 }}
                                whileHover={{ scale: 1.02, boxShadow: '0 4px 12px rgba(34,197,94,0.1)' }}
                              >
                                <p className="text-base font-inter font-semibold text-gray-800">{edu.degree || 'N/A'}</p>
                                <p className="text-sm font-inter text-gray-600">{edu.institution || 'N/A'}</p>
                                <p className="text-sm font-inter text-gray-500">({edu.start_year || 'N/A'} - {edu.end_year || 'N/A'})</p>
                              </motion.div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-gray-600">No education details available.</p>
                        )}
                      </div>
                    </motion.div>
      
                    {/* Experience Section */}
                    <motion.div
                      className="section border-yellow-500"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.5, delay: 0.2 }}
                    >
                      <h3 className="text-2xl font-playfair font-semibold text-gray-900 mb-6 flex items-center">
                        <Briefcase className="w-6 h-6 mr-2 text-yellow-500" />
                        Experience
                      </h3>
                      <div className="flex flex-col items-center">
                        <motion.img
                          src={selectedAlumni.alumni_profile_picture || 'https://via.placeholder.com/128?text=Exp'}
                          alt={`${selectedAlumni.alumni_name || 'Experience'} Profile`}
                          className="w-32 h-32 rounded-full border-4 border-yellow-500 shadow-lg mb-4 object-cover"
                          onError={(e) => (e.target.src = 'https://via.placeholder.com/128?text=Exp')}
                          whileHover={{ scale: 1.05, boxShadow: '0 8px 24px rgba(250,204,21,0.3)' }}
                          transition={{ type: 'spring', stiffness: 200 }}
                        />
                        {selectedAlumni.alumni_experience_details?.length > 0 ? (
                          <div className="mt-4 space-y-2 text-center w-full">
                            {selectedAlumni.alumni_experience_details.map((exp, index) => (
                              <motion.div
                                key={index}
                                className="p-3 bg-white/80 rounded-lg hover:bg-yellow-50 transition-all duration-200 pulse"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.5, delay: index * 0.1 }}
                                whileHover={{ scale: 1.02, boxShadow: '0 4px 12px rgba(250,204,21,0.1)' }}
                              >
                                <p className="text-base font-inter font-semibold text-gray-800">{exp.position || 'N/A'}</p>
                                <p className="text-sm font-inter text-gray-600">{exp.company || 'N/A'}</p>
                                <p className="text-sm font-inter text-gray-500">({exp.start_year || 'N/A'} - {exp.end_year || 'Present'})</p>
                              </motion.div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-gray-600">No experience details available.</p>
                        )}
                      </div>
                    </motion.div>
                  </div>
                </motion.div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      
        {/* Render PastPostedJobs component */}
        <PastPostedJobs
          isOpen={pastJobsOpen}
          onClose={() => setPastJobsOpen(false)}
          departmentId={departmentId}
          departmentName={departmentName}
        />
      </motion.div>
      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700;800&family=Poppins:wght@600;700&display=swap');
      
          @media print {
            body, body * {
              visibility: hidden;
            }
            .print\\:w-[210mm], .print\\:w-[210mm] * {
              visibility: visible;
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
              align-items: center;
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
            .scrollbar-thin::-webkit-scrollbar {
              width: 6px;
            }
            .scrollbar-thin::-webkit-scrollbar-track {
              background: rgba(59, 130, 246, 0.1);
              border-radius: 3px;
            }
            .scrollbar-thin::-webkit-scrollbar-thumb {
              background: rgba(59, 130, 246, 0.5);
              border-radius: 3px;
            }
            .scrollbar-thin::-webkit-scrollbar-thumb:hover {
              background: rgba(59, 130, 246, 0.7);
            }
            svg {
              overflow: hidden;
            }
          }
          .font-sans {
            font-family: 'Inter', sans-serif;
          }
          .font-poppins {
            font-family: 'Poppins', sans-serif;
          }
        `}
      </style>
    </div>
  );
};
export default CompletedVerifications;