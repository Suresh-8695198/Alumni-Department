// src/components/Login.jsx (full updated code; no changes, as auth is handled in App.jsx PrivateRoute)
import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { Atom } from 'react-loading-indicators';
import periyarLogo from '../assets/Logo.png';
import StepProgressBar from './StepProgressBar';
import { LockClosedIcon, ArrowRightIcon, KeyIcon, AcademicCapIcon, EyeIcon, EyeSlashIcon, EnvelopeIcon } from '@heroicons/react/24/outline';

const Bubble = ({ id, size, position, onPop }) => {
  const [isPopped, setIsPopped] = useState(false);

  const handleClick = (e) => {
    e.stopPropagation();
    if (!isPopped) {
      setIsPopped(true);
      onPop(id);
    }
  };

  const bubbleVariants = {
    initial: { scale: 1, opacity: 1 },
    pop: {
      scale: [1, 1.1, 0],
      opacity: [1, 0.7, 0],
      transition: { duration: 0.25, ease: 'easeOut' }
    },
  };

  const capVariants = {
    initial: { scale: 0.7, opacity: 0.6, y: 0, rotate: 0 },
    visible: {
      scale: 1.3,
      opacity: 1,
      y: -15,
      rotate: 360,
      transition: {
        duration: 0.7,
        ease: 'easeOut',
        type: 'spring',
        stiffness: 120,
        damping: 10
      },
    },
  };

  const particleVariants = {
    initial: { x: 0, y: 0, scale: 1, opacity: 1 },
    animate: (i) => ({
      x: Math.cos((i * Math.PI * 2) / 12) * (30 + Math.random() * 20),
      y: Math.sin((i * Math.PI * 2) / 12) * (30 + Math.random() * 20),
      scale: [1, 0.5, 0],
      opacity: [1, 0.5, 0],
      transition: { duration: 0.5, ease: 'easeOut', delay: Math.random() * 0.1 },
    }),
  };

  return (
    <div className="bubble-container" style={{ position: 'absolute', top: position.top, left: position.left, zIndex: 10 }}>
      <AnimatePresence>
        {!isPopped && (
          <motion.div
            className="bubble-cap"
            style={{
              width: size,
              height: size,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center'
            }}
            variants={bubbleVariants}
            initial="initial"
            exit="pop"
            onClick={handleClick}
            whileHover={{ scale: 1.05, boxShadow: '0 0 40px rgba(159, 122, 234, 0.9)' }}
          >
            <motion.div
              className="cap-icon"
              style={{
                width: '60%',
                height: '60%',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                zIndex: 11,
              }}
            >
              <AcademicCapIcon className="w-full h-full" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {isPopped && (
        <>
          {Array.from({ length: 12 }).map((_, i) => (
            <motion.div
              key={`particle-${i}`}
              className="pop-particles"
              variants={particleVariants}
              initial="initial"
              animate="animate"
              custom={i}
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                background: `hsl(${270 + i * 10}, 70%, 60%)`
              }}
            />
          ))}
          <motion.div
            className="cap-icon released"
            variants={capVariants}
            initial="initial"
            animate="visible"
            style={{
              width: size * 0.6,
              height: size * 0.6,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              zIndex: 12,
            }}
          >
            <AcademicCapIcon className="w-full h-full" />
          </motion.div>
        </>
      )}
    </div>
  );
};

const Toast = ({ message, type, onClose }) => {
  const toastVariants = {
    initial: { opacity: 0, y: 50, scale: 0.95 },
    animate: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.4, ease: 'easeOut' } },
    exit: { opacity: 0, y: 50, scale: 0.95, transition: { duration: 0.3, ease: 'easeIn' } },
  };

  return (
    <motion.div
      className={`toast ${type === 'success' ? 'toast-success' : 'toast-error'}`}
      variants={toastVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      onClick={onClose}
    >
      <div className="toast-content">
        <div className="toast-icon">
          {type === 'success' ? (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          )}
        </div>
        <p>{message}</p>
      </div>
    </motion.div>
  );
};

