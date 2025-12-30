import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { Atom } from 'react-loading-indicators';
import periyarLogo from '../assets/Logo.png';
import StepProgressBar from './StepProgressBar';
import { AcademicCapIcon, EnvelopeIcon, ArrowRightIcon, ShieldCheckIcon, ArrowLeftIcon } from '@heroicons/react/24/outline';

function OTPVerification() {
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isButtonClicked, setIsButtonClicked] = useState(false);
  const { state } = useLocation();
  const navigate = useNavigate();

  // Ensure state is valid
  if (!state?.email || !state?.departmentId || !state?.departmentName) {
    return (
      <motion.div
        className="container mt-10 text-center"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <p className="text-red-500 font-semibold">Invalid navigation state. Please start over.</p>
      </motion.div>
    );
  }

  const handleSendOtp = async (e, retries = 2) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    setIsButtonClicked(true);
    setTimeout(() => setIsButtonClicked(false), 1500);

    try {
      const response = await axios.post('http://localhost:8000/api/send-otp/', {
        email: state.email,
        department_id: state.departmentId,
        department_name: state.departmentName,
      }, { 
        withCredentials: true,
        headers: { 'Content-Type': 'application/json' }
      });

      if (response.data.status === 'success') {
        setOtpSent(true);
        setError('');
      } else {
        setError(response.data.message || 'Failed to send OTP');
      }
    } catch (err) {
      console.error('Error sending OTP:', err.response?.data || err.message);
      if (retries > 0 && err.message.includes('Network Error')) {
        return handleSendOtp(e, retries - 1);
      }
      setError(err.response?.data?.message || `Failed to send OTP: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    setIsButtonClicked(true);
    setTimeout(() => setIsButtonClicked(false), 1500);

    const trimmedOtp = otp.trim();
    if (!trimmedOtp) {
      setError('Please enter the OTP');
      setIsLoading(false);
      return;
    }

    try {
      const response = await axios.post('http://localhost:8000/api/verify-otp/', 
        { otp: trimmedOtp },
        { 
          withCredentials: true,
          headers: { 'Content-Type': 'application/json' }
        }
      );

      if (response.data.status === 'success') {
        navigate('/set-password', { state });
      } else {
        setError(response.data.message || 'Invalid OTP');
      }
    } catch (err) {
      console.error('Error verifying OTP:', err.response?.data || err.message);
      setError(err.response?.data?.message || 'An error occurred while verifying OTP');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    navigate('/', { state: { departmentId: state.departmentId } });
  };

  const containerVariants = {
    initial: { scale: 0.95, opacity: 0 },
    animate: { scale: 1, opacity: 1, transition: { duration: 0.6, ease: 'easeOut' } },
  };

  const buttonOrbitVariants = {
    animate: (i) => ({
      rotate: 360,
      x: Math.cos((i * Math.PI) / 3) * 40,
      y: Math.sin((i * Math.PI) / 3) * 40,
      opacity: [0, 1, 0],
      scale: [0.5, 1.2, 0.5],
      transition: { duration: 1.5, ease: 'easeOut' },
    }),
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

  return (
    <div className="relative flex flex-col items-center overflow-hidden h-screen" style={{
      backgroundImage: 'url(/bg.png)',
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
      backgroundAttachment: 'fixed'
    }}>
      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap');
          html, body { height: 100%; margin: 0; overflow-x: hidden; font-family: 'Poppins', sans-serif; background: transparent !important;}
          .card {
            background: rgba(255, 255, 255, 0.95);
            border: 1px solid rgba(221, 214, 254, 0.3);
            border-radius: 20px;
            backdrop-filter: blur(25px);
            box-shadow: 0 15px 60px rgba(139, 92, 246, 0.25);
            overflow: hidden;
            height: auto;
            max-height: calc(100vh - 48px);
            min-height: auto;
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
          }
          .right-panel {
            background: rgba(255, 255, 255, 0.98);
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
          .input {
            transition: all 0.3s ease;
            background: #FFFFFF;
            border: 1px solid #C4B5FD;
            border-radius: 14px;
            padding: 16px 16px 16px 52px;
            font-size: 16px;
            font-weight: 500;
            color: #1F2937;
            z-index: 1;
            position: relative;
            box-shadow: 0 3px 10px rgba(139, 92, 246, 0.15);
          }
          .input:focus {
            border-color: #7C3AED;
            background: #FFFFFF;
            outline: none;
            box-shadow: 0  Ascending order
            0 0 15px rgba(139, 92, 246, 0.4);
          }
          .input-icon {
            z-index: 2;
            position: absolute;
            left: 16px;
            top: 30%;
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
          .back-button {
            background: linear-gradient(90deg, #6B7280, #4B5563);
            border-radius: 14px;
            font-weight: 600;
            top:5px;
            font-size: 16px;
            position: relative;
            overflow: hidden;
            transition: all 0.3s ease;
            z-index: 1;
          }
          .back-button::before {
            content: '';
            position: absolute;
            top: 0;
            left: -100%;
            width: 100%;
            height: 100%;
            background: linear-gradient(90deg, transparent, transparent, rgba(255, 255, 255, 0.4), transparent);
            transition: 0.5s;
            z-index: -1;
          }
          .back-button:hover::before {
            left: 100%;
          }
          .progress-bar {
            background: linear-gradient(90deg, #7C3AED, #4C1D95);
            width: 100%;
            margin-bottom: 20px;
          }
          .glow-dot {
            position: absolute;
            background: rgba(255, 255, 255, 0.4);
            border-radius: 50%;
            filter: blur(12px);
          }
          .error-notification {
            background: #FEE2E2;
            color: #DC2626;
            padding: 10px 14px;
            border-radius: 10px;
            font-size: 14px;
            font-weight: 500;
            text-align: center;
            box-shadow: 0 3px 10px rgba(220, 38, 38, 0.25);
          }
          .background-animation {
            position: absolute;
            inset: 0;
            background: radial-gradient(circle at 50% 50%, rgba(124, 58, 237, 0.15), rgba(255, 255, 255, 0.05));
            animation: pulseGradient 10s infinite ease-in-out;
          }
          @keyframes pulseGradient {
            0%, 100% { transform: scale(1); opacity: 0.8; }
            50% { transform: scale(1.1); opacity: 1; }
          }
          .bubble-cap {
            position: absolute;
            border-radius: 50%;
            background: rgba(139, 92, 246, 0.4);
            display: flex;
            justify-content: center;
            align-items: center;
            box-shadow: 0 0 10px rgba(139, 92, 246, 0.6);
            overflow: hidden;
            z-index: 0;
            filter: drop-shadow(0 0 15px rgba(139, 92, 246, 0.3));
          }
          .bubble-cap::before {
            content: '';
            position: absolute;
            width: 50%;
            height: 50%;
            background: radial-gradient(circle, rgba(255, 255, 255, 0.3) 20%, transparent 60%);
            top: 10%;
            left: 10%;
            border-radius: 50%;
          }
          .cap-icon {
            color: #ffffff;
            filter: drop-shadow(0 0 5px rgba(255, 255, 255, 0.5));
          }
          .arrow-icon {
            filter: drop-shadow(0 0 5px rgba(255, 255, 255, 0.7));
            stroke-width: 2.5;
          }
        `}
      </style>
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-10">
       
      </div>
      <motion.div
        className="flex items-center justify-center w-full h-full relative z-20"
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
                <h2 className="text-3xl md:text-4xl font-bold mb-4 md:mb-5 tracking-tight">OTP Verification</h2>
                <p className="text-sm md:text-base opacity-85 leading-relaxed mb-4 md:mb-5">
                  Verify your identity by entering the OTP sent to your department email to proceed.
                </p>
                <p className="text-xs md:text-sm opacity-85 mb-6 md:mb-10">Periyar University Alumni Network</p>
                <motion.div
                  className="flex justify-center"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1, rotate: [0, 360] }}
                  transition={{ duration: 1, delay: 0.4, rotate: { duration: 1 } }}
                >
                  <ShieldCheckIcon className="w-20 md:w-28 h-20 md:h-28 text-blue-300" />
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
            <div className="right-panel p-6 md:p-10 relative">
              <motion.div className="absolute top-4 left-4">
                <motion.button
                  type="button"
                  onClick={handleBack}
                  className="back-button text-white py-2 px-4 flex items-center justify-center"
                  style={{ fontFamily: "'Poppins', sans-serif" }}
                  variants={buttonVariants}
                  whileHover="hover"
                  whileTap="tap"
                >
                  <ArrowLeftIcon className="w-5 h-5 mr-2" />
                  Back
                </motion.button>
              </motion.div>
              <motion.img
                src={periyarLogo}
                alt="Periyar University Logo"
                className="w-28 md:w-32 h-28 md:h-32 rounded-full mx-auto mb-2 md:mb-3"
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.3 }}
              />
              <motion.form onSubmit={otpSent ? handleVerifyOtp : handleSendOtp} className="flex flex-col flex-grow w-full gap-2 md:gap-3">
                <div className="mb-1 md:mb-2 relative">
                  <motion.div className="input-icon text-purple-600" whileHover={{ scale: 1.3, rotate: 360 }} transition={{ duration: 0.3 }}>
                    <EnvelopeIcon className="w-5 md:w-7 h-5 md:h-7" />
                  </motion.div>
                  <motion.input
                    type="text"
                    value={state.email}
                    readOnly
                    className="w-full input"
                    placeholder="Department Email"
                    style={{ fontFamily: "'Poppins', sans-serif" }}
                    variants={inputVariants}
                    initial="initial"
                    whileFocus="focus"
                  />
                </div>
                {otpSent && (
                  <div className="mb-1 md:mb-2 relative">
                    <motion.div className="input-icon text-purple-600" whileHover={{ scale: 1.3, rotate: 360 }} transition={{ duration: 0.3 }}>
                      <AcademicCapIcon className="w-5 md:w-7 h-5 md:h-7" />
                    </motion.div>
                    <motion.input
                      type="text"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter' && otp.trim()) {
                          handleVerifyOtp(e);
                        }
                      }}
                      placeholder="Enter OTP"
                      className="w-full input"
                      style={{ fontFamily: "'Poppins', sans-serif" }}
                      variants={inputVariants}
                      initial="initial"
                      whileFocus="focus"
                    />
                  </div>
                )}
                <AnimatePresence>
                  {error && (
                    <motion.p
                      className="text-red-500 mb-2 md:mb-3 text-center text-xs md:text-sm font-semibold"
                      style={{ fontFamily: "'Poppins', sans-serif", textShadow: '0 1px 2px rgba(0, 0, 0, 0.05)' }}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      transition={{ duration: 0.2 }}
                    >
                      {error}
                    </motion.p>
                  )}
                </AnimatePresence>
                <div className="relative mt-auto">
                  <motion.button
                    type="submit"
                    className="w-full py-2 md:py-3 button text-white flex items-center justify-center relative"
                    style={{ fontFamily: "'Poppins', sans-serif" }}
                    variants={buttonVariants}
                    whileHover="hover"
                    whileTap="tap"
                    disabled={isLoading}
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
                            <span className="text-white text-sm md:text-base">{otpSent ? 'Verify OTP' : 'Send OTP'}</span>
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
                    {isButtonClicked && (
                      <div className="absolute inset-0 pointer-events-none z-0">
                        {Array.from({ length: 6 }).map((_, i) => (
                          <motion.div
                            key={i}
                            className="absolute w-3 h-3 bg-blue-300 rounded-full"
                            variants={buttonOrbitVariants}
                            animate="animate"
                            custom={i}
                            style={{ filter: 'drop-shadow(0 0 6px rgba(139, 92, 246, 0.7))' }}
                          />
                        ))}
                      </div>
                    )}
                  </motion.button>
                </div>
              </motion.form>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}

export default OTPVerification;