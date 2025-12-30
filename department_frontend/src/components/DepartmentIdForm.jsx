import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import periyarLogo from '../assets/Logo.png';
import StepProgressBar from './StepProgressBar';
import {Atom} from 'react-loading-indicators'
import { AcademicCapIcon, IdentificationIcon, ArrowRightIcon, BuildingLibraryIcon } from '@heroicons/react/24/outline';

function DepartmentIdForm() {
  const [departmentId, setDepartmentId] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [departmentName, setDepartmentName] = useState('');
  const [error, setError] = useState('');
  const [suggestionError, setSuggestionError] = useState('');
  const [isSplashVisible, setIsSplashVisible] = useState(true);
  const [progress, setProgress] = useState(0);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1);
  const [isButtonClicked, setIsButtonClicked] = useState(false);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    setIsSplashVisible(true);
    setProgress(0);
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(() => setIsSplashVisible(false), 800);
          return 100;
        }
        return prev + 2;
      });
    }, 20);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (isSplashVisible) {
      document.documentElement.style.background = '#FFFFFF !important';
      document.body.style.background = '#FFFFFF !important';
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
    } else {
      document.documentElement.style.background = '#FFFFFF !important';
      document.body.style.background = '#FFFFFF !important';
      document.documentElement.style.height = '100%';
      document.body.style.height = '100%';
      document.body.style.margin = '0';
      document.documentElement.style.overflow = 'auto';
      document.body.style.overflow = 'auto';
    }

    return () => {
      document.documentElement.style.background = '';
      document.body.style.background = '';
      document.documentElement.style.overflow = 'auto';
      document.body.style.overflow = 'auto';
    };
  }, [isSplashVisible]);

  const fetchSuggestions = async (prefix) => {
    try {
      const response = await axios.post('http://localhost:8000/api/suggest-department-id/', { prefix });
      if (response.data.suggestions.length === 0) {
        setSuggestionError('No matching departments found');
      } else {
        setSuggestionError('');
      }
      setSuggestions(response.data.suggestions);
      setSelectedSuggestionIndex(-1);
    } catch (err) {
      console.error('Error fetching suggestions:', err.response?.data || err.message);
      setSuggestionError('Failed to fetch suggestions');
      setSuggestions([]);
      setSelectedSuggestionIndex(-1);
    }
  };

  const handleInputChange = (e) => {
    const value = e.target.value.toUpperCase();
    setDepartmentId(value);
    setSuggestionError('');
    if (value.length >= 2) {
      fetchSuggestions(value);
    } else {
      setSuggestions([]);
      setSuggestionError('');
      setSelectedSuggestionIndex(-1);
    }
  };

  const handleSuggestionClick = (suggestion) => {
    setDepartmentId(suggestion);
    setSuggestions([]);
    setSuggestionError('');
    setSelectedSuggestionIndex(-1);
    inputRef.current.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (suggestions.length > 0 && selectedSuggestionIndex >= 0) {
        // If a suggestion is selected, click it
        handleSuggestionClick(suggestions[selectedSuggestionIndex]);
      } else if (departmentId && !error && !suggestionError) {
        // If no suggestions or none selected, submit the form
        handleSubmit(e);
      }
      return;
    }

    if (suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedSuggestionIndex((prev) =>
        prev < suggestions.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedSuggestionIndex((prev) =>
        prev > 0 ? prev - 1 : suggestions.length - 1
      );
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsButtonClicked(true);
    setTimeout(() => setIsButtonClicked(false), 3000);

    try {
      const checkResponse = await axios.post('http://localhost:8000/api/check-password-set/', { department_id: departmentId });
      
      if (checkResponse.status === 200 && checkResponse.data.status === 'set') {
        navigate('/login', { state: { departmentId, email: checkResponse.data.email } });
        return;
      }

      if (checkResponse.status === 200 && (checkResponse.data.status === 'not_set' || checkResponse.data.status === 'not_registered')) {
        const verifyResponse = await axios.post('http://localhost:8000/api/verify-department-id/', { department_id: departmentId });
        if (verifyResponse.status === 200 && verifyResponse.data.status === 'success') {
          setDepartmentName(verifyResponse.data.department_name);
          navigate('/otp-verification', {
            state: {
              departmentId,
              departmentName: verifyResponse.data.department_name,
              email: verifyResponse.data.email,
            },
          });
        } else {
          setError(verifyResponse.data.message || 'Invalid Department ID');
        }
      } else if (checkResponse.status === 400 && checkResponse.data.status === 'invalid') {
        setError('Invalid Department ID. Please check and try again.');
      } else {
        setError(checkResponse.data.message || 'Unknown error');
      }
    } catch (err) {
      console.error('Error:', err.response?.data || err.message);
      setError(err.response?.data?.message || 'Failed to connect to server');
    }
  };

  const containerVariants = {
    initial: { scale: 0.95, opacity: 0 },
    animate: { scale: 1, opacity: 1, transition: { duration: 0.6, ease: 'easeOut' } },
    exit: { scale: 0.95, opacity: 0, transition: { duration: 0.4 } },
  };

  const logoVariants = {
    initial: { scale: 0, opacity: 0, rotate: -90 },
    animate: {
      scale: 1,
      opacity: 1,
      rotate: 0,
      transition: { duration: 1, ease: 'easeOut', type: 'spring', bounce: 0.4 },
    },
    pulse: {
      scale: [1, 1.1, 1],
      filter: [
        'brightness(1) drop-shadow(0 0 15px rgba(139, 92, 246, 0.7))',
        'brightness(1.3) drop-shadow(0 0 25px rgba(139, 92, 246, 0.9))',
        'brightness(1) drop-shadow(0 0 15px rgba(139, 92, 246, 0.7))',
      ],
      transition: { duration: 2, repeat: Infinity, ease: 'easeInOut' },
    },
  };

  const arcVariants = {
    initial: { rotate: -90, pathLength: 0 },
    animate: {
      pathLength: progress / 100,
      transition: { duration: 0.3, ease: 'easeOut' },
    },
  };

  const orbitDotVariants = {
    animate: (i) => ({
      rotate: 360,
      x: Math.cos((i * Math.PI) / 4) * (50 + i * 10),
      y: Math.sin((i * Math.PI) / 4) * (50 + i * 10),
      transition: { duration: 2 + i * 0.3, repeat: Infinity, ease: 'linear' },
    }),
  };

  const buttonOrbitVariants = {
    animate: (i) => ({
      rotate: [0, 360],
      x: Math.cos((i * 2 * Math.PI) / 8) * 12,
      y: Math.sin((i * 2 * Math.PI) / 8) * 12,
      opacity: [0, 1, 0],
      scale: [0.5, 1.2, 0.5],
      background: [
        'radial-gradient(circle, #A78BFA 0%, #7C3AED 100%)',
        'radial-gradient(circle, #FFFFFF 0%, #A78BFA 100%)',
        'radial-gradient(circle, #A78BFA 0%, #7C3AED 100%)',
      ],
      transition: {
        duration: 1.5,
        ease: 'easeInOut',
        repeat: Infinity,
        delay: i * 0.15,
        times: [0, 0.5, 1],
      },
    }),
  };

  const buttonTextVariants = {
    initial: { opacity: 1, x: 0 },
    processing: { opacity: 1, x: 10, transition: { duration: 0.3 } },
  };

  const buttonSpinnerVariants = {
    initial: { opacity: 0, scale: 0, x: 0 },
    processing: { opacity: 1, scale: 1, x: -30, transition: { duration: 0.3 } },
  };

  const arrowVariants = {
    initial: { x: 0, scale: 1, rotate: 0 },
    hover: {
      x: [0, 10, 0],
      scale: [1, 1.2, 1],
      rotate: [0, 15, 0],
      transition: { duration: 0.5, repeat: Infinity, ease: 'easeInOut' },
    },
  };

  const bubbleVariants = {
    animate: (i) => ({
      y: ['0%', '-150%'],
      x: [0, Math.random() * 20 - 10],
      scale: [0.8, 1.2, 0.8],
      opacity: [0.3, 0.8, 0.3],
      rotate: [0, 15, 0],
      transition: {
        duration: Math.random() * 6 + 4,
        ease: 'easeInOut',
        delay: Math.random() * 2,
      },
    }),
  };

  const capIconVariants = {
    animate: {
      rotate: [0, 10, -10, 0],
      scale: [1, 1.1, 1],
      transition: {
        duration: 3,
        repeat: Infinity,
        ease: 'easeInOut',
      },
    },
  };

  const textVariants = {
    initial: { y: 30, opacity: 0 },
    animate: (i) => ({
      y: 0,
      opacity: 1,
      transition: { duration: 0.5, delay: i * 0.15, ease: 'easeOut' },
    }),
  };

  const inputVariants = {
    initial: { boxShadow: '0 0 0px rgba(139, 92, 246, 0)', scale: 1 },
    focus: { boxShadow: '0 0 20px rgba(139, 92, 246, 0.5)', scale: 1.02, transition: { duration: 0.3 } },
  };

  const buttonVariants = {
    hover: { boxShadow: '0 0 25px rgba(139, 92, 246, 0.7)', scale: 1.05, transition: { duration: 0.3 } },
    tap: { scale: 0.95, transition: { duration: 0.2 } },
  };

  return (
    <div className="relative flex flex-col items-center overflow-hidden h-screen" style={{
      backgroundImage: 'url(/bg.png)',
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
      backgroundAttachment: 'fixed'
    }}>
      {/* Black overlay for better text readability */}
      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap');
          html, body {
            background: transparent !important;
            height: 100%;
            margin: 0;
            overflow-x: hidden;
            font-family: 'Poppins', sans-serif;
          }
          .card {
            background: rgba(255, 255, 255, 0.95);
            border: 1px solid rgba(221, 214, 254, 0.3);
            border-radius: 20px;
            backdrop-filter: blur(25px);
            box-shadow: 0 15px 60px rgba(139, 92, 246, 0.25);
            overflow: hidden;
            height: 500px;
            width: 900px;
            display: flex;
            flex-direction: row;
          }
          .left-panel {
            background: linear-gradient(135deg, #7C3AED 0%, #4C1D95 100%);
            color: white;
            position: relative;
            overflow: hidden;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            text-align: center;
            min-height: 0;
            flex: 1;
            padding: 3rem;
            border-right: 1px solid rgba(221, 214, 254, 0.3);
          }
          .right-panel {
            background: #FFFFFF;
            display: flex;
            flex-direction: column;
            justify-content: flex-start;
            position: relative;
            padding: 2rem 3rem;
            min-height: 0;
            flex: 1;
            overflow: hidden;
            gap: 1rem;
          }
          .input-container {
            position: relative;
            width: 100%;
            display: flex;
            flex-direction: column;
          }
          .input-error-text {
            font-size: 13px;
            font-weight: 600;
            color: #DC2626;
            pointer-events: none;
            margin-bottom: 8px;
            display: flex;
            align-items: center;
            gap: 6px;
            height: 20px;
            overflow: hidden;
          }
          .input-error-placeholder {
            height: 20px;
            margin-bottom: 8px;
          }
          .input {
            transition: all 0.3s ease;
            background: #FFFFFF;
            border: 2px solid #C4B5FD;
            border-radius: 14px;
            padding: 12px 16px 12px 48px;
            font-size: 16px;
            font-weight: 500;
            color: #1F2937;
            z-index: 1;
            position: relative;
            box-shadow: 0 3px 10px rgba(139, 92, 246, 0.15);
            width: 100%;
            box-sizing: border-box;
          }
          .input:focus {
            border-color: #7C3AED;
            background: #FFFFFF;
            outline: none;
            box-shadow: 0 0 15px rgba(139, 92, 246, 0.4);
          }
          .input.error {
            border-color: #DC2626;
            background: #FEF2F2;
            box-shadow: 0 0 15px rgba(220, 38, 38, 0.3);
          }
          .input.error:focus {
            border-color: #DC2626;
            box-shadow: 0 0 20px rgba(220, 38, 38, 0.5);
          }
          .input.success {
            border-color: #10B981;
            background: #F0FDF4;
            box-shadow: 0 0 15px rgba(16, 185, 129, 0.3);
          }
          .input.success:focus {
            border-color: #10B981;
            box-shadow: 0 0 20px rgba(16, 185, 129, 0.5);
          }
          .input-icon {
            z-index: 2;
            position: absolute;
            left: 16px;
            top: 50%;
            transform: translateY(-50%);
            display: flex;
            align-items: center;
            justify-content: center;
            pointer-events: none;
          }
          .button {
            background: linear-gradient(90deg, #7C3AED, #4C1D95);
            border-radius: 14px;
            font-weight: 600;
            font-size: 18px;
            position: relative;
            overflow: hidden;
            transition: all 0.3s ease;
            z-index: 1;
            height: 48px;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .button::before {
            content: '';
            position: absolute;
            top: 0;
            left: -100%;
            width: 100%;
            height: 100%;
            background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.4), transparent);
            transition: 0.5s;
            z-index: -1;
          }
          .button:hover::before {
            left: 100%;
          }
          .suggestion-item {
            padding: 12px 18px;
            position: relative;
            cursor: pointer;
            transition: all 0.2s ease;
            font-weight: 500;
            color: #1F2937;
            border-bottom: 1px solid rgba(221, 214, 254, 0.2);
            background: #FFFFFF;
            font-size: 14px;
            line-height: 1.5;
          }
          .suggestion-item:last-child {
            border-bottom: none;
          }
          .suggestion-item:hover, .suggestion-item.selected {
            background: linear-gradient(90deg, #EDE9FE 0%, #C4B5FD 100%);
            color: #4C1D95;
            transform: translateX(8px);
          }
          .progress-bar {
            background: linear-gradient(90deg, #7C3AED, #4C1D95);
            width: 100%;
            margin-bottom: 20px;
          }
          .glow-dot {
            position: absolute;
            background: rgba(139, 92, 246, 0.2);
            border-radius: 50%;
            filter: blur(12px);
          }
          .suggestions-container {
            background: #FFFFFF;
            border: 1px solid #A78BFA;
            border-radius: 14px;
            box-shadow: 0 6px 25px rgba(139, 92, 246, 0.25);
            backdrop-filter: blur(12px);
            max-height: 120px;
            overflow-y: auto;
            scrollbar-width: none;
            -ms-overflow-style: none;
            position: absolute;
            top: 100%;
            left: 0;
            right: 0;
            z-index: 10;
            margin-top: 8px;
          }
          .suggestions-container::-webkit-scrollbar {
            display: none;
          }
          .error-notification {
            background: #FEE2E2;
            color: #DC2626;
            padding: 10px 14px;
            border-radius: 10px;
            font-size: 13px;
            font-weight: 600;
            text-align: center;
            box-shadow: 0 3px 10px rgba(220, 38, 38, 0.25);
            margin-top: 6px;
            border-left: 4px solid #DC2626;
          }
          .background-animation {
            display: none;
          }
          .bubble-cap {
            position: absolute;
            border-radius: 50%;
            background: rgba(139, 92, 246, 0.2);
            display: flex;
            justify-content: center;
            align-items: center;
            box-shadow: 0 0 10px rgba(139, 92, 246, 0.3);
            overflow: hidden;
            z-index: 0;
            filter: drop-shadow(0 0 15px rgba(139, 92, 246, 0.2));
          }
          .bubble-cap::before {
            content: '';
            position: absolute;
            width: 50%;
            height: 50%;
            background: radial-gradient(circle, rgba(255, 255, 255, 0.2) 20%, transparent 60%);
            top: 10%;
            left: 10%;
            border-radius: 50%;
          }
          .cap-icon {
            color: #A78BFA;
            filter: drop-shadow(0 0 5px rgba(139, 92, 246, 0.3));
          }
          @keyframes float {
            0%, 100% { transform: translateY(0) translateX(0); }
            50% { transform: translateY(-80px) translateX(5px); }
          }
          .spinner-container {
            position: relative;
            width: 10px;
            height: 10px;
            display: flex;
            align-items: center;
            justify-content: center;
            margin-right: 10px;
            pointer-events: none;
          }
          .spinner-dot {
            position: absolute;
            width: 6px;
            height: 6px;
            border-radius: 50%;
            background: radial-gradient(circle, #A78BFA 0%, #FFFFFF 100%);
            box-shadow: 0 0 15px rgba(139, 92, 246, 1), 0 0 25px rgba(139, 92, 246, 0.9);
            filter: blur(1.5px);
          }
          .arrow-icon {
            filter: drop-shadow(0 0 5px rgba(255, 255, 255, 0.7));
            stroke-width: 2.5;
          }
        `}
      </style>
      <AnimatePresence>
        {isSplashVisible ? (
          <motion.div
            className="fixed inset-0 bg-white flex items-center justify-center z-50"
            variants={containerVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            style={{ height: '100vh', width: '100vw', top: 0, left: 0 }}
          >
            <motion.div
              className="relative z-10 flex flex-col items-center justify-center max-w-3xl w-full px-4"
              variants={containerVariants}
            >
              <motion.div
                className="relative w-64 h-64 flex items-center justify-center"
                animate={{ scale: [1, 1.05, 1], rotate: [0, 5, 0] }}
                transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
              >
                <svg className="absolute w-64 h-64" viewBox="0 0 100 100">
                  <motion.path
                    d="M 50,50 m -48,0 a 48,48 0 1,1 96,0 a 48,48 0 1,1 -96,0"
                    fill="none"
                    stroke="url(#arcGradient)"
                    strokeWidth="5"
                    strokeLinecap="round"
                    variants={arcVariants}
                    initial="initial"
                    animate="animate"
                  />
                  <defs>
                    <linearGradient id="arcGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" style={{ stopColor: '#7C3AED', stopOpacity: 1 }} />
                      <stop offset="100%" style={{ stopColor: '#4C1D95', stopOpacity: 1 }} />
                    </linearGradient>
                  </defs>
                </svg>
                <motion.div
                  className="absolute w-56 h-56 bg-white rounded-full"
                  animate={{
                    boxShadow: [
                      '0 0 15px rgba(139, 92, 246, 0.5)',
                      '0 0 35px rgba(139, 92, 246, 0.8)',
                      '0 0 15px rgba(139, 92, 246, 0.5)',
                    ],
                  }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                />
                {Array.from({ length: 8 }).map((_, i) => (
                  <motion.div
                    key={i}
                    className="absolute w-3 h-3 bg-blue-400 rounded-full"
                    variants={orbitDotVariants}
                    animate="animate"
                    custom={i}
                    style={{ filter: 'drop-shadow(0 0 8px rgba(139, 92, 246, 0.6))' }}
                  />
                ))}
                <motion.img
                  src={periyarLogo}
                  alt="Periyar University Logo"
                  className="w-40 h-40 rounded-full border-3 border-purple-200/60 relative z-10"
                  variants={logoVariants}
                  initial="initial"
                  animate={['animate', 'pulse']}
                  style={{ filter: 'drop-shadow(0 0 15px rgba(139, 92, 246, 0.7))' }}
                />
              </motion.div>
              <motion.div
                className="mt-5 flex flex-col items-center w-full"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
              >
                <motion.h2
                  className="text-4xl font-extrabold text-gray-900 text-center"
                  style={{ fontFamily: "'Poppins', sans-serif", textShadow: '0 3px 6px rgba(0, 0, 0, 0.15)' }}
                  variants={textVariants}
                  initial="initial"
                  animate="animate"
                  custom={0}
                >
                  Alumni Association Department Portal
                </motion.h2>
                <motion.h3
                  className="mt-2 text-xl font-bold text-blue-600 flex items-center"
                  style={{ fontFamily: "'Poppins', sans-serif" }}
                  variants={textVariants}
                  initial="initial"
                  animate="animate"
                  custom={1}
                >
                  <AcademicCapIcon className="w-6 h-6 mr-2" /> Periyar University
                </motion.h3>
                <motion.p
                  className="mt-4 text-sm font-medium text-gray-600"
                  style={{ fontFamily: "'Poppins', sans-serif" }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3, delay: 0.5, repeat: Infinity, repeatType: 'reverse' }}
                >
                  {progress < 100 ? 'Initializing System...' : 'Welcome to the Portal!'}
                </motion.p>
              </motion.div>
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            className="flex items-center justify-center w-full h-full"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 50 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className="relative flex flex-col items-center justify-center w-full max-w-7xl"
            >
              <StepProgressBar className="progress-bar" />
              <div className="card w-full grid grid-cols-1 md:grid-cols-2">
                <div className="left-panel p-6 md:p-10">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.2 }}
                  >
                    <h2 className="text-3xl md:text-4xl font-bold mb-4 md:mb-5 tracking-tight">Department Access</h2>
                    <p className="text-sm md:text-base opacity-85 leading-relaxed mb-4 md:mb-5">
                      Enter your Department ID to unlock the Alumni Portal and reconnect with your academic legacy.
                    </p>
                    <p className="text-xs md:text-sm opacity-85 mb-6 md:mb-10">Periyar University Alumni Network</p>
                    <motion.div
                      className="flex justify-center"
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1, rotate: [0, 360] }}
                      transition={{ duration: 1, delay: 0.4, rotate: { duration: 1 } }}
                    >
                      <BuildingLibraryIcon className="w-20 md:w-28 h-20 md:h-28 text-blue-300" />
                    </motion.div>
                  </motion.div>
                  <motion.div
                    className="glow-dot w-16 md:w-24 h-16 md:h-24 top-8 md:top-12 left-8 md:left-12"
                    animate={{ scale: [1, 1.3, 1], opacity: [0.3, 0.9, 0.3] }}
                    transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
                  />
                  <motion.div
                    className="glow-dot w-12 md:w-20 h-12 md:h-20 bottom-8 md:bottom-12 right-8 md:right-12"
                    animate={{ scale: [1, 1.3, 1], opacity: [0.3, 0.9, 0.3] }}
                    transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                  />
                </div>
                <div className="right-panel p-6 md:p-10">
                  <motion.img
                    src={periyarLogo}
                    alt="Periyar University Logo"
                    className="w-28 md:w-32 h-28 md:h-32 rounded-full mx-auto mb-3 md:mb-4"
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.3 }}
                  />
                  <motion.div className="flex flex-col flex-grow w-full gap-2 md:gap-3">
                    <div className="input-container mb-1 md:mb-2">
                      {(error || suggestionError) ? (
                        <motion.div
                          className="input-error-text"
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          transition={{ duration: 0.2 }}
                        >
                          <span>⚠️</span>
                          <span>{error || suggestionError}</span>
                        </motion.div>
                      ) : (
                        <div className="input-error-placeholder"></div>
                      )}
                      <div style={{ position: 'relative' }}>
                        <motion.div 
                          className={`input-icon ${error || suggestionError ? 'text-red-600' : departmentId && !error && !suggestionError ? 'text-green-600' : 'text-purple-600'}`}
                          whileHover={{ scale: 1.3, rotate: 360 }} 
                          transition={{ duration: 0.3 }}
                        >
                          <IdentificationIcon className="w-5 md:w-7 h-5 md:h-7" />
                        </motion.div>
                        <motion.input
                          ref={inputRef}
                          type="text"
                          value={departmentId}
                          onChange={handleInputChange}
                          onKeyDown={handleKeyDown}
                          placeholder={error || suggestionError ? '' : "Enter Department ID"}
                          className={`w-full input ${error || suggestionError ? 'error' : departmentId && !error && !suggestionError ? 'success' : ''}`}
                          style={{ fontFamily: "'Poppins', sans-serif" }}
                          variants={inputVariants}
                          initial="initial"
                          whileFocus="focus"
                        />
                      </div>
                      <AnimatePresence>
                        {!error && !suggestionError && suggestions.length > 0 && (
                          <motion.ul
                            initial={{ opacity: 0, y: -10, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -10, scale: 0.95 }}
                            transition={{ duration: 0.15, ease: 'easeOut' }}
                            className="suggestions-container"
                          >
                            {suggestions.map((suggestion, index) => (
                              <motion.li
                                key={suggestion}
                                className={`suggestion-item ${index === selectedSuggestionIndex ? 'selected' : ''}`}
                                style={{ fontFamily: "'Poppins', sans-serif" }}
                                onClick={() => handleSuggestionClick(suggestion)}
                                whileHover={{ translateX: 8 }}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ duration: 0.1 }}
                              >
                                {suggestion}
                              </motion.li>
                            ))}
                          </motion.ul>
                        )}
                      </AnimatePresence>
                    </div>
                    {departmentName && (
                      <div className="input-container mb-1 md:mb-2">
                        <motion.div className="input-icon text-purple-600">
                          <AcademicCapIcon className="w-5 md:w-7 h-5 md:h-7" />
                        </motion.div>
                        <motion.input
                          type="text"
                          value={departmentName}
                          readOnly
                          className="w-full input"
                          style={{ fontFamily: "'Poppins', sans-serif" }}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ duration: 0.3 }}
                        />
                      </div>
                    )}
                    <AnimatePresence>
                      {error && (
                        <motion.div
                          className="text-red-600 mb-2 md:mb-3 text-center text-xs md:text-sm font-semibold"
                          style={{ fontFamily: "'Poppins', sans-serif" }}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 10 }}
                          transition={{ duration: 0.2 }}
                        >
                          ⚠️ {error}
                        </motion.div>
                      )}
                    </AnimatePresence>
                    <div className="relative mt-auto">
                      <motion.button
                        type="button"
                        onClick={handleSubmit}
                        className="w-full py-2 md:py-3 button text-white flex items-center justify-center relative mt-auto"
                        style={{ fontFamily: "'Poppins', sans-serif" }}
                        variants={buttonVariants}
                        whileHover="hover"
                        whileTap="tap"
                      >
                        <AnimatePresence>
                          <motion.span
  className="relative z-10 flex items-center justify-center gap-2" // Centered with small spacing
  variants={buttonTextVariants}
  initial="initial"
  animate={isButtonClicked ? 'processing' : 'initial'}
>
  {isButtonClicked ? (
    <div className="flex items-center gap-1">
      <span className="text-white text-sm md:text-base">Processing...</span>
      <div className="ml-[2px]" style={{ transform: "scale(0.6)"}}>
        <Atom color="#ffffff" size="small" text="" textColor="" />
      </div>
    </div>
  ) : (
    <>
      <span className="text-white text-sm md:text-base">Proceed</span>
      <motion.div
        className="ml-2 md:ml-3 arrow-icon"
        variants={arrowVariants}
        initial="initial"
        whileHover="hover"
      >
        <ArrowRightIcon className="w-5 md:w-6 h-5 md:h-6" />
      </motion.div>
    </>
  )}
</motion.span>

                        </AnimatePresence>
                      </motion.button>
                    </div>
                  </motion.div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default DepartmentIdForm;