function Login() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isButtonClicked, setIsButtonClicked] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [toast, setToast] = useState(null);
  const { state } = useLocation();
  const navigate = useNavigate();
  const [bubbleStates, setBubbleStates] = useState({});
  const [email, setEmail] = useState(state?.email || '');

  useEffect(() => {
    document.documentElement.style.background = '#FFFFFF !important';
    document.body.style.background = '#FFFFFF !important';
    document.documentElement.style.height = '100%';
    document.body.style.height = '100%';
    document.body.style.margin = '0';
    document.documentElement.style.overflow = 'auto';
    document.body.style.overflow = 'auto';

    return () => {
      document.documentElement.style.background = '';
      document.body.style.background = '';
      document.documentElement.style.overflow = 'auto';
      document.body.style.overflow = 'auto';
    };
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        setToast(null);
      }, 3000); // Auto-dismiss after 3 seconds
      return () => clearTimeout(timer);
    }
  }, [toast]);

  useEffect(() => {
    if (!state || !state.departmentId) {
      navigate('/', { replace: true });
    }
  }, [state, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsButtonClicked(true);

    try {
      const response = await axios.post('http://localhost:8000/api/login/', {
        department_id: state?.departmentId,
        password,
      });
      setIsButtonClicked(false); // Reset after response
      if (response.data.status === 'success') {
        setToast({ message: 'Login successful! Redirecting...', type: 'success' });
        setTimeout(() => {
          navigate('/dashboard', { state: response.data });
        }, 2000);
      } else {
        setError(response.data.message || 'Invalid credentials');
        setToast({ message: response.data.message || 'Invalid credentials', type: 'error' });
      }
    } catch (err) {
      setIsButtonClicked(false); // Reset after error
      console.error('Error:', err.response?.data || err.message);
      const errorMessage = err.response?.data?.message || 'Failed to connect to server';
      setError(errorMessage);
      setToast({ message: errorMessage, type: 'error' });
    }
  };

  const handleBubblePop = (bubbleId) => {
    setBubbleStates((prev) => ({
      ...prev,
      [bubbleId]: { popped: true },
    }));
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const handleToastClose = () => {
    setToast(null);
  };

  const containerVariants = {
    initial: { scale: 0.95, opacity: 0 },
    animate: { scale: 1, opacity: 1, transition: { duration: 0.6, ease: 'easeOut' } },
  };

  const inputVariants = {
    initial: { boxShadow: '0 0 0px rgba(124, 58, 237, 0)', scale: 1 },
    focus: { boxShadow: '0 0 20px rgba(124, 58, 237, 0.5)', scale: 1.02, transition: { duration: 0.3 } },
    error: {
      boxShadow: '0 0 15px rgba(220, 38, 38, 0.5)',
      borderColor: '#DC2626',
      x: [-5, 5, -5, 0],
      transition: { x: { repeat: 1, duration: 0.3 }, boxShadow: { duration: 0.3 }, borderColor: { duration: 0.3 } },
    },
  };

  const buttonVariants = {
    hover: { boxShadow: '0 0 25px rgba(124, 58, 237, 0.7)', scale: 1.05, transition: { duration: 0.3 } },
    tap: { scale: 0.95, transition: { duration: 0.2 } },
  };

  const buttonOrbitVariants = {
    animate: (i) => ({
      rotate: 360,
      x: Math.cos((i * Math.PI) / 3) * 40,
      y: Math.sin((i * Math.PI) / 3) * 40,
      opacity: [0, 0.8, 0],
      scale: [0.5, 1.2, 0.5],
      transition: { duration: 1.5, ease: 'easeOut' },
    }),
  };

  const buttonTextVariants = {
    initial: { opacity: 1, x: 0 },
    processing: { opacity: 1, x: 10, transition: { duration: 0.3 } },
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

  const eyeVariants = {
    initial: { scale: 1, rotate: 0 },
    hover: { scale: 1.2, rotate: 10, transition: { duration: 0.2 } },
    tap: { scale: 0.9, transition: { duration: 0.1 } },
  };

  const sparkleVariants = {
    animate: (i) => ({
      x: [0, Math.random() * 20 - 10],
      y: [0, Math.random() * 20 - 10],
      scale: [0, 1.5, 0],
      opacity: [0, 0.6, 0],
      rotate: [0, 360],
      transition: {
        duration: Math.random() * 2 + 1,
        repeat: Infinity,
        ease: 'easeInOut',
        delay: Math.random() * 1,
      },
    }),
  };

  const cardVariants = {
    initial: { scale: 0.95, opacity: 0 },
    animate: { scale: 1, opacity: 1, transition: { duration: 0.6, ease: 'easeOut' } },
  };

  const bubbles = [
    { id: 'bubble-1', size: 80, position: { top: '20%', left: '10%' } },
    { id: 'bubble-2', size: 100, position: { top: '70%', left: '80%' } },
  ];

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
            height: 100%;
            margin: 0;
            overflow-x: hidden;
            font-family: 'Poppins', sans-serif;
            background: transparent !important;
          }
          .root-container {
            background: transparent !important;
            min-height: 100vh;
            width: 100%;
          }
          .card {
            background: rgba(255, 255, 255, 0.9);
            border: 2px solid rgba(124, 58, 237, 0.3);
            border-radius: 24px;
            backdrop-filter: blur(30px);
            box-shadow: 0 20px 80px rgba(124, 58, 237, 0.2), inset 0 0 20px rgba(255, 255, 255, 0.3);
            overflow: hidden;
            max-height: 90vh;
            height: auto;
            min-height: 500px;
            width: 950px;
            position: relative;
            transition: transform 0.3s ease;
            z-index: 5;
          }
          .card::before {
            content: '';
            position: absolute;
            inset: -2px;
            border-radius: 24px;
            background: linear-gradient(45deg, #7C3AED, #4C1D95, #7C3AED);
            opacity: 0.5;
            filter: blur(15px);
            z-index: -1;
            animation: glowBorder 3s infinite ease-in-out;
          }
          @keyframes glowBorder {
            0%, 100% { opacity: 0.5; transform: scale(1); }
            50% { opacity: 0.8; transform: scale(1.02); }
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
            padding: 2.5rem;
            border-right: 1px solid rgba(255, 255, 255, 0.1);
          }
          .right-panel {
            background: rgba(255, 255, 255, 0.95);
            display: flex;
            flex-direction: column;
            justify-content: center;
            position: relative;
            padding: 2.5rem;
            min-height: 0;
            flex: 1;
          }
          .input-container {
            position: relative;
            width: 100%;
          }
          .input {
            transition: all 0.3s ease;
            background: #F9FAFB;
            border: 1px solid #C4B5FD;
            border-radius: 16px;
            padding: 14px 50px 14px 48px;
            font-size: 15px;
            font-weight: 500;
            color: #1F2937;
            z-index: 1;
            position: relative;
            box-shadow: 0 4px 12px rgba(124, 58, 237, 0.1);
            width: 100%;
            box-sizing: border-box;
          }
          .input:focus {
            border-color: #7C3AED;
            background: #FFFFFF;
            outline: none;
            box-shadow: 0 0 20px rgba(124, 58, 237, 0.4);
          }
          .input.error {
            border-color: #DC2626;
            box-shadow: 0 0 15px rgba(220, 38, 38, 0.5);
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
          .eye-button {
            position: absolute;
            right: 12px;
            top: 20%;
            transform: translateY(-50%);
            cursor: pointer;
            color: #7C3AED;
            background: rgba(255, 255, 255, 0.9);
            border-radius: 50%;
            padding: 5px;
            box-shadow: 0 2px 8px rgba(124, 58, 237, 0.3);
            transition: all 0.2s ease;
            z-index: 3;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .eye-button:hover {
            background: #7C3AED;
            color: #FFFFFF;
            box-shadow: 0 0 12px rgba(124, 58, 237, 0.6);
          }
          .button {
            background: linear-gradient(90deg, #7C3AED, #4C1D95);
            border-radius: 16px;
            font-weight: 600;
            font-size: 17px;
            position: relative;
            overflow: hidden;
            transition: all 0.3s ease;
            z-index: 1;
            box-shadow: 0 4px 15px rgba(124, 58, 237, 0.3);
            height: 50px;
            display: flex;
            align-items: center;
            justify-content: center;
            opacity: ${isButtonClicked ? 0.7 : 1};
            cursor: ${isButtonClicked ? 'not-allowed' : 'pointer'};
          }
          .button:disabled {
            opacity: 0.7;
            cursor: not-allowed;
          }
          .button::before {
            content: '';
            position: absolute;
            top: 0;
            left: -100%;
            width: 100%;
            height: 100%;
            background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.5), transparent);
            transition: 0.6s;
            z-index: -1;
          }
          .button:hover::before {
            left: 100%;
          }
          .toast {
            position: fixed;
            top: 30px;
            right: 30px;
            padding: 12px 20px;
            border-radius: 12px;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
            display: flex;
            align-items: center;
            z-index: 1000;
            font-family: 'Poppins', sans-serif;
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
            min-width: 200px;
            max-width: 300px;
          }
          .toast-success {
            background: linear-gradient(90deg, #10B981, #059669);
            color: #FFFFFF;
          }
          .toast-error {
            background: linear-gradient(90deg, #EF4444, #B91C1C);
            color: #FFFFFF;
          }
          .toast-content {
            display: flex;
            align-items: center;
            gap: 10px;
          }
          .toast-icon {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 24px;
            height: 24px;
            border-radius: 50%;
            background: rgba(255, 255, 255, 0.2);
          }
          .toast-icon svg {
            stroke-width: 2.5;
          }
          .bubble-container {
            position: absolute;
            z-index: 10;
            
          }
          .bubble-cap {
            border-radius: 50%;
            background: linear-gradient(145deg, #4C1D95, rgb(77, 12, 207));
            display: flex;
            justifyContent: center;
            alignItems: center;
            box-shadow: 0 0 30px rgba(159, 122, 234, 0.7), inset 0 0 20px rgba(255, 255, 255, 0.5);
            overflow: hidden;
            cursor: pointer;
          }
          .bubble-cap::before {
            content: '';
            position: absolute;
            width: 80%;
            height: 80%;
            background: radial-gradient(circle at 20% 20%, rgba(186, 156, 255, 0.6) 10%, transparent 50%);
            border-radius: 50%;
            z-index: 1;
          }
          .bubble-cap::after {
            content: '';
            position: absolute;
            width: 100%;
            height: 100%;
            background: radial-gradient(circle at 80% 80%, rgba(255, 255, 255, 0.4) 8%, transparent 40%);
            border-radius: 50%;
            z-index: 1;
          }
          .cap-icon {
            color: rgb(252, 252, 252);
            filter: drop-shadow(0 0 12px rgba(66, 153, 225, 0.7));
          }
          .cap-icon.released {
            color: #4299E1;
            filter: drop-shadow(0 0 20px rgba(66, 153, 225, 0.9));
            animation: glowPulse 1.5s infinite ease-in-out;
          }
          @keyframes glowPulse {
            0%, 100% { filter: drop-shadow(0 0 15px rgba(66, 153, 225, 0.7)); }
            50% { filter: drop-shadow(0 0 25px rgba(66, 153, 225, 1)); }
          }
          .sparkle {
            position: absolute;
            width: 6px;
            height: 6px;
            background: rgba(255, 255, 255, 0.8);
            border-radius: 50%;
            filter: blur(2.5px);
            pointer-events: none;
          }
          .glow-dot {
            position: absolute;
            background: rgba(255, 255, 255, 0.4);
            border-radius: 50%;
            filter: blur(15px);
          }
          .pop-particles {
            position: absolute;
            width: 6px;
            height: 6px;
            border-radius: 50%;
            filter: blur(1.5px);
            pointer-events: none;
          }
          .arrow-icon {
            filter: drop-shadow(0 0 5px rgba(255, 255, 255, 0.7));
            stroke-width: 2.5;
          }
        `}
      </style>
      <div className="absolute inset-0 overflow-hidden">
        {bubbles.map((bubble) => (
          <Bubble
            key={bubble.id}
            id={bubble.id}
            size={bubble.size}
            position={bubble.position}
            onPop={handleBubblePop}
          />
        ))}
        {Array.from({ length: 10 }).map((_, i) => (
          <motion.div
            key={`sparkle-${i}`}
            className="sparkle"
            style={{
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
            }}
            custom={i}
            variants={sparkleVariants}
            animate="animate"
          />
        ))}
      </div>
      <AnimatePresence>
        {toast && (
          <Toast
            key={toast.message}
            message={toast.message}
            type={toast.type}
            onClose={handleToastClose}
          />
        )}
      </AnimatePresence>
      <motion.div
        className="flex items-center justify-center w-full h-screen root-container"
        variants={containerVariants}
        initial="initial"
        animate="animate"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 50 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="relative flex flex-col items-center justify-center w-full max-w-7xl"
        >
          <StepProgressBar className="progress-bar" />
          <motion.div
            className="card w-full grid grid-cols-1 md:grid-cols-2"
            variants={cardVariants}
            animate="animate"
          >
            <div className="left-panel p-6 md:p-8">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
              >
                <h2 className="text-2xl md:text-3xl font-bold mb-3 md:mb-4 tracking-tight">Unlock Access</h2>
                <p className="text-xs md:text-sm opacity-85 leading-relaxed mb-3 md:mb-4">
                  Enter your credentials to dive into the Alumni Portal and connect with your community.
                </p>
                <p className="text-xs opacity-85 mb-4 md:mb-6">Periyar University Secure Network</p>
                <motion.div
                  className="flex justify-center"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1, rotate: [0, 360] }}
                  transition={{ duration: 1, delay: 0.4, rotate: { duration: 1.5 } }}
                >
                  <KeyIcon className="w-16 md:w-24 h-16 md:h-24 text-purple-200" />
                </motion.div>
              </motion.div>
              <motion.div
                className="glow-dot w-12 md:w-20 h-12 md:h-20 top-6 md:top-10 left-6 md:left-10"
                animate={{ scale: [1, 1.4, 1], opacity: [0.3, 1, 0.3] }}
                transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
              />
              <motion.div
                className="glow-dot w-10 md:w-16 h-10 md:h-16 bottom-6 md:bottom-10 right-6 md:right-10"
                animate={{ scale: [1, 1.4, 1], opacity: [0.3, 1, 0.3] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              />
            </div>
            <div className="right-panel p-6 md:p-8">
              <motion.img
                src={periyarLogo}
                alt="Periyar University Logo"
                className="w-24 md:w-24 h-24 md:h-24 rounded-full mx-auto mb-3 md:mb-4"
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.3 }}
              />
              <motion.div>
                <div className="mb-4 md:mb-6 input-container">
                  <motion.div className="input-icon text-purple-600" whileHover={{ scale: 1.3, rotate: 360 }} transition={{ duration: 0.3 }}>
                    <LockClosedIcon className="w-4 md:w-6 h-4 md:h-6" />
                  </motion.div>
                  <motion.input
                    type="text"
                    value={state?.departmentId || ''}
                    readOnly
                    className="w-full input"
                    placeholder="Department ID"
                    style={{ fontFamily: "'Poppins', sans-serif" }}
                    variants={inputVariants}
                    initial="initial"
                  />
                </div>
                <div className="mb-4 md:mb-6 input-container">
                  <motion.div className="input-icon text-purple-600" whileHover={{ scale: 1.3, rotate: 360 }} transition={{ duration: 0.3 }}>
                    <EnvelopeIcon className="w-4 md:w-6 h-4 md:h-6" />
                  </motion.div>
                  <motion.input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Department Email"
                    className="w-full input"
                    style={{ fontFamily: "'Poppins', sans-serif" }}
                    variants={inputVariants}
                    initial="initial"
                  />
                </div>
                <div className="mb-4 md:mb-6 input-container">
                  <motion.div className="input-icon text-purple-600" whileHover={{ scale: 1.3, rotate: 360 }} transition={{ duration: 0.3 }}>
                    <LockClosedIcon className="w-4 md:w-6 h-4 md:h-6" />
                  </motion.div>
                  <motion.input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && password) {
                        handleSubmit(e);
                      }
                    }}
                    placeholder="Enter Password"
                    className={`w-full input ${error ? 'error' : ''}`}
                    style={{ fontFamily: "'Poppins', sans-serif" }}
                    variants={inputVariants}
                    initial="initial"
                    animate={error ? 'error' : 'initial'}
                    whileFocus="focus"
                  />
                  <motion.div
                    className="eye-button"
                    onClick={togglePasswordVisibility}
                    variants={eyeVariants}
                    initial="initial"
                    whileHover="hover"
                    whileTap="tap"
                  >
                    {showPassword ? (
                      <EyeSlashIcon className="w-5 h-5" />
                    ) : (
                      <EyeIcon className="w-5 h-5" />
                    )}
                  </motion.div>
                </div>
                <div className="relative">
                  <motion.button
                    type="button"
                    onClick={handleSubmit}
                    disabled={isButtonClicked}
                    className="w-full py-2 md:py-3 button text-white flex items-center justify-center relative"
                    style={{ fontFamily: "'Poppins', sans-serif" }}
                    variants={buttonVariants}
                    whileHover={isButtonClicked ? {} : "hover"}
                    whileTap={isButtonClicked ? {} : "tap"}
                  >
                    <AnimatePresence>
                      <motion.span
                        className="relative z-10 flex items-center justify-center gap-2"
                        variants={buttonTextVariants}
                        initial="initial"
                        animate={isButtonClicked ? 'processing' : 'initial'}
                      >
                        {isButtonClicked ? (
                          <div className="flex items-center gap-1">
                            <span className="text-white text-sm md:text-base">Processing...</span>
                            <div className="ml-[2px]" style={{ transform: "scale(0.6)" }}>
                              <Atom color="#ffffff" size="small" text="" textColor="" />
                            </div>
                          </div>
                        ) : (
                          <>
                            <span className="text-white text-sm md:text-base">Login</span>
                            <motion.div
                              className="ml-2 md:ml-3 arrow-icon"
                              variants={arrowVariants}
                              initial="initial"
                              whileHover="hover"
                            >
                              <ArrowRightIcon className="w-4 md:w-6 h-4 md:h-6" />
                            </motion.div>
                          </>
                        )}
                      </motion.span>
                    </AnimatePresence>
                    {isButtonClicked && (
                      <div className="absolute inset-0 pointer-events-none z-0">
                        {Array.from({ length: 6 }).map((_, i) => (
                          <motion.div
                            key={i}
                            className="absolute w-2 h-2 bg-purple-300 rounded-full"
                            variants={buttonOrbitVariants}
                            animate="animate"
                            custom={i}
                            style={{ filter: 'drop-shadow(0 0 6px rgba(124, 58, 237, 0.7))' }}
                          />
                        ))}
                      </div>
                    )}
                  </motion.button>
                </div>
                <div className="text-right mt-2">
                  <button
                    type="button"
                    onClick={() => navigate('/forgot-password', { state: { email } })}
                    className="text-purple-600 hover:underline text-sm"
                    style={{ fontFamily: "'Poppins', sans-serif" }}
                  >
                    Forgot Password?
                  </button>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </motion.div>
      </motion.div>
    </div>
  );

  // Forgot Password Modal
  return (
    <>
      {showForgotPassword && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
          onClick={() => setShowForgotPassword(false)}
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            className="bg-white p-6 rounded-lg shadow-lg max-w-md w-full mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-xl font-bold mb-4">Forgot Password</h2>
            {forgotStep === 1 && (
              <div>
                <input
                  type="email"
                  value={email}
                  disabled
                  className="w-full p-2 border rounded mb-4"
                  placeholder="Department Email"
                />
                <button
                  onClick={async () => {
                    try {
                      await axios.post('http://localhost:8000/api/send-forgot-otp/', { email });
                      setForgotStep(2);
                      setToast({ message: 'OTP sent to your email', type: 'success' });
                    } catch (error) {
                      setToast({ message: error.response?.data?.message || 'Error sending OTP', type: 'error' });
                    }
                  }}
                  className="w-full bg-purple-600 text-white p-2 rounded"
                >
                  Send OTP
                </button>
              </div>
            )}
            {forgotStep === 2 && (
              <div>
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="w-full p-2 border rounded mb-4"
                  placeholder="Enter OTP"
                />
                <button
                  onClick={async () => {
                    try {
                      await axios.post('http://localhost:8000/api/verify-forgot-otp/', { otp });
                      setForgotStep(3);
                      setToast({ message: 'OTP verified', type: 'success' });
                    } catch (error) {
                      setToast({ message: 'Invalid OTP', type: 'error' });
                    }
                  }}
                  className="w-full bg-purple-600 text-white p-2 rounded"
                >
                  Verify OTP
                </button>
              </div>
            )}
            {forgotStep === 3 && (
              <div>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full p-2 border rounded mb-4"
                  placeholder="New Password"
                />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full p-2 border rounded mb-4"
                  placeholder="Re-enter Password"
                />
                <button
                  onClick={async () => {
                    if (newPassword !== confirmPassword) {
                      setToast({ message: 'Passwords do not match', type: 'error' });
                      return;
                    }
                    try {
                      await axios.post('http://localhost:8000/api/reset-password/', { password: newPassword });
                      setShowForgotPassword(false);
                      setForgotStep(1);
                      setOtp('');
                      setNewPassword('');
                      setConfirmPassword('');
                      setToast({ message: 'Password reset successfully', type: 'success' });
                    } catch (error) {
                      setToast({ message: 'Error resetting password', type: 'error' });
                    }
                  }}
                  className="w-full bg-purple-600 text-white p-2 rounded"
                >
                  OK
                </button>
              </div>
            )}
            <button
              onClick={() => {
                setShowForgotPassword(false);
                setForgotStep(1);
                setOtp('');
                setNewPassword('');
                setConfirmPassword('');
              }}
              className="mt-4 text-gray-600"
            >
              Cancel
            </button>
          </motion.div>
        </motion.div>
      )}
    </>
  );
}

export default Login;