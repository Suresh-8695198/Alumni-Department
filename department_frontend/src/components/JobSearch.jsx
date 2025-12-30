import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { Building2, User, Calendar, Briefcase, MapPin, GraduationCap, Link2, Search, Phone, DollarSign, Coins, Clock, Code, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import debounce from 'lodash/debounce';

function AlumniSearch() {
  const { state } = useLocation();
  const deptId = state?.department_id;
  const [filters, setFilters] = useState({
    companyName: '',
    alumniName: '',
    startYear: '',
    endYear: '',
    includeUnverified: false,
  });
  const [alumni, setAlumni] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [welcomeMessage, setWelcomeMessage] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);

  const getRandomColor = () => {
    const colors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];
    return colors[Math.floor(Math.random() * colors.length)];
  };

  const [profileColor, setProfileColor] = useState(getRandomColor());

  const fetchAlumni = useCallback(
    debounce(async (filters, deptId) => {
      if (!deptId) {
        setError('Department ID is missing');
        setLoading(false);
        return;
      }
      setLoading(true);
      setProfileColor(getRandomColor());
      setWelcomeMessage(false);
      try {
        const response = await axios.post('http://localhost:8000/api/get-alumni-and-jobs/', {
          department_id: deptId,
          company_name: filters.companyName,
          alumni_name: filters.alumniName,
          start_year: filters.startYear,
          end_year: filters.endYear,
          include_unverified: filters.includeUnverified,
        }, {
          withCredentials: true,
          headers: { 'Content-Type': 'application/json' },
        });
        if (response.data.status === 'success') {
          console.log('Fetched alumni data:', response.data.alumni);
          setAlumni(response.data.alumni);
          setError(null);
        } else {
          setError(response.data.message || 'Failed to fetch alumni');
        }
      } catch (err) {
        setError('Failed to fetch alumni. Please check the server and try again.');
        console.error('Fetch alumni error:', err);
      } finally {
        setLoading(false);
      }
    }, 500),
    []
  );

  useEffect(() => {
    if (deptId && (filters.companyName || filters.alumniName || filters.startYear || filters.endYear || filters.includeUnverified)) {
      fetchAlumni(filters, deptId);
    } else {
      setWelcomeMessage(true);
      setAlumni([]);
    }
    return () => fetchAlumni.cancel();
  }, [filters, deptId, fetchAlumni]);

  const handleFilterChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFilters((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const clearFilters = () => {
    setFilters({
      companyName: '',
      alumniName: '',
      startYear: '',
      endYear: '',
      includeUnverified: false,
    });
    setWelcomeMessage(true);
    setAlumni([]);
  };

  const getDefaultAvatar = (name) => {
    const firstLetter = name ? name.charAt(0).toUpperCase() : 'A';
    return (
      <div className="avatar-container" data-color={profileColor}>
        <svg viewBox="0 0 100 100" className="avatar-bg">
          <circle cx="50" cy="50" r="50" fill={profileColor} />
          <path d="M20,80 Q50,60 80,80 T140,80" fill="rgba(255,255,255,0.2)" />
          <circle cx="50" cy="50" r="40" fill="none" stroke="#FFFFFF" strokeWidth="2" />
        </svg>
        <span>{firstLetter}</span>
      </div>
    );
  };

  const openModal = (job) => {
    console.log('Opening modal for job:', job);
    setSelectedJob(job);
    setModalOpen(true);
  };

  const closeModal = () => {
    console.log('Closing modal');
    setModalOpen(false);
    setSelectedJob(null);
  };

  const sanitizeUrl = (url) => {
    if (!url || typeof url !== 'string') {
      console.warn('Invalid URL provided:', url);
      return '#'; // Fallback to prevent broken links
    }
    const trimmedUrl = url.trim();
    // Check if URL starts with a valid protocol; if not, prepend https://
    if (!trimmedUrl.match(/^https?:\/\//)) {
      return `https://${trimmedUrl}`;
    }
    return trimmedUrl;
  };

  return (
    <div className="alumni-search">
      <style jsx>{`
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap');

        .alumni-search {
          min-height: 100vh;
          background: linear-gradient(135deg, #F9FAFB 0%, #E5E7EB 100%);
          font-family: 'Poppins', sans-serif;
          position: relative;
          overflow: hidden;
        }
        .svg-background {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          z-index: 0;
          opacity: 0.15;
          pointer-events: none;
        }
        .svg-background svg {
          width: 100%;
          height: 100%;
          display: block;
        }
        .particle {
          stroke-width: 2;
        }
        .particle.filled:nth-child(odd) {
          fill: url(#grad1);
          stroke: #6d01b6ff;
        }
        .particle.filled:nth-child(even) {
          fill: url(#grad2);
          stroke: #9d00bdff;
        }
        .particle.outlined {
          fill: none;
          stroke-width: 3;
        }
        .particle.outlined:nth-child(odd) {
          stroke: #6d01b6ff;
        }
        .particle.outlined:nth-child(even) {
          stroke: #9d00bdff;
        }
        .glow {
          filter: url(#glow);
        }
        .container {
          position: relative;
          z-index: 10;
          max-width: 1440px;
          margin: 0 auto;
          padding: 4rem 2rem;
        }
        .header h1 {
          font-family: 'Poppins', sans-serif;
          font-size: 2.75rem;
          font-weight: 800;
          color: #111827;
          line-height: 1.1;
          letter-spacing: -0.015em;
          text-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        }
        .header p {
          font-size: 1.25rem;
          font-weight: 500;
          color: #6B7280;
          max-width: 800px;
          margin: 1.5rem auto;
        }
        .filter-card {
          background: rgba(255, 255, 255, 0.8);
          backdrop-filter: blur(12px);
          border: 3px solid #6d01b6ff;
          border-radius: 1.5rem;
          padding: 2.5rem;
          box-shadow: 0 12px 40px rgba(0, 0, 0, 0.1);
          transition: transform 0.4s ease, box-shadow 0.4s ease;
        }
        .filter-card:hover {
          transform: translateY(-10px);
          box-shadow: 0 16px 48px rgba(109, 1, 182, 0.2);
        }
        .filter-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 1.5rem;
          align-items: center;
          margin-bottom: 2rem;
        }
        .filter-actions {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 1.5rem;
          flex-wrap: wrap;
        }
        .input-group {
          position: relative;
          display: flex;
          align-items: center;
          flex: 1;
        }
        .input-group input {
          width: 100%;
          padding: 1rem 1rem 1rem 3.5rem;
          border: 2px solid transparent;
          border-radius: 1rem;
          font-size: 0.95rem;
          font-weight: 500;
          color: #111827;
          background: rgba(255, 255, 255, 0.9);
          transition: all 0.3s ease;
        }
        .input-group input:focus {
          background: #FFFFFF;
          box-shadow: 0 0 0 4px rgba(109, 1, 182, 0.1);
          outline: none;
        }
        .input-group svg {
          position: absolute;
          top: 50%;
          left: 1rem;
          transform: translateY(-50%);
          color: #9CA3AF;
          transition: color 0.3s ease, transform 0.3s ease;
        }
        .input-group input:focus + svg {
          color: #9d00bdff;
          transform: translateY(-50%) scale(1.1);
        }
        .checkbox-label {
          display: flex;
          align-items: center;
          font-size: 0.95rem;
          font-weight: 600;
          color: #111827;
        }
        .checkbox-label input {
          width: 1.25rem;
          height: 1.25rem;
          margin-right: 0.75rem;
          accent-color: #6d01b6ff;
          cursor: pointer;
        }
        .button {
          padding: 0.8rem 2rem;
          border: none;
          border-radius: 1rem;
          font-size: 0.95rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
          position: relative;
          overflow: hidden;
        }
        .button::before {
          content: '';
          position: absolute;
          top: 50%;
          left: 50%;
          width: 0;
          height: 0;
          background: rgba(0, 0, 0, 0.1);
          border-radius: 50%;
          transform: translate(-50%, -50%);
          transition: width 0.6s ease, height 0.6s ease;
        }
        .button:hover::before {
          width: 300px;
          height: 300px;
        }
        .button-clear {
          background: #E5E7EB;
          color: #111827;
        }
        .button-clear:hover {
          background: #D1D5DB;
          transform: scale(1.05);
        }
        .button-apply {
          background: linear-gradient(45deg, #6d01b6ff, #9d00bdff);
          color: #FFFFFF;
          animation: pulse 2s infinite;
        }
        .button-apply:hover {
          background: linear-gradient(45deg, #9d00bdff, #6d01b6ff);
          transform: scale(1.05);
        }
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.05); }
        }
        .welcome-message {
          background: linear-gradient(135deg, #6d01b6ff 0%, #9d00bdff 100%);
          border-radius: 1.5rem;
          padding: 3rem;
          text-align: center;
          color: #FFFFFF;
          box-shadow: 0 12px 40px rgba(0, 0, 0, 0.15);
          margin: 2rem auto;
          max-width: 800px;
          animation: bounce 3s infinite;
        }
        .welcome-message h2 {
          font-size: 2.5rem;
          font-weight: 700;
          margin-bottom: 1rem;
        }
        .welcome-message p {
          font-size: 1.25rem;
          font-weight: 500;
          opacity: 0.9;
        }
        .welcome-icon {
          margin: 1rem auto;
          animation: iconPulse 2s infinite;
        }
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        @keyframes iconPulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.2); }
        }
        .no-results {
          background: linear-gradient(135deg, #FFE4E6 0%, #FECACA 100%);
          border: 2px solid #F43F5E;
          border-radius: 1.5rem;
          padding: 3rem;
          text-align: center;
          color: #B91C1C;
          box-shadow: 0 12px 40px rgba(0, 0, 0, 0.15);
          margin: 2rem auto;
          max-width: 800px;
          animation: bounce 3s infinite;
        }
        .no-results h2 {
          font-size: 2.5rem;
          font-weight: 700;
          margin-bottom: 1rem;
        }
        .no-results p {
          font-size: 1.25rem;
          font-weight: 500;
        }
        .no-results-icon {
          margin: 1rem auto;
          animation: iconPulse 2s infinite;
        }
        .alumni-card {
          background: #FFFFFF;
          border: 3px solid #6d01b6ff;
          border-radius: 1.5rem;
          padding: 3rem;
          box-shadow: 0 12px 40px rgba(0, 0, 0, 0.1), 0 0 0 4px rgba(109, 1, 182, 0.1);
          transition: all 0.4s ease;
          margin-bottom: 2.5rem;
          position: relative;
          overflow: hidden;
        }
        .alumni-card:hover {
          transform: translateY(-10px);
          box-shadow: 0 16px 48px rgba(109, 1, 182, 0.2), 0 0 0 6px rgba(109, 1, 182, 0.3);
          border-color: #9d00bdff;
          outline: 3px solid rgba(109, 1, 182, 0.4);
        }
        .alumni-card::before {
          content: '';
          position: absolute;
          top: -50%;
          left: -50%;
          width: 200%;
          height: 200%;
          background: radial-gradient(circle, rgba(109, 1, 182, 0.1) 0%, transparent 70%);
          transition: opacity 0.4s ease;
          opacity: 0;
        }
        .alumni-card:hover::before {
          opacity: 1;
        }
        .alumni-profile {
          display: flex;
          align-items: center;
          margin-bottom: 2.5rem;
          position: relative;
        }
        .avatar-container {
          position: relative;
          width: 6rem;
          height: 6rem;
          margin-right: 2rem;
        }
        .avatar-bg {
          width: 100%;
          height: 100%;
        }
        .avatar-container span {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          font-size: 2.5rem;
          font-weight: 700;
          color: #FFFFFF;
          text-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
        }
        .alumni-profile img {
          width: 6rem;
          height: 6rem;
          border-radius: 50%;
          object-fit: cover;
          border: 3px solid #E5E7EB;
          margin-right: 2rem;
          box-shadow: 0 6px 12px rgba(0, 0, 0, 0.1);
          transition: transform 0.3s ease;
        }
        .alumni-profile img:hover {
          transform: scale(1.05);
        }
        .alumni-profile h3 {
          font-family: 'Poppins', sans-serif;
          font-size: 2.25rem;
          font-weight: 700;
          color: #111827;
        }
        .alumni-details p, .alumni-details ul {
          font-size: 1rem;
          font-weight: 500;
          color: #6B7280;
          margin-bottom: 1.5rem;
        }
        .alumni-details ul {
          list-style: none;
          padding-left: 0;
        }
        .timeline {
          position: relative;
          padding-left: 3.5rem;
          margin-bottom: 2.5rem;
          margin-top: 2rem;
        }
        .timeline::before {
          content: '';
          position: absolute;
          left: 0.5rem;
          top: 0;
          bottom: 0;
          width: 8px;
          background: ${profileColor};
          border-radius: 4px;
          box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3), 
                      0 10px 28px rgba(109, 1, 182, 0.4);
          z-index: 5;
        }
        .timeline-item {
          position: relative;
          margin-bottom: 2.5rem;
          padding: 1.25rem;
          background: rgba(255, 255, 255, 0.95);
          border-radius: 1rem;
          transition: transform 0.3s ease, box-shadow 0.3s ease;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        }
        .timeline-item:hover {
          transform: translateX(12px);
          box-shadow: 0 8px 20px rgba(109, 1, 182, 0.2);
        }
        .timeline-item::before {
          content: '';
          position: absolute;
          left: -2.35rem;
          top: 1.25rem;
          width: 1.5rem;
          height: 1.5rem;
          background: ${profileColor};
          border-radius: 50%;
          border: 4px solid #FFFFFF;
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
        }
        .timeline-item p {
          margin: 0;
          font-size: 1rem;
          color: #6B7280;
          line-height: 1.6;
        }
        .timeline-item strong {
          color: #111827;
          font-weight: 600;
        }
        .links {
          position: relative;
          z-index: 20;
        }
        .links a {
          color: #3B82F6;
          font-weight: 600;
          text-decoration: none;
          margin-right: 1.5rem;
          display: inline-flex;
          align-items: center;
          transition: all 0.3s ease;
          cursor: pointer;
          pointer-events: auto;
          z-index: 20;
        }
        .links a:hover {
          color: #2563EB;
          transform: translateX(4px);
        }
        .links a[disabled] {
          color: #9CA3AF;
          cursor: not-allowed;
          pointer-events: none;
        }
        .job-title-list {
          list-style: none;
          padding-left: 0;
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          padding-top: 1rem;
          padding-bottom: 1rem;
        }
        .job-title-list::before {
          content: '';
          position: absolute;
          left: 50%;
          top: 2.5rem;
          bottom: 2.5rem;
          width: 6px;
          background: #8B5CF6;
          transform: translateX(-50%);
          border-radius: 3px;
          box-shadow: 0 2px 8px rgba(139, 92, 246, 0.3);
          z-index: 1;
        }
        .job-title-item {
          background: linear-gradient(45deg, #6d01b6ff, #9d00bdff);
          border-radius: 1rem;
          padding: 1.25rem;
          margin: 1.5rem 0;
          cursor: pointer;
          pointer-events: auto;
          transition: all 0.3s ease;
          position: relative;
          z-index: 10;
          box-shadow: 0 6px 16px rgba(109, 1, 182, 0.3),
                      0 0 20px rgba(109, 1, 182, 0.2);
          overflow: hidden;
          width: 80%;
          max-width: 500px;
          text-align: center;
        }
        .job-title-item::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: linear-gradient(45deg, rgba(255,255,255,0.1), transparent);
          transition: transform 0.5s ease;
          transform: translateX(-100%);
        }
        .job-title-item:hover::before {
          transform: translateX(100%);
        }
        .job-title-item:hover {
          background: linear-gradient(45deg, #9d00bdff, #6d01b6ff);
          transform: translateY(-5px);
          box-shadow: 0 10px 24px rgba(109, 1, 182, 0.4),
                      0 0 30px rgba(109, 1, 182, 0.3);
        }
        .job-title-item h4 {
          font-size: 1.3rem;
          font-weight: 600;
          color: #FFFFFF;
          margin: 0;
          text-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
          transition: transform 0.3s ease;
        }
        .job-title-item:hover h4 {
          transform: scale(1.02);
        }
        .job-title-item:not(:last-child)::after {
          content: '';
          position: absolute;
          bottom: -24px;
          left: 50%;
          transform: translateX(-50%);
          width: 16px;
          height: 16px;
          background: #8B5CF6;
          border-radius: 50%;
          border: 3px solid #FFFFFF;
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
          z-index: 12;
          transition: transform 0.3s ease;
        }
        .job-title-item:hover:not(:last-child)::after {
          transform: translateX(-50%) scale(1.2);
        }
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: rgba(0, 0, 0, 0.6);
          backdrop-filter: blur(6px);
          display: flex;
          justify-content: center;
          align-items: center;
          z-index: 1000;
          overflow: auto;
          padding: 1rem;
        }
        .modal-content {
          background: #FFFFFF;
          border-radius: 1.25rem;
          padding: 1.5rem;
          max-width: 700px;
          width: 100%;
          max-height: 80vh;
          overflow-y: auto;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
          position: relative;
          scrollbar-width: thin;
          scrollbar-color: #6d01b6ff #E5E7EB;
        }
        .modal-content::-webkit-scrollbar {
          width: 8px;
        }
        .modal-content::-webkit-scrollbar-track {
          background: #E5E7EB;
          border-radius: 4px;
        }
        .modal-content::-webkit-scrollbar-thumb {
          background: #6d01b6ff;
          border-radius: 4px;
        }
        .modal-content::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 6px;
          background: linear-gradient(90deg, #6d01b6ff, #9d00bdff);
          border-top-left-radius: 1.25rem;
          border-top-right-radius: 1.25rem;
        }
        .modal-close {
          position: absolute;
          top: 1rem;
          right: 1rem;
          cursor: pointer;
          color: #6B7280;
          transition: color 0.3s ease, transform 0.3s ease;
          z-index: 10;
        }
        .modal-close:hover {
          color: #9d00bdff;
          transform: rotate(90deg) scale(1.2);
        }
        .modal-job-title {
          font-size: 1.75rem;
          font-weight: 700;
          color: #111827;
          margin-bottom: 0.5rem;
        }
        .modal-company {
          font-size: 1.25rem;
          color: #10B981;
          font-weight: 600;
          margin-bottom: 0.5rem;
        }
        .modal-location {
          font-size: 1rem;
          color: #6B7280;
          margin-bottom: 1rem;
        }
        .modal-details {
          background: rgba(109, 1, 182, 0.05);
          border-radius: 0.75rem;
          padding: 1rem;
          margin-bottom: 1rem;
        }
        .modal-details dl {
          display: grid;
          gap: 0.75rem;
        }
        .modal-details dt {
          font-size: 0.95rem;
          font-weight: 600;
          color: #111827;
          display: flex;
          align-items: center;
        }
        .modal-details dd {
          font-size: 0.95rem;
          color: #6B7280;
          margin: 0;
          padding-left: 1.5rem;
        }
        .modal-details .skills {
          font-size: 0.9rem;
          line-height: 1.4;
          word-wrap: break-word;
        }
        .modal-details div:hover {
          background: rgba(109, 1, 182, 0.1);
          border-radius: 0.5rem;
          padding: 0.25rem;
        }
        .modal-description, .modal-qualifications {
          font-size: 1rem;
          color: #6B7280;
          margin-bottom: 1rem;
        }
        .modal-description strong, .modal-qualifications strong {
          color: #111827;
          font-weight: 600;
        }
        .modal-apply-button {
          background: linear-gradient(90deg, #6d01b6ff, #9d00bdff);
          color: #FFFFFF;
          padding: 0.75rem 2rem;
          border-radius: 0.75rem;
          text-decoration: none;
          font-size: 0.95rem;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          transition: all 0.3s ease;
          position: relative;
          overflow: hidden;
        }
        .modal-apply-button::before {
          content: '';
          position: absolute;
          top: 50%;
          left: 50%;
          width: 0;
          height: 0;
          background: rgba(255, 255, 255, 0.2);
          border-radius: 50%;
          transform: translate(-50%, -50%);
          transition: width 0.6s ease, height 0.6s ease;
        }
        .modal-apply-button:hover::before {
          width: 300px;
          height: 300px;
        }
        .modal-apply-button:hover {
          background: linear-gradient(90deg, #9d00bdff, #6d01b6ff);
          transform: scale(1.05);
        }
        .loading-spinner {
          border: 6px solid #E5E7EB;
          border-top: 6px solid #6d01b6ff;
          border-radius: 50%;
          width: 3.5rem;
          height: 3.5rem;
          animation: spin 0.8s linear infinite;
          margin: 2rem auto;
        }
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        .error-message {
          background: linear-gradient(135deg, #FFE4E6 0%, #FECACA 100%);
          border: 2px solid #F43F5E;
          border-radius: 1.5rem;
          padding: 2rem;
          text-align: center;
          font-weight: 600;
          color: #B91C1C;
          max-width: 800px;
          margin: 2rem auto;
        }
        .alumni-icon {
          fill: none;
          stroke: #6d01b6ff;
          stroke-width: 2;
        }
        @media (max-width: 640px) {
          .container {
            padding: 2rem 1rem;
          }
          .header h1 {
            font-size: 2.5rem;
          }
          .header p {
            font-size: 1rem;
          }
          .filter-card {
            padding: 1.5rem;
          }
          .alumni-card {
            padding: 1.5rem;
          }
          .modal-content {
            max-width: 90vw;
            padding: 1rem;
          }
          .modal-job-title {
            font-size: 1.5rem;
          }
          .modal-company {
            font-size: 1.125rem;
          }
          .modal-location {
            font-size: 0.875rem;
          }
          .modal-details {
            padding: 0.75rem;
          }
          .modal-details dt, .modal-details dd, .modal-description, .modal-qualifications {
            font-size: 0.875rem;
          }
          .modal-apply-button {
            padding: 0.5rem 1.5rem;
            font-size: 0.875rem;
          }
          .job-title-item {
            width: 90%;
          }
        }
      `}</style>

      <div className="svg-background">
        <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid meet">
          <defs>
            <radialGradient id="grad1" cx="50%" cy="50%" r="50%">
              <stop offset="0%" style={{ stopColor: '#6d01b6ff', stopOpacity: 0.6 }} />
              <stop offset="100%" style={{ stopColor: '#6d01b6ff', stopOpacity: 0.1 }} />
            </radialGradient>
            <radialGradient id="grad2" cx="50%" cy="50%" r="50%">
              <stop offset="0%" style={{ stopColor: '#9d00bdff', stopOpacity: 0.6 }} />
              <stop offset="100%" style={{ stopColor: '#9d00bdff', stopOpacity: 0.1 }} />
            </radialGradient>
            <filter id="glow">
              <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <rect x="0" y="0" width="1440" height="900" fill="url(#grad1)" opacity="0.1" />
          <circle cx="80" cy="120" r="15" className="particle filled glow" />
          <circle cx="180" cy="280" r="20" className="particle filled glow" />
          <circle cx="280" cy="180" r="18" className="particle outlined" />
          <circle cx="380" cy="580" r="12" className="particle filled glow" />
          <circle cx="480" cy="380" r="16" className="particle outlined" />
          <circle cx="580" cy="780" r="14" className="particle filled glow" />
          <circle cx="1080" cy="180" r="17" className="particle filled glow" />
          <circle cx="1180" cy="480" r="13" className="particle outlined" />
          <circle cx="1280" cy="280" r="15" className="particle filled glow" />
          <circle cx="1380" cy="680" r="12" className="particle outlined" />
          <circle cx="150" cy="400" r="14" className="particle filled glow" />
          <circle cx="250" cy="600" r="16" className="particle outlined" />
          <circle cx="1150" cy="350" r="13" className="particle filled glow" />
          <circle cx="1250" cy="650" r="15" className="particle outlined" />
          <circle cx="200" cy="500" r="11" className="particle filled glow" />
          <circle cx="300" cy="300" r="13" className="particle outlined" />
          <circle cx="1000" cy="400" r="12" className="particle filled glow" />
          <circle cx="1100" cy="600" r="14" className="particle outlined" />
          <circle cx="500" cy="200" r="10" className="particle filled glow" />
          <circle cx="600" cy="300" r="17" className="particle outlined" />
          <circle cx="700" cy="500" r="15" className="particle filled glow" />
          <path d="M80,150 Q140,100 200,150 T320,150" className="particle outlined" />
          <path d="M1080,200 Q1140,150 1200,200 T1320,200" className="particle outlined" />
        </svg>
      </div>

      <div className="container">
        <motion.div
          initial={{ opacity: 0, y: -60 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="header text-center mb-20"
        >
          <h1>Explore Our Alumni Network</h1>
          <p>Connect with our talented alumni and discover their professional journeys.</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
          className="filter-card mb-20"
        >
          <div className="filter-grid">
            <div className="input-group">
              <input
                type="text"
                name="companyName"
                value={filters.companyName}
                onChange={handleFilterChange}
                placeholder="Search by Company"
              />
              <Building2 className="alumni-icon" size={20} />
            </div>
            <div className="input-group">
              <input
                type="text"
                name="alumniName"
                value={filters.alumniName}
                onChange={handleFilterChange}
                placeholder="Search by Alumni Name"
              />
              <User className="alumni-icon" size={20} />
            </div>
            <div className="input-group">
              <input
                type="number"
                name="startYear"
                value={filters.startYear}
                onChange={handleFilterChange}
                placeholder="Start Year"
              />
              <Calendar className="alumni-icon" size={20} />
            </div>
            <div className="input-group">
              <input
                type="number"
                name="endYear"
                value={filters.endYear}
                onChange={handleFilterChange}
                placeholder="End Year"
              />
              <Calendar className="alumni-icon" size={20} />
            </div>
          </div>
          <div className="filter-actions">
            <label className="checkbox-label">
              <input
                type="checkbox"
                name="includeUnverified"
                checked={filters.includeUnverified}
                onChange={handleFilterChange}
              />
              Unverified Jobs
            </label>
            <button onClick={clearFilters} className="button button-clear">
              Clear Filter
            </button>
            <button onClick={() => fetchAlumni(filters, deptId)} className="button button-apply">
              Apply Filter
            </button>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.4, ease: 'easeOut' }}
        >
          {welcomeMessage && !loading && !error && (
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="welcome-message"
            >
              <Search className="welcome-icon" size={48} strokeWidth={2} />
              <h2>Discover Alumni</h2>
              <p>Use the filters above to find alumni by company, name, or years of experience.</p>
            </motion.div>
          )}
          {loading && <div className="loading-spinner"></div>}
          {error && <div className="error-message">{error}</div>}
          <AnimatePresence>
            {!welcomeMessage && alumni.length === 0 && !loading && !error && (
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="no-results"
              >
                <Search className="no-results-icon" size={48} strokeWidth={2} />
                <h2>No Alumni Found</h2>
                <p>Try adjusting your filters to discover matching alumni profiles.</p>
              </motion.div>
            )}
            {alumni.map((alumnus, index) => (
              <motion.div
                key={alumnus.regno || `alumnus-${index}`}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -30 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                className="alumni-card"
              >
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-10">
                  <div className="lg:col-span-2">
                    <div className="alumni-profile">
                      {alumnus.alumni_profile_picture ? (
                        <img
                          src={alumnus.alumni_profile_picture}
                          alt={alumnus.alumni_name || 'Unknown Alumni'}
                        />
                      ) : (
                        getDefaultAvatar(alumnus.alumni_name)
                      )}
                      <div>
                        <h3>{alumnus.alumni_name || 'Unknown Alumni'}</h3>
                        <p>{alumnus.alumni_email || 'N/A'}</p>
                      </div>
                    </div>
                    <div className="alumni-details">
                      <p style={{ marginBottom: '1.5rem' }}>
                        <strong><MapPin size={18} className="inline mr-2 alumni-icon" /> Location:</strong> {alumnus.alumni_location || 'N/A'}
                      </p>
                      <p style={{ marginBottom: '1.5rem' }}>
                        <strong><Phone size={18} className="inline mr-2 alumni-icon" /> Phone:</strong> {alumnus.alumni_phone || 'N/A'}
                      </p>
                      <p style={{ marginBottom: '1.5rem' }}>
                        <strong><Calendar size={18} className="inline mr-2 alumni-icon" /> DOB:</strong> {alumnus.alumni_dob ? new Date(alumnus.alumni_dob).toLocaleDateString() : 'N/A'}
                      </p>
                      <p style={{ marginBottom: '1.5rem' }}>
                        <strong><User size={18} className="inline mr-2 alumni-icon" /> About:</strong> {alumnus.alumni_about || 'N/A'}
                      </p>
                      <div style={{ marginBottom: '1.5rem' }}>
                        <strong><GraduationCap size={18} className="inline mr-2 alumni-icon" /> Education:</strong>
                        {alumnus.education_details && alumnus.education_details !== '[]' ? (
                          <ul>
                            {JSON.parse(alumnus.education_details).map((edu, idx) => (
                              <li key={idx} style={{ marginBottom: '1.5rem' }}>
                                <GraduationCap size={16} className="inline mr-2 alumni-icon" />
                                {edu.degree} at {edu.institution} ({edu.start_year} - {edu.end_year})
                              </li>
                            ))}
                          </ul>
                        ) : (
                          'N/A'
                        )}
                      </div>
                      <div style={{ marginBottom: '1.5rem' }}>
                        <strong><Briefcase size={18} className="inline mr-2 alumni-icon" /> Experience:</strong>
                        {alumnus.experience_details && alumnus.experience_details !== '[]' ? (
                          <div className="timeline">
                            {JSON.parse(alumnus.experience_details).map((exp, idx) => (
                              <div key={idx} className="timeline-item">
                                <p>
                                  <strong>{exp.role}</strong> at {exp.company_name}<br />
                                  ({exp.start_year} - {exp.end_year || 'Present'})<br />
                                  <span className="text-gray-500">{exp.responsibilities || 'N/A'}</span>
                                </p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          'N/A'
                        )}
                      </div>
                      <div className="links">
                        {alumnus.linkedin_url && (
                          <a
                            href={sanitizeUrl(alumnus.linkedin_url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            data-link-type="linkedin"
                            data-link-url={alumnus.linkedin_url}
                            title={`LinkedIn: ${alumnus.linkedin_url}`}
                          >
                            <Link2 size={18} className="inline mr-2 alumni-icon" /> LinkedIn
                          </a>
                        )}
                        {alumnus.github_url && (
                          <a
                            href={sanitizeUrl(alumnus.github_url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            data-link-type="github"
                            data-link-url={alumnus.github_url}
                            title={`GitHub: ${alumnus.github_url}`}
                          >
                            <Link2 size={18} className="inline mr-2 alumni-icon" /> GitHub
                          </a>
                        )}
                        {alumnus.portfolio_url && (
                          <a
                            href={sanitizeUrl(alumnus.portfolio_url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            data-link-type="portfolio"
                            data-link-url={alumnus.portfolio_url}
                            title={`Portfolio: ${alumnus.portfolio_url}`}
                          >
                            <Link2 size={18} className="inline mr-2 alumni-icon" /> Portfolio
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="lg:col-span-3">
                    <h2 className="text-2xl font-bold text-gray-900 mb-6 font-poppins">Jobs Posted</h2>
                    {alumnus.jobs && alumnus.jobs.length === 0 ? (
                      <p className="text-gray-600 italic">No jobs posted by this alumni.</p>
                    ) : (
                      <ul className="job-title-list">
                        {alumnus.jobs && alumnus.jobs.length > 0 ? (
                          alumnus.jobs.map((job, jobIndex) => (
                            <li 
                              key={job.job_id || `job-${index}-${jobIndex}`}
                              className="job-title-item" 
                              onClick={() => {
                                console.log('Job clicked:', job);
                                openModal(job);
                              }}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  console.log('Job clicked via keyboard:', job);
                                  openModal(job);
                                }
                              }}
                            >
                              <h4>{job.job_title || 'Untitled Job'}</h4>
                            </li>
                          ))
                        ) : (
                          <p className="text-gray-600 italic">No jobs available.</p>
                        )}
                      </ul>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      </div>
      <AnimatePresence>
        {modalOpen && selectedJob && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="modal-overlay"
            onClick={closeModal}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="modal-content"
              onClick={(e) => e.stopPropagation()}
            >
              <X className="modal-close" size={24} onClick={closeModal} />
              <h3 className="modal-job-title">{selectedJob.job_title || 'N/A'}</h3>
              <p className="modal-company"><Building2 size={18} className="inline mr-2 alumni-icon" /> {selectedJob.company_name || 'N/A'}</p>
              <p className="modal-location"><MapPin size={16} className="inline mr-2 alumni-icon" /> {selectedJob.location || 'N/A'}</p>
              <div className="modal-details">
                <dl>
                  <div>
                    <dt><Calendar size={16} className="inline mr-2 alumni-icon" /> Job Type:</dt>
                    <dd>{selectedJob.job_type || 'N/A'}</dd>
                  </div>
                  <div>
                    <dt><DollarSign size={16} className="inline mr-2 alumni-icon" /> Salary:</dt>
                    <dd>{selectedJob.salary_min && selectedJob.salary_max ? `$${selectedJob.salary_min} - $${selectedJob.salary_max} ${selectedJob.salary_negotiable ? '(Negotiable)' : ''}` : 'N/A'}</dd>
                  </div>
                  {selectedJob.stipend_min && (
                    <div>
                      <dt><Coins size={16} className="inline mr-2 alumni-icon" /> Stipend:</dt>
                      <dd>${selectedJob.stipend_min} - ${selectedJob.stipend_max} {selectedJob.stipend_based_on_performance ? '(Performance-based)' : ''}</dd>
                    </div>
                  )}
                  <div>
                    <dt><Calendar size={16} className="inline mr-2 alumni-icon" /> Deadline:</dt>
                    <dd>{selectedJob.application_deadline ? new Date(selectedJob.application_deadline).toLocaleDateString() : 'N/A'}</dd>
                  </div>
                  <div>
                    <dt><Clock size={16} className="inline mr-2 alumni-icon" /> Duration:</dt>
                    <dd>{selectedJob.duration_value && selectedJob.duration_type ? `${selectedJob.duration_value} ${selectedJob.duration_type}` : 'N/A'}</dd>
                  </div>
                  <div>
                    <dt><Code size={16} className="inline mr-2 alumni-icon" /> Skills:</dt>
                    <dd className="skills">{selectedJob.skills && selectedJob.skills !== '[]' ? JSON.parse(selectedJob.skills).join(', ') : 'N/A'}</dd>
                  </div>
                </dl>
              </div>
              <p className="modal-description"><strong>Description:</strong> {selectedJob.job_description || 'N/A'}</p>
              <p className="modal-qualifications"><strong>Qualifications:</strong> {selectedJob.qualifications || 'N/A'}</p>
              {selectedJob.application_url && (
                <a href={sanitizeUrl(selectedJob.application_url)} target="_blank" rel="noopener noreferrer" className="modal-apply-button">
                  Apply Now
                </a>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default AlumniSearch;