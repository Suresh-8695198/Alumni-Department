// src/components/Dashboard.jsx (full updated code; no changes, as auth is handled in App.jsx PrivateRoute)
import { motion } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { FaBriefcase, FaUserGraduate, FaMoneyCheckAlt, FaGraduationCap } from 'react-icons/fa';
import { Line, Bar, Pie, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { useState, useEffect, useRef } from 'react';
import axios from 'axios';

// Register Chart.js components
ChartJS.register(LineElement, PointElement, LinearScale, CategoryScale, BarElement, ArcElement, Title, Tooltip, Legend);

function Dashboard() {
  const { state } = useLocation();
  const chartRef = useRef(null);
  const barRef = useRef(null);
  const pieRef = useRef(null);
  const donutRef = useRef(null);

  // State for dashboard data
  const [dashboardData, setDashboardData] = useState({
    totalDegrees: 0,
    totalJobsPosted: 0,
    totalAlumni: 0,
    totalPayments: 150000,
  });
  const [degreesData, setDegreesData] = useState([]);
  const [jobsData, setJobsData] = useState({ jobs_by_company: [], company_location_mapping: [] });
  const [loadingDegrees, setLoadingDegrees] = useState(true);
  const [loadingJobsPosted, setLoadingJobsPosted] = useState(true);
  const [loadingAlumni, setLoadingAlumni] = useState(true);
  const [loadingJobsData, setLoadingJobsData] = useState(true);
  const [errorDegrees, setErrorDegrees] = useState(null);
  const [errorJobsPosted, setErrorJobsPosted] = useState(null);
  const [errorAlumni, setErrorAlumni] = useState(null);
  const [errorJobsData, setErrorJobsData] = useState(null);

  // Dynamic Line Chart Data for Jobs by Company
  const getDynamicChartData = () => {
    const labels = jobsData.jobs_by_company.map(item => item.company_name);
    
    return {
      labels: labels,
      datasets: [
        {
          label: 'Jobs by Company',
          data: jobsData.jobs_by_company.map(item => item.total_jobs),
          borderColor: 'rgba(139, 92, 246, 1)',
          backgroundColor: 'rgba(139, 92, 246, 0.3)',
          fill: true,
          tension: 0.4,
          pointRadius: 5,
          pointHoverRadius: 8,
          pointBackgroundColor: 'rgba(139, 92, 246, 1)',
          pointBorderColor: '#fff',
          pointBorderWidth: 2,
        },
      ],
    };
  };

  // Bar Chart Data for Degrees
  const degreeChartData = {
    labels: degreesData.map((degree) => degree.degree_name),
    datasets: [
      {
        label: 'Degree Duration (Years)',
        data: degreesData.map((degree) => degree.duration_years),
        backgroundColor: [
          'rgba(139, 92, 246, 0.7)',
          'rgba(45, 212, 191, 0.7)',
          'rgba(255, 99, 132, 0.7)',
          'rgba(54, 162, 235, 0.7)',
          'rgba(255, 206, 86, 0.7)',
        ],
        borderColor: [
          'rgba(139, 92, 246, 1)',
          'rgba(45, 212, 191, 1)',
          'rgba(255, 99, 132, 1)',
          'rgba(54, 162, 235, 1)',
          'rgba(255, 206, 86, 1)',
        ],
        borderWidth: 1,
        borderRadius: 8,
      },
    ],
  };

  // Pie Chart Data
  const pieChartData = {
    labels: ['Freshmen', 'Sophomores', 'Juniors', 'Seniors'],
    datasets: [
      {
        data: [300, 400, 250, 250],
        backgroundColor: [
          'rgba(139, 92, 246, 0.7)',
          'rgba(45, 212, 191, 0.7)',
          'rgba(255, 99, 132, 0.7)',
          'rgba(54, 162, 235, 0.7)',
        ],
        borderColor: [
          'rgba(139, 92, 246, 1)',
          'rgba(45, 212, 191, 1)',
          'rgba(255, 99, 132, 1)',
          'rgba(54, 162, 235, 1)',
        ],
        borderWidth: 1,
      },
    ],
  };

  // Donut Chart Data
  const donutChartData = {
    labels: ['Tuition', 'Fees', 'Donations', 'Grants'],
    datasets: [
      {
        data: [60000, 30000, 30000, 30000],
        backgroundColor: [
          'rgba(139, 92, 246, 0.7)',
          'rgba(45, 212, 191, 0.7)',
          'rgba(255, 99, 132, 0.7)',
          'rgba(255, 206, 86, 0.7)',
        ],
        borderColor: [
          'rgba(139, 92, 246, 1)',
          'rgba(45, 212, 191, 1)',
          'rgba(255, 99, 132, 1)',
          'rgba(255, 206, 86, 1)',
        ],
        borderWidth: 1,
        borderRadius: 4,
        spacing: 2,
      },
    ],
  };

  // Chart Options with Modern Styling
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          font: { family: 'Poppins', size: 14, weight: 'bold' },
          color: '#1F2937',
          padding: 20,
          boxWidth: 20,
        },
      },
      tooltip: {
        enabled: true,
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        titleColor: '#1F2937',
        bodyColor: '#1F2937',
        borderColor: 'rgba(139, 92, 246, 0.3)',
        borderWidth: 1,
        cornerRadius: 8,
        padding: 12,
        displayColors: true,
        callbacks: {
          title: function (tooltipItems) {
            return tooltipItems[0].label;
          },
          label: function (context) {
            const companyName = context.label;
            const totalJobs = context.parsed.y;
            const locations = jobsData.company_location_mapping
              .filter(item => item.company_name === companyName)
              .map(item => `${item.location}: ${item.total_jobs} job${item.total_jobs !== 1 ? 's' : ''}`);
            return [
              `Year: ${totalJobs} Year${totalJobs !== 1 ? 's' : ''}`,
              ...locations
            ];
          },
        },
      },
      title: {
        display: true,
        text: 'Jobs by Company',
        font: { family: 'Poppins', size: 18, weight: 'bold' },
        color: '#1F2937',
        padding: { top: 10, bottom: 20 },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: {
          font: { family: 'Poppins', size: 12 },
          color: '#1F2937',
          maxRotation: 45,
          minRotation: 45,
          autoSkip: false,
        },
      },
      y: {
        beginAtZero: true,
        grid: { color: 'rgba(139, 92, 246, 0.1)' },
        ticks: {
          font: { family: 'Poppins', size: 12 },
          color: '#1F2937',
          stepSize: 1,
        },
      },
    },
    animation: {
      duration: 1500,
      easing: 'easeOutCubic',
    },
  };

  const barChartOptions = {
    ...chartOptions,
    plugins: {
      ...chartOptions.plugins,
      legend: { position: 'bottom' },
      title: { ...chartOptions.plugins.title, text: 'Degrees Offered' },
    },
  };

  const pieChartOptions = {
    ...chartOptions,
    plugins: {
      ...chartOptions.plugins,
      legend: { position: 'right' },
      title: { ...chartOptions.plugins.title, text: 'Student Enrollment by Year' },
    },
  };

  const donutChartOptions = {
    ...chartOptions,
    plugins: {
      ...chartOptions.plugins,
      legend: { position: 'right' },
      title: { ...chartOptions.plugins.title, text: 'Payment Sources' },
    },
    cutout: '50%',
  };

  // Fetch total degrees count and degree details
  useEffect(() => {
    const fetchDegreesData = async () => {
      try {
        setLoadingDegrees(true);
        const response = await axios.get('http://localhost:8000/api/get-total-degrees/', {
          withCredentials: true,
          params: { department_id: state?.department_id },
        });
        if (response.data.status === 'success') {
          setDegreesData(response.data.degrees || []);
          setDashboardData((prevData) => ({
            ...prevData,
            totalDegrees: response.data.total_degrees || response.data.degrees?.length || 0,
          }));
          setLoadingDegrees(false);
        } else {
          setErrorDegrees(response.data.message);
          setLoadingDegrees(false);
        }
      } catch (err) {
        console.error('Error fetching degrees data:', err.response?.data || err.message);
        setErrorDegrees('Failed to fetch degrees data: ' + (err.response?.data?.message || err.message));
        setLoadingDegrees(false);
      }
    };
    if (state?.department_id) {
      fetchDegreesData();
    }
  }, [state?.department_id]);

  // Fetch total jobs posted count
  useEffect(() => {
    const fetchTotalJobsPosted = async () => {
      try {
        setLoadingJobsPosted(true);
        const response = await axios.get('http://localhost:8000/api/get-total-jobs-posted/', { withCredentials: true });
        if (response.data.status === 'success') {
          setDashboardData((prevData) => ({
            ...prevData,
            totalJobsPosted: response.data.total_jobs_posted,
          }));
          setLoadingJobsPosted(false);
        } else {
          setErrorJobsPosted(response.data.message);
          setLoadingJobsPosted(false);
        }
      } catch (err) {
        console.error('Error fetching jobs posted count:', err.response?.data || err.message);
        setErrorJobsPosted('Failed to fetch jobs posted count: ' + (err.response?.data?.message || err.message));
        setLoadingJobsPosted(false);
      }
    };
    fetchTotalJobsPosted();
  }, []);

  // Fetch active alumni count
  useEffect(() => {
    const fetchActiveAlumniCount = async () => {
      try {
        setLoadingAlumni(true);
        const response = await axios.get('http://localhost:8000/api/get-active-alumni-count/', { withCredentials: true });
        if (response.data.status === 'success') {
          setDashboardData((prevData) => ({
            ...prevData,
            totalAlumni: response.data.active_alumni_count,
          }));
          setLoadingAlumni(false);
        } else {
          setErrorAlumni(response.data.message);
          setLoadingAlumni(false);
        }
      } catch (err) {
        console.error('Error fetching active alumni count:', err.response?.data || err.message);
        setErrorAlumni('Failed to fetch active alumni count: ' + (err.response?.data?.message || err.message));
        setLoadingAlumni(false);
      }
    };
    fetchActiveAlumniCount();
  }, []);

  // Fetch jobs by company and location
  useEffect(() => {
    const fetchJobsData = async () => {
      try {
        setLoadingJobsData(true);
        const response = await axios.get('http://localhost:8000/api/get-jobs-by-company-and-location/', {
          withCredentials: true,
          params: { department_id: state?.department_id },
        });
        if (response.data.status === 'success') {
          setJobsData({
            jobs_by_company: response.data.jobs_by_company || [],
            company_location_mapping: response.data.company_location_mapping || [],
          });
          setLoadingJobsData(false);
        } else {
          setErrorJobsData(response.data.message);
          setLoadingJobsData(false);
        }
      } catch (err) {
        console.error('Error fetching jobs data:', err.response?.data || err.message);
        setErrorJobsData('Failed to fetch jobs data: ' + (err.response?.data?.message || err.message));
        setLoadingJobsData(false);
      }
    };
    if (state?.department_id) {
      fetchJobsData();
    }
  }, [state?.department_id]);

  // Cleanup Chart.js instances on component unmount
  useEffect(() => {
    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
      if (barRef.current) {
        barRef.current.destroy();
        barRef.current = null;
      }
      if (pieRef.current) {
        pieRef.current.destroy();
        pieRef.current = null;
      }
      if (donutRef.current) {
        donutRef.current.destroy();
        donutRef.current = null;
      }
    };
  }, []);

  // Validate state
  if (!state?.department_id || !state?.department_name || !state?.email) {
    return (
      <div className="ml-[280px] pt-24 px-6 min-h-screen bg-gradient-to-br from-gray-50 to-violet-100">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="max-w-lg mx-auto bg-white/95 rounded-2xl shadow-2xl p-8 border border-red-200/50 backdrop-blur-lg"
        >
          <div className="flex items-center space-x-4">
            <svg className="w-10 h-10 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-xl font-semibold text-red-600">Invalid navigation state. Please log in again.</span>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="px-6 min-h-screen bg-gradient-to-br from-gray-50 to-violet-100 font-['Poppins']">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-10"
        >
          <h2 className="text-3xl lg:text-4xl font-extrabold text-violet-800 flex items-center">
            <span className="mr-4 bg-clip-text text-transparent bg-gradient-to-r from-violet-600 to-purple-500">
              Department Dashboard
            </span>
            <span className="inline-flex items-center shadow-[0_8px_20px_rgba(139,92,246,0.3)] bg-white px-4 py-1.5 rounded-full border-2 border-black text-base font-semibold shadow-lg">
              <FaGraduationCap className="text-xl lg:text-2xl mr-1" />
              {state.department_name}
            </span>
          </h2>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {/* Card 1: Total Degrees Count */}
          <motion.div
            className="relative bg-gradient-to-br from-white/90 to-violet-100/80 rounded-3xl shadow-2xl p-6 border border-violet-300/30 backdrop-blur-xl hover:shadow-[0_0_30px_rgba(139,92,246,0.5)] transition-all duration-500 overflow-hidden group"
            whileHover={{ scale: 1.05, y: -10 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <div className="absolute inset-0 rounded-3xl bg-gradient-to-r from-violet-500 via-purple-500 to-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity duration-700" style={{ padding: '2px' }}>
              <div className="w-full h-full bg-white/90 rounded-3xl"></div>
            </div>
            <div className="relative z-10 flex items-center space-x-4">
              <motion.div
                className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-600 to-purple-600 flex items-center justify-center shadow-lg"
                whileHover={{ rotate: 360, scale: 1.2 }}
                transition={{ duration: 0.8 }}
              >
                <FaGraduationCap className="text-3xl text-white" />
              </motion.div>
              <div>
                <p className="text-sm font-medium text-violet-700 tracking-wide">Total Degrees Offered</p>
                {loadingDegrees ? (
                  <div className="animate-pulse">
                    <div className="h-8 w-24 bg-violet-200 rounded"></div>
                  </div>
                ) : errorDegrees ? (
                  <p className="text-sm text-red-600 font-medium">Error: {errorDegrees}</p>
                ) : (
                  <p className="text-3xl font-extrabold text-violet-900">
                    {dashboardData.totalDegrees}
                    <span className="text-base font-medium text-violet-600"> Programs</span>
                  </p>
                )}
              </div>
            </div>
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              <motion.div
                className="absolute w-2 h-2 bg-violet-400 rounded-full opacity-50"
                style={{ top: '10%', left: '20%' }}
                animate={{ y: [0, -10, 0], opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              />
              <motion.div
                className="absolute w-3 h-3 bg-purple-400 rounded-full opacity-50"
                style={{ top: '60%', left: '80%' }}
                animate={{ y: [0, 10, 0], opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
              />
            </div>
          </motion.div>
          {/* Card 2: Total Jobs Posted */}
          <motion.div
            className="relative bg-gradient-to-br from-white/90 to-violet-100/80 rounded-3xl shadow-2xl p-6 border border-violet-300/30 backdrop-blur-xl hover:shadow-[0_0_30px_rgba(139,92,246,0.5)] transition-all duration-500 overflow-hidden group"
            whileHover={{ scale: 1.05, y: -10 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
          >
            <div className="absolute inset-0 rounded-3xl bg-gradient-to-r from-violet-500 via-purple-500 to-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity duration-700" style={{ padding: '2px' }}>
              <div className="w-full h-full bg-white/90 rounded-3xl"></div>
            </div>
            <div className="relative z-10 flex items-center space-x-4">
              <motion.div
                className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center shadow-lg"
                whileHover={{ rotate: 360, scale: 1.2 }}
                transition={{ duration: 0.8 }}
              >
                <FaBriefcase className="text-3xl text-white" />
              </motion.div>
              <div>
                <p className="text-sm font-medium text-violet-700 tracking-wide">Total Jobs Posted</p>
                {loadingJobsPosted ? (
                  <div className="animate-pulse">
                    <div className="h-8 w-24 bg-violet-200 rounded"></div>
                  </div>
                ) : errorJobsPosted ? (
                  <p className="text-sm text-red-600 font-medium">Error: {errorJobsPosted}</p>
                ) : (
                  <p className="text-3xl font-extrabold text-violet-900">
                    {dashboardData.totalJobsPosted}
                    <span className="text-base font-medium text-violet-600"> Jobs</span>
                  </p>
                )}
              </div>
            </div>
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              <motion.div
                className="absolute w-2 h-2 bg-violet-400 rounded-full opacity-50"
                style={{ top: '10%', left: '20%' }}
                animate={{ y: [0, -10, 0], opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              />
              <motion.div
                className="absolute w-3 h-3 bg-purple-400 rounded-full opacity-50"
                style={{ top: '60%', left: '80%' }}
                animate={{ y: [0, 10, 0], opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
              />
            </div>
          </motion.div>
          {/* Card 3: Active Alumni Count */}
          <motion.div
            className="relative bg-gradient-to-br from-white/90 to-violet-100/80 rounded-3xl shadow-2xl p-6 border border-violet-300/30 backdrop-blur-xl hover:shadow-[0_0_30px_rgba(139,92,246,0.5)] transition-all duration-500 overflow-hidden group"
            whileHover={{ scale: 1.05, y: -10 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
          >
            <div className="absolute inset-0 rounded-3xl bg-gradient-to-r from-violet-500 via-purple-500 to-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity duration-700" style={{ padding: '2px' }}>
              <div className="w-full h-full bg-white/90 rounded-3xl"></div>
            </div>
            <div className="relative z-10 flex items-center space-x-4">
              <motion.div
                className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center shadow-lg"
                whileHover={{ rotate: 360, scale: 1.2 }}
                transition={{ duration: 0.8 }}
              >
                <FaUserGraduate className="text-3xl text-white" />
              </motion.div>
              <div>
                <p className="text-sm font-medium text-violet-700 tracking-wide">Active Alumni</p>
                {loadingAlumni ? (
                  <div className="animate-pulse">
                    <div className="h-8 w-24 bg-violet-200 rounded"></div>
                  </div>
                ) : errorAlumni ? (
                  <p className="text-sm text-red-600 font-medium">Error: {errorAlumni}</p>
                ) : (
                  <p className="text-3xl font-extrabold text-violet-900">
                    {dashboardData.totalAlumni}
                    <span className="text-base font-medium text-violet-600"> Alumni</span>
                  </p>
                )}
              </div>
            </div>
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              <motion.div
                className="absolute w-2 h-2 bg-violet-400 rounded-full opacity-50"
                style={{ top: '10%', left: '20%' }}
                animate={{ y: [0, -10, 0], opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              />
              <motion.div
                className="absolute w-3 h-3 bg-purple-400 rounded-full opacity-50"
                style={{ top: '60%', left: '80%' }}
                animate={{ y: [0, 10, 0], opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
              />
            </div>
          </motion.div>
          {/* Card 4: Total Payments */}
          <motion.div
            className="bg-white/95 rounded-2xl shadow-xl p-6 border border-violet-200/50 backdrop-blur-lg hover:shadow-[0_0_25px_rgba(139,92,246,0.4)] transition-all duration-300 overflow-hidden relative group"
            whileHover={{ scale: 1.05, y: 5 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.6 }}
          >
            <motion.div
              className="absolute inset-0 bg-gradient-to-r from-violet-400/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"
              initial={{ y: '100%' }}
              whileHover={{ y: 0 }}
            />
            <div className="flex items-center space-x-4 relative z-10">
              <motion.div
                className="w-14 h-14 rounded-full bg-gradient-to-br from-violet-500 to-purple-500 flex items-center justify-center shadow-md"
                whileHover={{ scale: 1.2, rotate: 10 }}
                transition={{ duration: 0.4 }}
              >
                <FaMoneyCheckAlt className="text-2xl text-white" />
              </motion.div>
              <div>
                <p className="text-sm font-medium text-violet-700 tracking-wide">Total Payments</p>
                <p className="text-3xl font-bold text-violet-800">₹{dashboardData.totalPayments.toLocaleString()}</p>
              </div>
            </div>
          </motion.div>
        </motion.div>
        {/* Charts Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.7 }}
          className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-6"
        >
          <motion.div className="bg-white/95 rounded-2xl shadow-xl p-6 border border-violet-200/50 backdrop-blur-lg">
            <h3 className="text-xl font-bold text-violet-800 mb-4">Jobs by Company</h3>
            <div className="h-64">
              {loadingJobsData ? (
                <div className="animate-pulse h-64 bg-violet-100 rounded"></div>
              ) : errorJobsData ? (
                <p className="text-red-600 text-center">Error: {errorJobsData}</p>
              ) : jobsData.jobs_by_company.length > 0 ? (
                <Line ref={chartRef} data={getDynamicChartData()} options={chartOptions} />
              ) : (
                <p className="text-gray-600 text-center">No company job data available</p>
              )}
            </div>
          </motion.div>
          <motion.div className="bg-white/95 rounded-2xl shadow-xl p-6 border border-violet-200/50 backdrop-blur-lg">
            <h3 className="text-xl font-bold text-violet-800 mb-4">Degrees Offered</h3>
            <div className="h-64">
              {loadingDegrees ? (
                <div className="animate-pulse h-64 bg-violet-100 rounded"></div>
              ) : errorDegrees ? (
                <p className="text-red-600 text-center">Error: {errorDegrees}</p>
              ) : degreesData.length > 0 ? (
                <Bar ref={barRef} data={degreeChartData} options={barChartOptions} />
              ) : (
                <p className="text-gray-600 text-center">No degree data available</p>
              )}
            </div>
          </motion.div>
          <motion.div className="bg-white/95 rounded-2xl shadow-xl p-6 border border-violet-200/50 backdrop-blur-lg">
            <h3 className="text-xl font-bold text-violet-800 mb-4">Student Enrollment by Year</h3>
            <div className="h-64">
              <Pie ref={pieRef} data={pieChartData} options={pieChartOptions} />
            </div>
          </motion.div>
          <motion.div className="bg-white/95 rounded-2xl shadow-xl p-6 border border-violet-200/50 backdrop-blur-lg">
            <h3 className="text-xl font-bold text-violet-800 mb-4">Payment Sources</h3>
            <div className="h-64">
              <Doughnut ref={donutRef} data={donutChartData} options={donutChartOptions} />
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

export default Dashboard;