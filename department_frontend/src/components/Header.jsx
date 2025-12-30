import { motion } from 'framer-motion';
import { useState } from 'react';
import { FaGraduationCap, FaUserGraduate, FaIdCard, FaBuilding, FaSignOutAlt } from 'react-icons/fa';
import axios from 'axios';
import { useNavigate, useLocation } from 'react-router-dom';
import periyarLogo from '../assets/Logo.png';

function Header() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const handleLogout = async () => {
    try {
      const response = await axios.post('http://localhost:8000/api/logout/', {}, {
        withCredentials: true,
        headers: { 'Content-Type': 'application/json' },
      });
      if (response.data.status === 'success') {
        navigate('/');
      }
    } catch (err) {
      console.error('Logout error:', err);
      alert('Failed to log out. Please check your network and try again.');
      navigate('/');
    }
  };

  const logoVariants = {
    initial: { scale: 1, opacity: 1 },
    animate: {
      scale: [1, 1.1, 1],
      opacity: [1, 0.85, 1],
      transition: { duration: 2.8, repeat: Infinity, ease: 'easeInOut' }
    },
    hover: {
      scale: 1.3,
      rotate: 15,
      boxShadow: '0 0 60px rgba(139,92,246,0.8)',
      transition: { duration: 0.4, ease: 'easeInOut' }
    }
  };

  const dropdownVariants = {
    hidden: { opacity: 0, y: -10, scale: 0.95 },
    visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.3, ease: [0.78, 0, 0.22, 1] } }
  };

  return (
    <motion.header
      initial={{ y: -150, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.9, ease: [0.78, 0, 0.22, 1] }}
      className="fixed top-0 left-0 right-0 h-22 bg-gradient-to-b from-white to-violet-50/90 backdrop-blur-2xl shadow-[0_8px_35px_rgba(139,92,246,0.1)] border-b-2 border-violet-200 z-50 flex items-center justify-between px-3 lg:px-8"
      style={{ fontFamily: "'Poppins', sans-serif" }}
    >
      <div className="flex items-center space-x-3">
        <motion.img
          src={periyarLogo}
          alt="Periyar University Logo"
          className="w-14 h-14 rounded-full border-4 border-violet-500 shadow-[0_0_40px_rgba(139,92,246,0.5)] object-cover"
          variants={logoVariants}
          initial="initial"
          animate="animate"
          whileHover="hover"
        />
        <div className="flex flex-col justify-center">
          <motion.h1
            initial={{ opacity: 0, x: -60 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.2, ease: [0.78, 0, 0.22, 1] }}
            className="text-xl lg:text-3xl font-extrabold text-violet-700 tracking-tight leading-tight"
          >
            Periyar University
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, x: -60 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.3, ease: [0.78, 0, 0.22, 1] }}
            className="text-xs lg:text-sm text-gray-700 font-medium leading-relaxed mt-1"
          >
            NAAC 'A++' Grade (CGPA 3.61, Cycle 3) | NIRF Rank 56 | State Public University Rank 25
          </motion.p>
          <motion.p
            initial={{ opacity: 0, x: -60 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.4, ease: [0.78, 0, 0.22, 1] }}
            className="text-xs lg:text-sm text-violet-600 font-semibold mt-0.5"
          >
            Salem-636011, Tamil Nadu, India
          </motion.p>
        </div>
      </div>
      <div className="flex items-center space-x-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.5, ease: [0.78, 0, 0.22, 1] }}
          className="relative text-sm lg:text-base font-bold text-white px-5 py-2.5 rounded-full bg-gradient-to-r from-violet-600 to-violet-800 shadow-[0_0_30px_rgba(139,92,246,0.7)] hover:shadow-[0_0_50px_rgba(139,92,246,0.9)] transition-all duration-500 overflow-hidden group"
          whileTap={{ scale: 0.95 }}
        >
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-violet-500 to-violet-700 opacity-0 group-hover:opacity-50 transition-opacity duration-500"
            initial={{ x: '-100%' }}
            whileHover={{ x: 0 }}
            transition={{ duration: 0.5 }}
          />
          <motion.div
            className="absolute inset-0 flex items-center justify-center pointer-events-none"
            animate={{
              background: [
                'radial-gradient(circle, rgba(139,92,246,0.3) 0%, rgba(139,92,246,0) 70%)',
                'radial-gradient(circle, rgba(139,92,246,0.3) 10%, rgba(139,92,246,0) 80%)',
                'radial-gradient(circle, rgba(139,92,246,0.3) 0%, rgba(139,92,246,0) 70%)'
              ]
            }}
            transition={{ duration: 2, repeat: Infinity }}
          />
          <div className="relative z-10 flex items-center justify-center space-x-2">
            <motion.div
              whileHover={{ rotate: 20 }}
              transition={{ duration: 0.3 }}
            >
              <FaGraduationCap className="text-base lg:text-lg" />
            </motion.div>
            <span className="leading-none">Alumni Association Department Portal</span>
          </div>
        </motion.div>
        <motion.div
          className="relative"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.6 }}
          whileHover={{ scale: 1.08 }}
        >
          <div
            className="w-11 h-11 rounded-full bg-gradient-to-r from-violet-600 to-violet-800 flex items-center justify-center shadow-[0_0_20px_rgba(139,92,246,0.6)] cursor-pointer"
            onClick={() => setIsProfileOpen(!isProfileOpen)}
          >
            <FaUserGraduate className="text-xl text-white" />
          </div>
          {isProfileOpen && (
            <motion.div
              variants={dropdownVariants}
              initial="hidden"
              animate="visible"
              className="absolute right-0 mt-3 w-80 bg-white/95 backdrop-blur-lg rounded-2xl shadow-[0_6px_30px_rgba(139,92,246,0.4)] p-6 border border-violet-300 overflow-hidden"
            >
              <div className="flex flex-col space-y-4">
                <motion.div
                  className="flex items-center space-x-4 bg-gradient-to-r from-violet-50 to-violet-50 p-4 rounded-xl hover:bg-violet-100 transition-colors duration-300"
                  whileHover={{ scale: 1.02 }}
                >
                  <motion.div
                    whileHover={{ rotate: 10 }}
                    transition={{ duration: 0.2 }}
                  >
                    <FaIdCard className="text-2xl text-violet-600" />
                  </motion.div>
                  <div className="flex flex-col">
                    <p className="text-xs text-gray-600 font-semibold uppercase tracking-wide mb-0.5">Department ID</p>
                    <p className="text-lg font-bold text-violet-800 tracking-tight leading-tight">{state?.department_id || 'N/A'}</p>
                  </div>
                </motion.div>
                <motion.div
                  className="flex items-center space-x-4 bg-gradient-to-r from-violet-50 to-violet-50 p-4 rounded-xl hover:bg-violet-100 transition-colors duration-300"
                  whileHover={{ scale: 1.02 }}
                >
                  <motion.div
                    whileHover={{ rotate: 10 }}
                    transition={{ duration: 0.2 }}
                  >
                    <FaBuilding className="text-2xl text-pink-600" />
                  </motion.div>
                  <div className="flex flex-col">
                    <p className="text-xs text-gray-600 font-semibold uppercase tracking-wide mb-0.5">Department Name</p>
                    <p className="text-lg font-bold text-pink-800 tracking-tight leading-tight">{state?.department_name || 'N/A'}</p>
                  </div>
                </motion.div>
                <motion.button
                  whileHover={{ scale: 1.03, boxShadow: '0 0 20px rgba(139,92,246,0.6)' }}
                  whileTap={{ scale: 0.97 }}
                  className="w-full py-3 bg-gradient-to-r from-violet-600 to-violet-800 text-white rounded-xl font-semibold text-base shadow-[0_0_15px_rgba(139,92,246,0.5)] hover:shadow-[0_0_30px_rgba(139,92,246,0.8)] transition-all duration-300 flex items-center justify-center space-x-2.5 mt-2"
                  onClick={handleLogout}
                >
                  <motion.div
                    whileHover={{ rotate: 360 }}
                    transition={{ duration: 0.4 }}
                  >
                    <FaSignOutAlt className="text-lg" />
                  </motion.div>
                  <span className="leading-none">Logout</span>
                </motion.button>
              </div>
            </motion.div>
          )}
        </motion.div>
      </div>
    </motion.header>
  );
}

export default Header;