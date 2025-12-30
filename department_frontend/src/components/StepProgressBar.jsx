import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

const steps = [
  { name: 'Department ID', path: '/', color: 'from-purple-600 to-indigo-900', labelColor: 'text-blue-400', percentage: 25 },
  { name: 'OTP Verification', path: '/otp-verification', color: 'from-purple-600 to-indigo-900', labelColor: 'text-blue-400', percentage: 50 },
  { name: 'Set Password', path: '/set-password', color: 'from-purple-600 to-indigo-900', labelColor: 'text-blue-400', percentage: 75 },
  { name: 'Login', path: '/login', color: 'from-purple-600 to-indigo-900', labelColor: 'text-blue-400', percentage: 100 },
];

function StepProgressBar() {
  const location = useLocation();
  const currentStep = steps.findIndex(step => step.path === location.pathname);

  const nodeVariants = {
    inactive: {
      scale: 0.8,
      opacity: 0.5,
      transition: { duration: 0.3, ease: 'easeOut' },
    },
    active: {
      scale: 1,
      opacity: 1,
      transition: { duration: 0.3, ease: 'easeOut' },
    },
    current: {
      scale: [1, 1.1, 1],
      opacity: 1,
      boxShadow: '0 0 10px rgba(124, 58, 237, 0.7)',
      transition: { duration: 0.5, ease: 'easeInOut', repeat: Infinity, repeatDelay: 1 },
    },
  };

  const labelVariants = {
    inactive: { y: 8, opacity: 0.6, transition: { duration: 0.3 } },
    active: { y: 0, opacity: 1, transition: { duration: 0.3 } },
    current: { y: 0, opacity: 1, scale: 1.1, transition: { duration: 0.3 } },
  };

  const percentageVariants = {
    inactive: { opacity: 0, transition: { duration: 0.3 } },
    active: { opacity: 1, transition: { duration: 0.3 } },
    current: { opacity: 1, scale: 1.1, transition: { duration: 0.3 } },
  };

  const segmentVariants = {
    active: {
      strokeDasharray: '100 0',
      opacity: 1,
      transition: { duration: 0.6, ease: 'easeOut' },
    },
    inactive: {
      strokeDasharray: '0 100',
      opacity: 0.3,
      transition: { duration: 0.6, ease: 'easeOut' },
    },
  };

  const tickVariants = {
    hidden: { scale: 0, opacity: 0, rotate: -90 },
    visible: {
      scale: 1,
      opacity: 1,
      rotate: 0,
      transition: { duration: 0.4, ease: 'easeOut', type: 'spring', stiffness: 100 },
    },
  };

  return (
    <div className="w-full max-w-3xl mx-auto relative z-30 mt-4 py-5">
      {/* Attractive Modern Background Card */}
     
      <div className="relative py-6 px-4">
      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@700;900&display=swap');
          .node {
            width: 140px;
            height: 14px;
            border-radius: 6px;
            transition: all 0.3s ease;
            position: relative;
            z-index: 10;
            box-shadow: 0 3px 6px rgba(0, 0, 0, 0.15);
          }
          .label {
            font-family: 'Inter', sans-serif;
            font-weight: 900;
            font-size: 1rem;
            letter-spacing: 0.02em;
            text-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
          }
          .percentage {
            font-family: 'Inter', sans-serif;
            font-weight: 700;
            font-size: 0.8rem;
            text-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
          }
          .segment {
            stroke-width: 6;
            stroke-linecap: round;
            stroke-dasharray: 8 4;
          }
          .tick-container {
            position: absolute;
            top: -30px;
            left: 40%;
            transform: translateX(-50%);
            width: 24px;
            height: 24px;
            border-radius: 50%;
            background: #10B981;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
          }
        `}
      </style>
      <div className="max-w-4xl mx-auto">
        <svg className="w-full h-8 top-3 pointer-events-none" style={{ zIndex: 0, position: 'absolute' }}>
          {steps.map((_, index) => {
            if (index < steps.length - 1) {
              const x1 = (index / (steps.length - 1)) * 100 + 1.5;
              const x2 = ((index + 1) / (steps.length - 1)) * 100 - 1.5;
              return (
                <motion.path
                  key={`segment-${index}`}
                  d={`M${x1}% 50% H${x2}%`}
                  stroke="url(#segmentGradient)"
                  className="segment"
                  strokeDasharray="100 100"
                  variants={segmentVariants}
                  initial="inactive"
                  animate={index < currentStep ? 'active' : 'inactive'}
                >
                  <defs>
                    <linearGradient id="segmentGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" style={{ stopColor: '#7C3AED', stopOpacity: 1 }} />
                      <stop offset="100%" style={{ stopColor: '#4C1D95', stopOpacity: 1 }} />
                    </linearGradient>
                  </defs>
                </motion.path>
              );
            }
            return null;
          })}
        </svg>
        <div className="flex justify-between items-center relative z-10">
          {steps.map((step, index) => (
            <motion.div
              key={step.name}
              className="flex flex-col items-center relative"
              whileHover={{ scale: 1.05 }}
              transition={{ duration: 0.2 }}
            >
              <motion.div
                className={`node ${index <= currentStep ? `bg-gradient-to-r ${step.color}` : 'bg-gray-500'}`}
                variants={nodeVariants}
                initial="inactive"
                animate={index === currentStep ? 'current' : index < currentStep ? 'active' : 'inactive'}
              />
              <AnimatePresence>
                {index < currentStep && (
                  <motion.div
                    className="tick-container"
                    variants={tickVariants}
                    initial="hidden"
                    animate="visible"
                    exit="hidden"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </motion.div>
                )}
              </AnimatePresence>
              <motion.span
                className={`mt-3 text-sm label ${index === currentStep ? 'text-blue-500 font-bold' : index < currentStep ? step.labelColor : 'text-gray-600'}`}
                variants={labelVariants}
                initial="inactive"
                animate={index === currentStep ? 'current' : index < currentStep ? 'active' : 'inactive'}
              >
                {step.name}
              </motion.span>
            </motion.div>
          ))}
        </div>
      </div>
      </div>
    </div>
  );
}

export default StepProgressBar;