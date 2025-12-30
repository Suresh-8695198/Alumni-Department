import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { Home, UserPlus, Briefcase, FileText, Newspaper, BarChart, Star, MessageSquare, LogOut, ChevronDown, Clock, CheckCheck, List, Bookmark, Users } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';

function Sidebar() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [openSubMenus, setOpenSubMenus] = useState({});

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

  const toggleSubMenu = (path) => {
    setOpenSubMenus((prev) => ({
      ...prev,
      [path]: !prev[path],
    }));
  };

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: <Home className="w-7 h-7" /> },
    { path: '/add-student', label: 'Add Student', icon: <UserPlus className="w-7 h-7" /> },
    { path: '/manage-students', label: 'Manage Students', icon: <Users className="w-7 h-7" /> },
    {
      path: '/jobs',
      label: 'Jobs',
      icon: <Briefcase className="w-7 h-7" />,
      subItems: [
        {
          path: '',
          label: 'Job Verification',
          icon: <CheckCheck className="w-5 h-5" />,
          subItems: [
            { path: '/job-verification/pending', label: 'Pending Verifications', icon: <Clock className="w-5 h-5" /> },
            { path: '/job-verification/completed', label: 'Completed Verifications', icon: <CheckCheck className="w-5 h-5" /> },
          ],
        },
        {
          path: '/job-search',
          label: 'Job Search',
          icon: <List className="w-5 h-5" />,
          subItems: [
            { path: '/job-search/active', label: 'Active Listings', icon: <List className="w-5 h-5" /> },
           /**  { path: '/job-search/saved', label: 'Saved Jobs', icon: <Bookmark className="w-5 h-5" /> }, */
          ],
        },
      ],
    },
    { path: '/payment', label: 'Payment', icon: <FileText className="w-7 h-7" /> },
    { path: '/newsletters', label: 'Newsletter', icon: <Newspaper className="w-7 h-7" /> },
    { path: '/surveys', label: 'Survey', icon: <BarChart className="w-7 h-7" /> },
    { path: '/success-stories', label: 'Success Story', icon: <Star className="w-7 h-7" /> },
    { path: '/feedbacks', label: 'Feedback', icon: <MessageSquare className="w-7 h-7" /> },
  ];

  return (
    <>
      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;700&family=Montserrat:wght@400;500;600&display=swap');

          .sidebar {
            background: linear-gradient(135deg, rgb(60, 3,158) 0%, rgb(42, 3, 102) 100%);
            backdrop-filter: blur(20px);
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
            border-right: 1px solid rgba(255, 255, 255, 0.1);
            overflow: hidden;
            position: fixed;
            top: 5rem;
            left: 0;
            height: calc(100vh - 5rem);
            width: 280px;
            z-index: 50;
          }

          .sidebar::before {
            content: '';
            position: absolute;
            inset: 0;
            background: radial-gradient(circle at 20% 20%, rgba(255, 255, 255, 0.2) 0%, transparent 70%);
            opacity: 0.3;
            z-index: -1;
            animation: pulseGlow 6s infinite ease-in-out;
          }

          @keyframes pulseGlow {
            0%, 100% { opacity: 0.3; transform: scale(1); }
            50% { opacity: 0.5; transform: scale(1.05); }
          }

          .nav-item {
            border-radius: 12px;
            transition: all 0.3s ease;
            position: relative;
            overflow: hidden;
            border: 1px solid transparent;
          }

          .nav-item::before {
            content: '';
            position: absolute;
            inset: 0;
            background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent);
            opacity: 0;
            transition: opacity 0.5s ease;
            z-index: -1;
          }

          .nav-item:hover::before {
            opacity: 1;
            animation: shimmer 1.5s infinite;
          }

          .nav-item:hover {
            border: 1px solid rgba(255, 255, 255, 0.2);
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(139, 92, 246, 0.3);
          }

          @keyframes shimmer {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(100%); }
          }

          .nav-item.active {
            background: linear-gradient(90deg, rgba(59, 130, 246, 0.4), rgba(139, 92, 246, 0.4));
            box-shadow: 0 0 25px rgba(139, 92, 246, 0.6);
            border: 1px solid rgba(139, 92, 246, 0.5);
          }

          .nav-text {
            background: linear-gradient(90deg, #ffffff, #e0e7ff);
            -webkit-background-clip: text;
            background-clip: text;
            color: transparent;
            font-family: 'Poppins', sans-serif;
            font-weight: 600;
            font-size: 1.1rem;
            letter-spacing: 0.02em;
          }

          .sub-menu {
            background: rgba(255, 255, 255, 0.06);
            border-radius: 8px;
            margin-left: 2.5rem;
            padding: 0.5rem 0;
            border: 1px solid rgba(255, 255, 255, 0.1);
          }

          .sub-nav-item {
            border-radius: 8px;
            transition: all 0.3s ease;
            position: relative;
          }

          .sub-nav-item:hover {
            background: rgba(255, 255, 255, 0.15);
            transform: translateX(3px);
          }

          .sub-nav-text {
            font-family: 'Montserrat', sans-serif;
            font-weight: 500;
            font-size: 0.95rem;
            color: rgba(255, 255, 255, 0.95);
          }

          .sub-sub-menu {
            background: rgba(255, 255, 255, 0.04);
            border-radius: 8px;
            margin-left: 1.5rem;
            padding: 0.5rem 0;
            border: 1px solid rgba(255, 255, 255, 0.08);
          }

          .scrollbar-custom::-webkit-scrollbar {
            width: 6px;
          }

          .scrollbar-custom::-webkit-scrollbar-track {
            background: rgba(255, 255, 255, 0.1);
            border-radius: 12px;
          }

          .scrollbar-custom::-webkit-scrollbar-thumb {
            background: linear-gradient(180deg, #3B82F6, #8B5CF6);
            border-radius: 12px;
            box-shadow: 0 0 8px rgba(139, 92, 246, 0.5);
          }

          .sparkle {
            position: absolute;
            width: 5px;
            height: 5px;
            background: rgba(255, 255, 255, 0.9);
            border-radius: 50%;
            filter: blur(3px);
            pointer-events: none;
            box-shadow: 0 0 10px rgba(255, 255, 255, 0.5);
          }
        `}
      </style>
      <motion.aside
        initial={{ x: -280 }}
        animate={{ x: 0 }}
        transition={{ duration: 0.5, ease: 'easeInOut' }}
        className="sidebar text-white flex flex-col"
      >
        <nav className="flex-1 overflow-y-auto p-4 scrollbar-custom">
          <ul className="space-y-2">
            <AnimatePresence>
              {navItems.map((item) => (
                <motion.li
                  key={item.path}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="flex flex-col">
                    {item.subItems ? (
                      <button
                        onClick={() => toggleSubMenu(item.path)}
                        className="nav-item flex items-center p-3 transition-all duration-300 w-full text-left"
                      >
                        <motion.span
                          className="mr-3"
                          whileHover={{ scale: 1.15, rotate: 5 }}
                          transition={{ duration: 0.2 }}
                        >
                          {item.icon}
                        </motion.span>
                        <motion.span
                          className="nav-text flex-1"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ duration: 0.3 }}
                        >
                          {item.label}
                        </motion.span>
                        <motion.span
                          animate={{ rotate: openSubMenus[item.path] ? 180 : 0 }}
                          transition={{ duration: 0.3 }}
                        >
                          <ChevronDown className="w-5 h-5" />
                        </motion.span>
                      </button>
                    ) : (
                      <NavLink
                        to={item.path}
                        state={state}
                        className={({ isActive }) =>
                          `nav-item flex items-center p-3 transition-all duration-300 ${isActive ? 'active' : ''}`
                        }
                      >
                        <motion.span
                          className="mr-3"
                          whileHover={{ scale: 1.15, rotate: 5 }}
                          transition={{ duration: 0.2 }}
                        >
                          {item.icon}
                        </motion.span>
                        <motion.span
                          className="nav-text flex-1"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ duration: 0.3 }}
                        >
                          {item.label}
                        </motion.span>
                      </NavLink>
                    )}
                    {item.subItems && openSubMenus[item.path] && (
                      <motion.ul
                        className="sub-menu"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3 }}
                      >
                        {item.subItems.map((subItem) => (
                          <motion.li
                            key={subItem.path}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.2 }}
                          >
                            <div className="flex flex-col">
                              <NavLink
                                to={subItem.path}
                                state={state}
                                className={({ isActive }) =>
                                  `sub-nav-item flex items-center p-2 transition-all duration-300 ${isActive ? 'active' : ''}`
                                }
                                onClick={() => subItem.subItems && toggleSubMenu(subItem.path)}
                              >
                                <motion.span
                                  className="mr-2"
                                  whileHover={{ scale: 1.1 }}
                                  transition={{ duration: 0.2 }}
                                >
                                  {subItem.icon}
                                </motion.span>
                                <motion.span
                                  className="sub-nav-text flex-1"
                                  whileHover={{ x: 5 }}
                                  transition={{ duration: 0.2 }}
                                >
                                  {subItem.label}
                                </motion.span>
                                {subItem.subItems && (
                                  <motion.span
                                    animate={{ rotate: openSubMenus[subItem.path] ? 180 : 0 }}
                                    transition={{ duration: 0.3 }}
                                  >
                                    <ChevronDown className="w-4 h-4" />
                                  </motion.span>
                                )}
                              </NavLink>
                              {subItem.subItems && openSubMenus[subItem.path] && (
                                <motion.ul
                                  className="sub-sub-menu"
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: 'auto', opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  transition={{ duration: 0.3 }}
                                >
                                  {subItem.subItems.map((subSubItem) => (
                                    <motion.li
                                      key={subSubItem.path}
                                      initial={{ opacity: 0, x: -10 }}
                                      animate={{ opacity: 1, x: 0 }}
                                      transition={{ duration: 0.2 }}
                                    >
                                      <NavLink
                                        to={subSubItem.path}
                                        state={state}
                                        className={({ isActive }) =>
                                          `sub-nav-item flex items-center p-2 transition-all duration-300 ${isActive ? 'active' : ''}`
                                        }
                                      >
                                        <motion.span
                                          className="mr-2"
                                          whileHover={{ scale: 1.1 }}
                                          transition={{ duration: 0.2 }}
                                        >
                                          {subSubItem.icon}
                                        </motion.span>
                                        <motion.span
                                          className="sub-nav-text"
                                          whileHover={{ x: 5 }}
                                          transition={{ duration: 0.2 }}
                                        >
                                          {subSubItem.label}
                                        </motion.span>
                                      </NavLink>
                                    </motion.li>
                                  ))}
                                </motion.ul>
                              )}
                            </div>
                          </motion.li>
                        ))}
                      </motion.ul>
                    )}
                  </div>
                </motion.li>
              ))}
              <motion.li
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
              >
                <button
                  onClick={handleLogout}
                  className="logout-button flex items-center w-full p-3 text-white"
                >
                  <motion.span
                    className="mr-3"
                    whileHover={{ scale: 1.15, rotate: 5 }}
                    transition={{ duration: 0.2 }}
                  >
                    <LogOut className="w-7 h-7" />
                  </motion.span>
                  <motion.span
                    className="nav-text"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3 }}
                  >
                    Logout
                  </motion.span>
                </button>
              </motion.li>
            </AnimatePresence>
          </ul>
        </nav>
        <div className="absolute inset-0 pointer-events-none">
          {Array.from({ length: 10 }).map((_, i) => (
            <motion.div
              key={`sparkle-${i}`}
              className="sparkle"
              style={{
                top: `${Math.random() * 100}%`,
                left: `${Math.random() * 100}%`,
              }}
              animate={{
                scale: [0.5, 1.8, 0.5],
                opacity: [0.3, 0.9, 0.3],
                rotate: [0, 360],
              }}
              transition={{
                duration: Math.random() * 3 + 2,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: Math.random() * 2,
              }}
            />
          ))}
        </div>
      </motion.aside>
    </>
  );
}

export default Sidebar;