import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import StudentList from './StudentList';
import { PlusIcon, ArrowLeftIcon, AcademicCapIcon, DocumentPlusIcon, ClockIcon, PencilIcon, TrashIcon, CheckCircleIcon, ExclamationCircleIcon } from '@heroicons/react/24/outline';

function AddDegree() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [degreeName, setDegreeName] = useState('');
  const [durationYears, setDurationYears] = useState('');
  const [degrees, setDegrees] = useState([]);
  const [selectedDegree, setSelectedDegree] = useState(null);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editDegree, setEditDegree] = useState(null);
  const [showDeleteAllModal, setShowDeleteAllModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(null);
  const [toasts, setToasts] = useState([]);

  // Particle animation variants for buttons
  const particleVariants = {
    animate: (i) => ({
      x: Math.random() * 100 - 50,
      y: Math.random() * 100 - 50,
      scale: [1, 0.5, 0],
      opacity: [1, 0.5, 0],
      transition: {
        duration: 0.8,
        delay: i * 0.05,
        ease: 'easeOut',
      },
    }),
  };

  // Modal animation variants
  const modalVariants = {
    hidden: { opacity: 0, scale: 0.9, y: 50 },
    visible: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
    exit: { opacity: 0, scale: 0.9, y: 50, transition: { duration: 0.3 } },
  };

  // Button animation variants
  const buttonVariants = {
    tap: { scale: 0.95 },
    disabled: { opacity: 0.6 },
  };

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
      <div className="ml-64 p-6 flex items-center justify-center min-h-screen bg-gray-50">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="bg-white p-8 rounded-3xl shadow-2xl text-red-600 text-xl font-semibold border border-red-100 flex items-center gap-3"
        >
          <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Oops! Invalid navigation state. Please log in again.
        </motion.div>
      </div>
    );
  }

  const fetchDegrees = async () => {
    try {
      const response = await axios.post('http://localhost:8000/api/get-degrees/', {
        department_id: state.department_id,
      }, {
        withCredentials: true,
        headers: { 'Content-Type': 'application/json' },
      });
      if (response.data.status === 'success') {
        setDegrees(response.data.degrees);
      } else {
        setError(response.data.message || 'Unable to load degrees. Please try again.');
        addToast(response.data.message || 'Unable to load degrees.', 'error');
      }
    } catch (err) {
      console.error('Error fetching degrees:', err.response?.data || err.message);
      setError('Unable to load degrees. Please try again.');
      addToast('Unable to load degrees.', 'error');
    }
  };

  useEffect(() => {
    fetchDegrees();
  }, []);

  const handleAddDegree = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    if (!degreeName || !durationYears) {
      setError('Please fill in both Degree Name and Duration fields.');
      addToast('Please fill in both Degree Name and Duration fields.', 'error');
      setIsSubmitting(false);
      return;
    }
    if (durationYears <= 0) {
      setError('Duration must be a positive number (e.g., 1, 2, 3).');
      addToast('Duration must be a positive number.', 'error');
      setIsSubmitting(false);
      return;
    }
    try {
      const response = await axios.post('http://localhost:8000/api/add-degree/', {
        department_id: state.department_id,
        degree_name: degreeName,
        duration_years: parseInt(durationYears),
      }, {
        withCredentials: true,
        headers: { 'Content-Type': 'application/json' },
      });
      setIsSubmitting(false);
      if (response.data.status === 'success') {
        setDegreeName('');
        setDurationYears('');
        fetchDegrees();
        addToast('Degree created successfully!', 'success');
      } else {
        setError(response.data.message || 'Failed to add degree. Please try again.');
        addToast(response.data.message || 'Failed to add degree.', 'error');
      }
    } catch (err) {
      setIsSubmitting(false);
      console.error('Error adding degree:', err.response?.data || err.message);
      setError('Failed to add degree. Please try again.');
      addToast('Failed to add degree.', 'error');
    }
  };

  const handleEditDegree = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    if (!editDegree.degree_name || !editDegree.duration_years) {
      setError('Please fill in both Degree Name and Duration fields.');
      addToast('Please fill in both Degree Name and Duration fields.', 'error');
      setIsSubmitting(false);
      return;
    }
    if (editDegree.duration_years <= 0) {
      setError('Duration must be a positive number (e.g., 1, 2, 3).');
      addToast('Duration must be a positive number.', 'error');
      setIsSubmitting(false);
      return;
    }
    try {
      const response = await axios.post('http://localhost:8000/api/edit-degree/', {
        degree_id: editDegree.id,
        degree_name: editDegree.degree_name,
        duration_years: parseInt(editDegree.duration_years),
      }, {
        withCredentials: true,
        headers: { 'Content-Type': 'application/json' },
      });
      setIsSubmitting(false);
      if (response.data.status === 'success') {
        setEditDegree(null);
        fetchDegrees();
        addToast('Degree updated successfully!', 'success');
      } else {
        setError(response.data.message || 'Failed to edit degree. Please try again.');
        addToast(response.data.message || 'Failed to edit degree.', 'error');
      }
    } catch (err) {
      setIsSubmitting(false);
      console.error('Error editing degree:', err.response?.data || err.message);
      setError('Failed to edit degree. Please try again.');
      addToast('Failed to edit degree.', 'error');
    }
  };

  const handleDeleteDegree = async (degreeId) => {
    setError('');
    try {
      const response = await axios.post('http://localhost:8000/api/delete-degree/', {
        degree_id: degreeId,
      }, {
        withCredentials: true,
        headers: { 'Content-Type': 'application/json' },
      });
      if (response.data.status === 'success') {
        setShowDeleteModal(null);
        fetchDegrees();
        addToast('Degree deleted successfully!', 'success');
      } else {
        setError(response.data.message || 'Failed to delete degree. Please delete All Students before deleting All Degree.');
        addToast(response.data.message || 'Failed to delete degree.', 'error');
      }
    } catch (err) {
      console.error('Error deleting degree:', err.response?.data || err.message);
      setError('Failed to delete degree. Please delete All Students before deleting All Degree.');
      addToast('Failed to delete degree.', 'error');
    }
  };

  const handleDeleteAllDegrees = async () => {
    setError('');
    try {
      const response = await axios.post('http://localhost:8000/api/delete-all-degrees/', {
        department_id: state.department_id,
      }, {
        withCredentials: true,
        headers: { 'Content-Type': 'application/json' },
      });
      if (response.data.status === 'success') {
        setShowDeleteAllModal(false);
        fetchDegrees();
        addToast('All degrees deleted successfully!', 'success');
      } else {
        setError(response.data.message || 'Failed to delete all degrees. Please delete All Students before deleting All Degrees.');
        addToast(response.data.message || 'Failed to delete all degrees.', 'error');
      }
    } catch (err) {
      console.error('Error deleting all degrees:', err.response?.data || err.message);
      setError('Failed to delete all degrees. Please delete All Students before deleting All Degrees.');
      addToast('Failed to delete all degrees.', 'error');
    }
  };

  const handleDegreeClick = (degree) => {
    setSelectedDegree(degree);
  };

  return (
    <div className="p-8 min-h-screen bg-gray-50 relative overflow-hidden">
      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');
          body {
            font-family: 'Inter', sans-serif;
          }
          .gradient-text {
            background: linear-gradient(90deg,rgb(78, 10, 189), #7C3AED,rgb(97, 5, 173));
            -webkit-background-clip: text;
            background-clip: text;
            color: transparent;
            animation: gradientFlow 3s ease-in-out infinite;
            background-size: 200%;
          }
          @keyframes gradientFlow {
            0% { background-position: 0% 50%; }
            50% { background-position: 100% 50%; }
            100% { background-position: 0% 50%; }
          }
          .form-container {
            background: white;
            border-radius: 28px;
            border: 1px solid rgba(0, 0, 0, 0.03);
            box-shadow: 0 12px 50px rgba(0, 0, 0, 0.1);
            position: relative;
            overflow: hidden;
            transition: all 0.4s ease;
          }
          .form-container:hover {
            transform: translateY(-6px);
            box-shadow: 0 20px 60px rgba(59, 130, 246, 0.2);
          }
          .form-container::before {
            content: '';
            position: absolute;
            inset: 0;
            background: linear-gradient(135deg, rgba(29, 78, 216, 0.1), rgba(124, 58, 237, 0.1));
            opacity: 0.3;
            z-index: -1;
            transition: opacity 0.5s ease;
          }
          .form-container:hover::before {
            opacity: 0.6;
          }
          .input-field {
            background: white;
            border: 1px solid rgba(0, 0, 0, 0.08);
            border-radius: 14px;
            padding: 16px 24px;
            font-size: 16px;
            transition: all 0.3s ease;
            box-shadow: 0 3px 12px rgba(0, 0, 0, 0.05);
          }
          .input-field:focus {
            border-color: #3B82F6;
            outline: none;
            box-shadow: 0 0 10px rgba(59, 130, 246, 0.3);
          }
          .input-field.error {
            border-color: #EF4444;
            box-shadow: 0 0 20px rgba(239, 68, 68, 0.4);
            animation: shake 0.4s ease;
          }
          @keyframes shake {
            0%, 100% { transform: translateX(0); }
            25% { transform: translateX(-8px); }
            75% { transform: translateX(8px); }
          }
          .degree-card {
            background: white;
            border-radius: 20px;
            border-left: 8px solid transparent;
            background-image: linear-gradient(white, white), linear-gradient(to bottom,rgb(77, 5, 209), #7C3AED);
            background-origin: border-box;
            background-clip: padding-box, border-box;
            transition: all 0.4s ease;
            box-shadow: 0 8px 30px rgba(0, 0, 0, 0.08);
            position: relative;
            overflow: hidden;
          }
          .degree-card:hover {
            transform: translateY(-10px) scale(1.03);
            background-image: linear-gradient(white, white), linear-gradient(to bottom,rgb(56, 6, 136),rgb(65, 13, 219));
          }
          .action-button {
            position: relative;
            border-radius: 50%;
            width: 48px;
            height: 48px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: transparent;
            transition: all 0.3s ease;
          }
          .action-button.edit svg {
            color:rgb | 6, 74, 182);
            filter: drop-shadow(0 2px 4px rgba(59, 130, 246, 0.3));
          }
          .action-button.edit:hover svg {
            color:rgb(11, 55, 175);
            transform: scale(1.2) rotate(10deg);
            filter: drop-shadow(0 3px 6px rgba(29, 78, 216, 0.4));
          }
          .action-button.delete svg {
            color: #EF4444;
            filter: drop-shadow(0 2px 4px rgba(239, 68, 68, 0.3));
          }
          .action-button.delete:hover svg {
            color: #DC2626;
            transform: scale(1.2) rotate(10deg);
            filter: drop-shadow(0 3px 6px rgba(220, 38, 38, 0.4));
          }
          .delete-all-button {
            background: linear-gradient(135deg,rgb(209, 11, 11),rgb(185, 4, 4));
            color: white;
            border-radius: 16px;
            padding: 12px 24px;
            font-weight: 700;
            transition: all 0.3s ease;
            position: relative;
            overflow: hidden;
            box-shadow: 0 6px 20px rgba(255, 59, 59, 0.3), inset 0 2px 4px rgba(255, 255, 255, 0.2);
          }
          .delete-all-button::before {
            content: '';
            position: absolute;
            top: 0;
            width: 100%;
            height: 100%;
            transition: left 0.5s ease;
          }
          .delete-all-button:hover::before {
            left: 100%;
          }
          .delete-all-button:hover {
            transform: translateY(-3px);
            box-shadow: 0 8px 25px rgba(255, 59, 59, 0.4), inset 0 2px 4px rgba(255, 255, 255, 0.3);
            background: linear-gradient(135deg, #E11D48, #F43F5E);
          }
          .delete-all-button:active {
            transform: translateY(0);
            box-shadow: 0 4px 15px rgba(255, 59, 59, 0.3);
          }
          .view-button {
            background: linear-gradient(135deg,rgb(57, 2, 184),rgb(86, 9, 211));
            color: white;
            border-radius: 16px;
            padding: 12px 24px;
            font-weight: 700;
            transition: all 0.3s ease;
            position: relative;
            overflow: hidden;
          }
          .view-button::before {
            content: '';
            position: absolute;
            top: 0;
            left: -100%;
            width: 100%;
            height: 100%;
            background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent);
            transition: left 0.5s ease;
          }
          .view-button:hover::before {
            left: 100%;
          }
          .view-button:hover {
            transform: translateY(-3px);
            box-shadow: 0 8px 5px rgba(59, 130, 246, 0.4), inset 0 2px 4px rgba(255, 255, 255, 0.3);
            background: linear-gradient(135deg,rgb(65, 11, 165),rgb(85, 10, 206));
          }
          .view-button:active {
            transform: translateY(0);
            box-shadow: 0 4px 15px rgba(59, 130, 246, 0.3);
          }
          .modal-overlay {
            position: fixed;
            inset: 0;
            background: rgba(0, 0, 0, 0.6);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 100;
            backdrop-filter: blur(5px);
          }
          .modal-content {
            background: linear-gradient(145deg, #FFFFFF, #F8FAFC);
            border-radius: 20px;
            padding: 40px;
            box-shadow: 0 15px 50px rgba(0, 0, 0, 0.2);
            max-width: 600px;
            width: 90%;
            position: relative;
            overflow: hidden;
          }
          .modal-content::before {
            content: '';
            position: absolute;
            inset: 0;
            background: linear-gradient(145deg, rgba(59, 130, 246, 0.1), rgba(124, 58, 237, 0.1));
            z-index: -1;
            animation: subtlePulse 4s infinite ease-in-out;
          }
          @keyframes subtlePulse {
            0%, 100% { opacity: 0.3; }
            50% { opacity: 0.5; }
          }
          .modal-button {
            position: relative;
            border-radius: 16px;
            padding: 14px 28px;
            font-weight: 700;
            color: white;
            transition: all 0.3s ease;
            overflow: hidden;
            box-shadow: 0 4px 15px var(--shadow-color);
          }
          .modal-button:hover {
            transform: translateY(-3px);
            box-shadow: 0 6px 20px var(--shadow-color);
          }
          .modal-button.edit {
            background: linear-gradient(135deg,rgb(76, 11, 196),rgb(80, 26, 173));
            --shadow-color: rgba(59, 130, 246, 0.4);
          }
          .modal-button.edit:hover {
            background: linear-gradient(135deg,rgb(87, 9, 212),rgb(64, 27, 177));
          }
          .modal-button.delete {
            background: linear-gradient(135deg,rgb(190, 12, 12),rgb(204, 7, 7));
            --shadow-color: rgba(239, 68, 68, 0.4);
          }
          .modal-button.delete:hover {
            background: linear-gradient(135deg,rgb(202, 10, 10),rgb(167, 21, 1));
          }
          .modal-button.cancel {
            background: linear-gradient(135deg, #6B7280, #4B5563);
            --shadow-color: rgba(107, 114, 128, 0.4);
          }
          .modal-button.cancel:hover {
            background: linear-gradient(135deg, #4B5563, #374151);
          }
          .modal-button:disabled {
            opacity: 0.5;
            cursor: not-allowed;
          }
          .particle {
            position: absolute;
            width: 10px;
            height: 10px;
            background: linear-gradient(45deg, #3B82F6, #7C3AED);
            border-radius: 50%;
            pointer-events: none;
            box-shadow: 0 0 12px rgba(59, 130, 246, 0.6);
          }
          .tooltip {
            position: absolute;
            background: #1F2937;
            color: white;
            padding: 8px 16px;
            border-radius: 8px;
            font-size: 14px;
            z-index: 20;
            opacity: 0;
            transition: opacity 0.3s ease;
            transform: translateY(-10px);
          }
          .input-container:hover .tooltip {
            opacity: 1;
            transform: translateY(0);
          }
          .toast {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 12px 16px;
            border-radius: 12px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            margin-bottom: 12px;
            font-weight: 500;
            color: white;
            position: relative;
            overflow: hidden;
          }
          .toast.success {
            background: linear-gradient(135deg, #10B981, #34D399);
          }
          .toast.error {
            background: linear-gradient(135deg, #EF4444, #F87171);
          }
          .toast::before {
            content: '';
            position: absolute;
            top: 0;
            left: -100%;
            width: 100%;
            height: 100%;
            background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent);
            transition: left 0.5s ease;
          }
          .toast:hover::before {
            left: 100%;
          }
        `}
      </style>
      <AnimatePresence mode="wait">
        {!selectedDegree ? (
          <motion.div
            key="add-degree"
            className="max-w-6xl mx-auto"
            initial="initial"
            animate="animate"
            exit="exit"
          >
            <motion.h2
              className="text-2xl font-extrabold mb-12 gradient-text text-center"
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.2 }}
            >
              Add a New Degree Program
            </motion.h2>
            <motion.form
              onSubmit={handleAddDegree}
              className="form-container p-12 mb-12"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7 }}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <motion.div
                  className="relative mb-6 input-container"
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, delay: 0.3 }}
                >
                  <label className="flex items-center gap-2 text-gray-800 font-semibold mb-3 text-base">
                    <DocumentPlusIcon className="w-6 h-6 text-blue-700" />
                    Degree Name
                  </label>
                  <input
                    type="text"
                    value={degreeName}
                    onChange={(e) => setDegreeName(e.target.value)}
                    placeholder="Degree Name"
                    className={`w-full input-field ${error && !degreeName ? 'error' : ''}`}
                  />
                  <span className="tooltip top-[-50px] left-0">Enter the full name of the degree</span>
                </motion.div>
                <motion.div
                  className="relative mb-6 input-container"
                  initial={{ opacity: 0, x: 30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, delay: 0.4 }}
                >
                  <label className="flex items-center gap-2 text-gray-800 font-semibold mb-3 text-base">
                    <ClockIcon className="w-6 h-6 text-blue-700" />
                    Duration (Years)
                  </label>
                  <input
                    type="number"
                    value={durationYears}
                    onChange={(e) => setDurationYears(e.target.value)}
                    placeholder="Duration Years"
                    className={`w-full input-field ${error && (!durationYears || durationYears <= 0) ? 'error' : ''}`}
                    min="1"
                  />
                  <span className="tooltip top-[-50px] left-0">Enter duration in years (e.g., 2, 3, 4)</span>
                </motion.div>
              </div>
              {error && (
                <motion.p
                  className="text-red-600 mb-6 text-sm font-medium text-center flex items-center justify-center gap-2"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {error}
                </motion.p>
              )}
              <motion.button
                type="submit"
                disabled={isSubmitting}
                className="relative w-full bg-gradient-to-r from-purple-700 to-purple-800 text-white px-8 py-4 rounded-xl font-semibold flex items-center justify-center gap-3 overflow-hidden"
                initial="initial"
                whileHover={isSubmitting ? {} : "hover"}
                whileTap={isSubmitting ? {} : "tap"}
                animate={isSubmitting ? "disabled" : "initial"}
                variants={buttonVariants}
              >
                <PlusIcon className="w-6 h-6" />
                {isSubmitting ? 'Adding Degree...' : 'Create Degree'}
                {isSubmitting && (
                  <div className="absolute inset-0 pointer-events-none">
                    {Array.from({ length: 15 }).map((_, i) => (
                      <motion.div
                        key={`particle-${i}`}
                        className="particle"
                        style={{ top: '50%', left: '50%' }}
                        variants={particleVariants}
                        animate="animate"
                        custom={i}
                      />
                    ))}
                  </div>
                )}
              </motion.button>
            </motion.form>
            <motion.div
              className="flex justify-between items-center mb-10"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3 }}
            >
              <h3 className="text-2xl font-semibold gradient-text">
                Your Degree Programs
              </h3>
              {degrees.length > 0 && (
                <motion.button
                  onClick={() => setShowDeleteAllModal(true)}
                  className="delete-all-button flex items-center gap-2 text-sm"
                  whileHover="hover"
                  whileTap="tap"
                  variants={buttonVariants}
                >
                  <TrashIcon className="w-5 h-5" />
                  Delete All Degrees
                </motion.button>
              )}
            </motion.div>
            {degrees.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                {degrees.map((degree, index) => (
                  <motion.div
                    key={degree.id}
                    className="degree-card p-8 relative group"
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: index * 0.15 }}
                  >
                    <div className="absolute top-4 right-4 flex ">
                      <motion.button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditDegree(degree);
                        }}
                        className="action-button edit"
                        whileHover="hover"
                        whileTap="tap"
                        variants={buttonVariants}
                      >
                        <PencilIcon className="w-5 h-5" />
                      </motion.button>
                      <motion.button
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowDeleteModal(degree);
                        }}
                        className="action-button delete"
                        whileHover="hover"
                        whileTap="tap"
                        variants={buttonVariants}
                      >
                        <TrashIcon className="w-5 h-5" />
                      </motion.button>
                    </div>
                    <div
                      className="cursor-pointer"
                      onClick={() => handleDegreeClick(degree)}
                    >
                      <div className="flex items-center gap-5">
                        <motion.div
                          className="relative"
                          whileHover={{ rotate: 360, scale: 1.2 }}
                          transition={{ duration: 0.5 }}
                        >
                          <AcademicCapIcon className="w-14 h-14 text-blue-700" />
                          <div className="absolute inset-0 bg-blue-100 rounded-full opacity-0 group-hover:opacity-20 transition-opacity duration-300"></div>
                        </motion.div>
                        <div>
                          <h4 className="text-xl font-bold text-gray-900">{degree.degree_name}</h4>
                          <p className="text-sm text-gray-600 flex items-center gap-2 mt-2">
                            <ClockIcon className="w-5 h-5 text-purple-600" />
                            {degree.duration_years} {degree.duration_years === 1 ? 'year' : 'years'}
                          </p>
                        </div>
                      </div>
                      <motion.div
                        className="mt-4 text-sm view-button font-medium flex items-center gap-2"
                        whileHover="hover"
                        whileTap="tap"
                        variants={buttonVariants}
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                        </svg>
                        View Students
                      </motion.div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <motion.p
                className="text-gray-600 text-center text-base flex items-center justify-center gap-3"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6 }}
              >
                <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                No degrees added yet. Start by creating one above!
              </motion.p>
            )}
            {/* Toast Notifications */}
            <div className="fixed top-4 right-4 z-50">
              <AnimatePresence>
                {toasts.map((toast) => (
                  <motion.div
                    key={toast.id}
                    className={`toast ${toast.type}`}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    variants={toastVariants}
                  >
                    {toast.type === 'success' ? (
                      <CheckCircleIcon className="w-6 h-6" />
                    ) : (
                      <ExclamationCircleIcon className="w-6 h-6" />
                    )}
                    <span>{toast.message}</span>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
            {/* Edit Degree Modal */}
            {editDegree && (
              <motion.div
                className="modal-overlay"
                initial="hidden"
                animate="visible"
                exit="exit"
                variants={modalVariants}
              >
                <motion.div className="modal-content">
                  <h3 className="text-2xl font-extrabold text-gray-900 mb-8 gradient-text">
                    Edit Degree Program
                  </h3>
                  <form onSubmit={handleEditDegree}>
                    <div className="mb-8">
                      <label className="flex items-center gap-2 text-gray-800 font-semibold mb-3 text-base">
                        <DocumentPlusIcon className="w-6 h-6 text-blue-600" />
                        Degree Name
                      </label>
                      <input
                        type="text"
                        value={editDegree.degree_name}
                        onChange={(e) => setEditDegree({ ...editDegree, degree_name: e.target.value })}
                        placeholder="Degree Name"
                        className={`w-full input-field ${error && !editDegree.degree_name ? 'error' : ''}`}
                      />
                    </div>
                    <div className="mb-8">
                      <label className="flex items-center gap-2 text-gray-800 font-semibold mb-3 text-base">
                        <ClockIcon className="w-6 h-6 text-blue-600" />
                        Duration (Years)
                      </label>
                      <input
                        type="number"
                        value={editDegree.duration_years}
                        onChange={(e) => setEditDegree({ ...editDegree, duration_years: e.target.value })}
                        placeholder="Duration Years"
                        className={`w-full input-field ${error && (!editDegree.duration_years || editDegree.duration_years <= 0) ? 'error' : ''}`}
                        min="1"
                      />
                    </div>
                    {error && (
                      <motion.p
                        className="text-red-600 mb-8 text-sm font-medium flex items-center gap-2"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3 }}
                      >
                        <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {error}
                      </motion.p>
                    )}
                    <div className="flex gap-4">
                      <motion.button
                        type="submit"
                        disabled={isSubmitting}
                        className="modal-button edit flex-1 flex items-center justify-center gap-2 text-sm"
                        whileHover="hover"
                        whileTap="tap"
                        variants={buttonVariants}
                      >
                        <PencilIcon className="w-5 h-5" />
                        {isSubmitting ? 'Saving...' : 'Save Changes'}
                        {isSubmitting && (
                          <div className="absolute inset-0 pointer-events-none">
                            {Array.from({ length: 10 }).map((_, i) => (
                              <motion.div
                                key={`particle-edit-${i}`}
                                className="particle"
                                style={{ top: '50%', left: '50%' }}
                                variants={particleVariants}
                                animate="animate"
                                custom={i}
                              />
                            ))}
                          </div>
                        )}
                      </motion.button>
                      <motion.button
                        type="button"
                        onClick={() => setEditDegree(null)}
                        className="modal-button cancel flex-1 flex items-center justify-center gap-2 text-sm"
                        whileHover="hover"
                        whileTap="tap"
                        variants={buttonVariants}
                      >
                        Cancel
                      </motion.button>
                    </div>
                  </form>
                </motion.div>
              </motion.div>
            )}
            {/* Delete Degree Modal */}
            {showDeleteModal && (
              <motion.div
                className="modal-overlay"
                initial="hidden"
                animate="visible"
                exit="exit"
                variants={modalVariants}
              >
                <motion.div className="modal-content">
                  <h3 className="text-2xl font-extrabold text-gray-900 mb-8 gradient-text">
                    Delete Degree
                  </h3>
                  <p className="text-gray-600 mb-8 text-base">
                    Are you sure you want to delete <span className="font-semibold gradient-text">{showDeleteModal.degree_name}</span>? This action cannot be undone.
                  </p>
                  {error && (
                    <motion.p
                      className="text-red-600 mb-8 text-sm font-medium flex items-center gap-2"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      {error}
                    </motion.p>
                  )}
                  <div className="flex gap-4">
                    <motion.button
                      onClick={() => handleDeleteDegree(showDeleteModal.id)}
                      className="modal-button delete flex-1 flex items-center justify-center gap-2 text-sm"
                      whileHover="hover"
                      whileTap="tap"
                      variants={buttonVariants}
                    >
                      <TrashIcon className="w-5 h-5" />
                      Confirm Delete
                    </motion.button>
                    <motion.button
                      onClick={() => setShowDeleteModal(null)}
                      className="modal-button cancel flex-1 flex items-center justify-center gap-2 text-sm"
                      whileHover="hover"
                      whileTap="tap"
                      variants={buttonVariants}
                    >
                      Cancel
                    </motion.button>
                  </div>
                </motion.div>
              </motion.div>
            )}
            {/* Delete All Degrees Modal */}
            {showDeleteAllModal && (
              <motion.div
                className="modal-overlay"
                initial="hidden"
                animate="visible"
                exit="exit"
                variants={modalVariants}
              >
                <motion.div className="modal-content">
                  <h3 className="text-2xl font-extrabold text-gray-900 mb-8 gradient-text">
                    Delete All Degrees
                  </h3>
                  <p className="text-gray-600 mb-8 text-base">
                    Are you sure you want to delete all degrees for this department? This action cannot be undone.
                  </p>
                  {error && (
                    <motion.p
                      className="text-red-600 mb-8 text-sm font-medium flex items-center gap-2"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      {error}
                    </motion.p>
                  )}
                  <div className="flex gap-4">
                    <motion.button
                      onClick={handleDeleteAllDegrees}
                      className="modal-button delete flex-1 flex items-center justify-center gap-2 text-sm"
                      whileHover="hover"
                      whileTap="tap"
                      variants={buttonVariants}
                    >
                      <TrashIcon className="w-5 h-5" />
                      Confirm Delete
                    </motion.button>
                    <motion.button
                      onClick={() => setShowDeleteAllModal(false)}
                      className="modal-button cancel flex-1 flex items-center justify-center gap-2 text-sm"
                      whileHover="hover"
                      whileTap="tap"
                      variants={buttonVariants}
                    >
                      Cancel
                    </motion.button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="student-list"
            initial="length"
            animate="animate"
            exit="exit"
          >
            <motion.button
              onClick={() => setSelectedDegree(null)}
              className="mb-10 flex items-center gap-3 text-blue-700 hover:text-blue-900 font-semibold text-base"
              initial={{ opacity: 0, x: -40 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              whileHover={{ scale: 1.05, x: 5 }}
            >
              <ArrowLeftIcon className="w-6 h-6" />
              Back to Degree Programs
            </motion.button>
            <StudentList
              departmentId={state.department_id}
              departmentName={state.department_name}
              degreeId={selectedDegree.id}
              degreeName={selectedDegree.degree_name}
              onBack={() => setSelectedDegree(null)}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default AddDegree;