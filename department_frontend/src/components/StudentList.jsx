import { useState, useEffect, useMemo, memo } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeftIcon, 
  UserPlusIcon, 
  PencilIcon, 
  TrashIcon, 
  ArrowUpTrayIcon, 
  ArrowDownTrayIcon, 
  DocumentTextIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
  CalendarIcon,
  IdentificationIcon,
  PhoneIcon,
  HeartIcon,
  AcademicCapIcon,
  ChevronDownIcon,
  ChevronUpIcon
} from '@heroicons/react/24/outline';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable'; 

// Reusable Input Component - Defined outside to prevent re-creation
const InputField = memo(({ label, name, type, value, onChange, placeholder, required, startYearOptions, endYearOptions }) => {
  const getIcon = () => {
    switch(name) {
      case 'regno': return <IdentificationIcon className="w-5 h-5 text-purple-600" />;
      case 'name': return <UserPlusIcon className="w-5 h-5 text-purple-600" />;
      case 'email': return (
        <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l9-6 9 6v10a2 2 0 01-2 2H5a2 2 0 01-2-2V8z" />
        </svg>
      );
      case 'phone': return <PhoneIcon className="w-5 h-5 text-purple-600" />;
      case 'start_year':
      case 'end_year': return <CalendarIcon className="w-5 h-5 text-purple-600" />;
      case 'blood_group': return <HeartIcon className="w-5 h-5 text-purple-600" />;
      default: return null;
    }
  };

  return (
    <div className="relative mb-6">
      <label className="flex items-center gap-2 text-gray-800 font-semibold mb-3 text-base">
        {getIcon()}
        {label}
      </label>
      {(name === 'start_year' || name === 'end_year') ? (
        <>
          <input
            type="text"
            name={name}
            value={value}
            onChange={onChange}
            placeholder="Type or select year"
            list={`${name}-datalist`}
            className="block w-full p-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white shadow-sm transition-colors duration-200"
            required={required}
            autoComplete="off"
          />
          <datalist id={`${name}-datalist`}>
            {(name === 'start_year' ? startYearOptions : endYearOptions)?.filter(year => year !== '').map((year) => (
              <option key={year} value={year} />
            ))}
          </datalist>
        </>
      ) : (
        <input
          type={type}
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="block w-full p-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white shadow-sm transition-colors duration-200"
          required={required}
          autoComplete="off"
        />
      )}
    </div>
  );
});

InputField.displayName = 'InputField';

function StudentList({ departmentId, departmentName, degreeId, degreeName, onBack }) {
  const [students, setStudents] = useState([]);
  const [newStudent, setNewStudent] = useState({
    regno: '',
    name: '',
    email: '',
    phone: '',
    start_year: '',
    end_year: '',
    blood_group: '',
  });
  const [editingStudent, setEditingStudent] = useState(null);
  const [error, setError] = useState({ addEdit: '', delete: '', deleteAll: '', upload: '', downloadExcel: '', downloadPDF: '' });
  const [file, setFile] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState(null);
  const [showDeleteAllModal, setShowDeleteAllModal] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [entriesPerPage, setEntriesPerPage] = useState(10);
  const [filters, setFilters] = useState({
    search: '',
    startYear: '',
    endYear: '',
    bloodGroup: '',
    phone: '',
    email: '',
    degreeName: degreeName,
    departmentName: departmentName,
  });
  const [isFilterExpanded, setIsFilterExpanded] = useState(true);
  const [isPageLoading, setIsPageLoading] = useState(false);
  const [buttonLoading, setButtonLoading] = useState({
    add: false,
    update: false,
    delete: false,
    deleteAll: false,
    upload: false,
    downloadExcel: false,
    downloadPDF: false,
    downloadTemplate: false,
  });
  const [uploadProgress, setUploadProgress] = useState({ total: 0, current: 0, currentStudent: null, uploadedStudents: [] });
  const [deleteProgress, setDeleteProgress] = useState({ total: 0, current: 0 });
  const entriesOptions = [10, 25, 50, 100];

  // Animation variants
  const buttonVariants = {
    hover: { scale: 1.05, transition: { duration: 0.2 } },
    tap: { scale: 0.95 },
    disabled: { opacity: 0.6 },
    pulse: {
      scale: [1, 1.1, 1],
      transition: { duration: 0.5, repeat: Infinity, repeatType: 'loop' }
    }
  };

  const progressRowVariants = {
    initial: { opacity: 0, y: -20, scale: 0.9 },
    animate: { 
      opacity: 1, 
      y: 0, 
      scale: 1, 
      transition: { 
        duration: 0.5, 
        ease: 'easeOut',
        type: 'spring',
        stiffness: 100
      } 
    },
    exit: { 
      opacity: 0, 
      y: 20, 
      scale: 0.9, 
      transition: { duration: 0.3 } 
    }
  };

  const toastVariants = {
    hidden: { opacity: 0, x: 100 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.4, ease: 'easeOut' } },
    exit: { opacity: 0, x: 100, transition: { duration: 0.3 } },
  };

  // Toast notification handler
  const addToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 3000);
  };

  const fetchStudents = async () => {
    setIsPageLoading(true);
    try {
      const response = await axios.post('http://localhost:8000/api/get-students/', {
        department_id: departmentId,
        degree_id: degreeId,
      }, {
        withCredentials: true,
        headers: { 'Content-Type': 'application/json' },
      });
      if (response.data.status === 'success') {
        setStudents(response.data.students);
      } else {
        setError((prev) => ({ ...prev, addEdit: response.data.message || 'Failed to fetch students' }));
        addToast(response.data.message || 'Failed to fetch students', 'error');
      }
    } catch (err) {
      console.error('Error fetching students:', err.response?.data || err.message);
      setError((prev) => ({ ...prev, addEdit: 'Failed to fetch students' }));
      addToast('Failed to fetch students', 'error');
    } finally {
      setIsPageLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    if (editingStudent) {
      setEditingStudent({ ...editingStudent, [name]: value });
    } else {
      setNewStudent({ ...newStudent, [name]: value });
    }
  };

  const handleAddStudent = async (e) => {
    e.preventDefault();
    setError((prev) => ({ ...prev, addEdit: '' }));
    setButtonLoading((prev) => ({ ...prev, add: true }));
    try {
      const response = await axios.post('http://localhost:8000/api/add-student/', {
        department_id: departmentId,
        degree_id: degreeId,
        department_name: departmentName,
        degree_name: degreeName,
        ...newStudent,
      }, {
        withCredentials: true,
        headers: { 'Content-Type': 'application/json' },
      });
      if (response.data.status === 'success') {
        addToast('Student added successfully!');
        setNewStudent({
          regno: '',
          name: '',
          email: '',
          phone: '',
          start_year: '',
          end_year: '',
          blood_group: '',
        });
        setShowModal(false);
        fetchStudents();
      } else {
        setError((prev) => ({ ...prev, addEdit: response.data.message || 'Failed to add student' }));
        addToast(response.data.message || 'Failed to add student', 'error');
      }
    } catch (err) {
      console.error('Error adding student:', err.response?.data || err.message);
      setError((prev) => ({ ...prev, addEdit: err.response?.data?.message || 'Failed to add student' }));
      addToast(err.response?.data?.message || 'Failed to add student', 'error');
    } finally {
      setButtonLoading((prev) => ({ ...prev, add: false }));
    }
  };

    const handleDownloadTemplate = async () => {
  setError((prev) => ({ ...prev, downloadTemplate: '' }));
  setButtonLoading((prev) => ({ ...prev, downloadTemplate: true }));
  try {
    const response = await axios.get('http://localhost:8000/api/download-student-template/', {
      withCredentials: true,
      responseType: 'blob',
      onDownloadProgress: (progressEvent) => {
        const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        addToast(`Downloading Template: ${percentCompleted}%`, 'info');
      },
    });
    const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Student_Upload_Template.xlsx');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
    addToast('Template downloaded successfully!');
  } catch (err) {
    console.error('Error downloading template:', err.response?.data || err.message);
    setError((prev) => ({ ...prev, downloadTemplate: 'Failed to download template' }));
    addToast('Failed to download template', 'error');
  } finally {
    setButtonLoading((prev) => ({ ...prev, downloadTemplate: false }));
  }
};


  const handleEditStudent = (student) => {
    setEditingStudent(student);
    setShowModal(true);
  };

  const handleUpdateStudent = async (e) => {
    e.preventDefault();
    setError((prev) => ({ ...prev, addEdit: '' }));
    setButtonLoading((prev) => ({ ...prev, update: true }));
    try {
      const response = await axios.post('http://localhost:8000/api/update-student/', {
        student_id: editingStudent.id,
        ...editingStudent,
      }, {
        withCredentials: true,
        headers: { 'Content-Type': 'application/json' },
      });
      if (response.data.status === 'success') {
        addToast('Student updated successfully!');
        setEditingStudent(null);
        setShowModal(false);
        fetchStudents();
      } else {
        setError((prev) => ({ ...prev, addEdit: response.data.message || 'Failed to update student' }));
        addToast(response.data.message || 'Failed to update student', 'error');
      }
    } catch (err) {
      console.error('Error updating student:', err.response?.data || err.message);
      setError((prev) => ({ ...prev, addEdit: err.response?.data?.message || 'Failed to update student' }));
      addToast(err.response?.data?.message || 'Failed to update student', 'error');
    } finally {
      setButtonLoading((prev) => ({ ...prev, update: false }));
    }
  };

  const handleDeleteStudent = async () => {
    setError((prev) => ({ ...prev, delete: '' }));
    setButtonLoading((prev) => ({ ...prev, delete: true }));
    try {
      const response = await axios.post('http://localhost:8000/api/delete-student/', {
        student_id: studentToDelete,
      }, {
        withCredentials: true,
        headers: { 'Content-Type': 'application/json' },
      });
      if (response.data.status === 'success') {
        addToast('Student deleted successfully!');
        setShowDeleteModal(false);
        setStudentToDelete(null);
        fetchStudents();
      } else {
        setError((prev) => ({ ...prev, delete: response.data.message || 'Failed to delete student' }));
        addToast(response.data.message || 'Failed to delete student', 'error');
      }
    } catch (err) {
      console.error('Error deleting student:', err.response?.data || err.message);
      setError((prev) => ({ ...prev, delete: err.response?.data?.message || 'Failed to delete student' }));
      addToast(err.response?.data?.message || 'Failed to delete student', 'error');
    } finally {
      setButtonLoading((prev) => ({ ...prev, delete: false }));
    }
  };

  const handleDeleteAllStudents = async () => {
    setError((prev) => ({ ...prev, deleteAll: '' }));
    setButtonLoading((prev) => ({ ...prev, deleteAll: true }));
    setDeleteProgress({ total: students.length, current: 0 });
    try {
      const response = await axios.post('http://localhost:8000/api/delete-all-students/', {
        department_id: departmentId,
        degree_id: degreeId,
      }, {
        withCredentials: true,
        headers: { 'Content-Type': 'application/json' },
      });
      if (response.data.status === 'success') {
        for (let i = 1; i <= students.length; i++) {
          setDeleteProgress((prev) => ({ ...prev, current: i }));
          await new Promise((resolve) => setTimeout(resolve, 100)); // Simulate deletion progress
        }
        addToast('All students deleted successfully!');
        setShowDeleteAllModal(false);
        fetchStudents();
      } else {
        setError((prev) => ({ ...prev, deleteAll: response.data.message || 'Failed to delete all students' }));
        addToast(response.data.message || 'Failed to delete all students', 'error');
      }
    } catch (err) {
      console.error('Error deleting all students:', err.response?.data || err.message);
      setError((prev) => ({ ...prev, deleteAll: err.response?.data?.message || 'Failed to delete all students' }));
      addToast(err.response?.data?.message || 'Failed to delete all students', 'error');
    } finally {
      setButtonLoading((prev) => ({ ...prev, deleteAll: false }));
      setDeleteProgress({ total: 0, current: 0 });
    }
  };


const [showUploadModal, setShowUploadModal] = useState(false);

  const handleFileSelect = async (e) => {
  const selectedFile = e.target.files[0];
  if (!selectedFile) return;
  setFile(selectedFile);
  setError((prev) => ({ ...prev, upload: '' }));
  setButtonLoading((prev) => ({ ...prev, upload: true }));
  setShowUploadModal(false); // Auto-close the modal after file selection

  // Read Excel file to get records
  const reader = new FileReader();
  reader.onload = async (event) => {
    const data = new Uint8Array(event.target.result);
    const workbook = XLSX.read(data, { type: 'array' });
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    const jsonData = XLSX.utils.sheet_to_json(firstSheet);
    setUploadProgress({ total: jsonData.length, current: 0, currentStudent: null, uploadedStudents: [] });

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('department_id', departmentId);
    formData.append('degree_id', degreeId);
    try {
      const controller = new AbortController();
      // Simulate uploading records one by one for animation
      for (let i = 0; i < jsonData.length; i++) {
        setUploadProgress((prev) => ({
          ...prev,
          current: i + 1,
          currentStudent: jsonData[i],
          uploadedStudents: [...prev.uploadedStudents, jsonData[i]]
        }));
        await new Promise((resolve) => setTimeout(resolve, 300)); // Simulate delay for each record
      }
      const response = await axios.post('http://localhost:8000/api/upload-students-excel/', formData, {
        withCredentials: true,
        headers: { 'Content-Type': 'multipart/form-data' },
        signal: controller.signal,
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          addToast(`Uploading file: ${percentCompleted}%`, 'info');
        },
      });
      if (response.data.status === 'success') {
        addToast(`Successfully uploaded ${jsonData.length} students!`);
        setFile(null);
        e.target.value = '';
        fetchStudents();
        setUploadProgress({ total: 0, current: 0, currentStudent: null, uploadedStudents: [] });
      } else {
        setError((prev) => ({ ...prev, upload: response.data.message || 'Failed to upload file' }));
        addToast(response.data.message || 'Failed to upload file', 'error');
      }
    } catch (err) {
      if (err.name === 'AbortError') return;
      console.error('Error uploading file:', err.response?.data || err.message);
      setError((prev) => ({ ...prev, upload: err.response?.data?.message || 'Failed to upload file' }));
      addToast(err.response?.data?.message || 'Failed to upload file', 'error');
    } finally {
      setButtonLoading((prev) => ({ ...prev, upload: false }));
    }
  };
  reader.readAsArrayBuffer(selectedFile);
};

  const handleDownloadExcel = async () => {
    setError((prev) => ({ ...prev, downloadExcel: '' }));
    setButtonLoading((prev) => ({ ...prev, downloadExcel: true }));
    try {
      const response = await axios.post('http://localhost:8000/api/download-students-excel/', {
        department_id: departmentId,
        degree_id: degreeId,
      }, {
        withCredentials: true,
        headers: { 'Content-Type': 'application/json' },
        responseType: 'blob',
        onDownloadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          addToast(`Downloading Excel: ${percentCompleted}%`, 'info');
        },
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'students.xlsx');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      addToast('Excel downloaded successfully!');
    } catch (err) {
      console.error('Error downloading Excel:', err.response?.data || err.message);
      setError((prev) => ({ ...prev, downloadExcel: 'Failed to download Excel' }));
      addToast('Failed to download Excel', 'error');
    } finally {
      setButtonLoading((prev) => ({ ...prev, downloadExcel: false }));
    }
  };




const handleDownloadPDF = () => {
  setError((prev) => ({ ...prev, downloadPDF: '' }));
  setButtonLoading((prev) => ({ ...prev, downloadPDF: true }));
  try {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

    // Set font to a modern sans-serif
    doc.setFont('Helvetica', 'normal');

    // Header on all pages
    const addHeader = () => {
      doc.setFillColor(107, 33, 168); // Primary color: #6B21A8
      doc.rect(0, 0, 210, 20, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(14);
      doc.text(`Alumni Association Student List - ${departmentName} (${degreeName})`, 5, 12);
    };

    // Footer on all pages
    const addFooter = () => {
      const pageCount = doc.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(100, 100, 100);
        doc.text(
          `Page ${i} of ${pageCount} | Generated by Department of ${departmentName} Periyar University ${new Date().toLocaleDateString()}`,
          105,
          287,
          { align: 'center' }
        );
      }
    };

    // Table styling with jspdf-autotable
    addHeader();
    autoTable(doc, {
      startY: 30,
      head: [['Reg No', 'Name', 'Email', 'Phone', 'Department', 'Degree', 'Start Year', 'End Year', 'Blood Group']],
      body: filteredStudents.map((student) => [
        student.regno || '',
        student.name || '',
        student.email || '',
        student.phone || '',
        student.department_name || '',
        student.degree_name || '',
        student.start_year || '',
        student.end_year || '',
        student.blood_group || '',
      ]),
      theme: 'striped',
      styles: {
        font: 'Helvetica',
        fontSize: 8,
        cellPadding: 1.5, // Reduced padding
        textColor: [55, 65, 81], // Gray-900
        lineColor: [209, 213, 219], // Gray-300
        lineWidth: 0.1,
        overflow: 'linebreak', // Enable text wrapping
      },
      headStyles: {
        fillColor: [107, 33, 168], // Primary color: #6B21A8
        textColor: [255, 255, 255],
        fontSize: 9,
        fontStyle: 'bold',
        halign: 'center',
      },
      alternateRowStyles: {
        fillColor: [249, 250, 251], // Gray-50
      },
      columnStyles: {
        0: { cellWidth: 22 }, // Reg No
        1: { cellWidth: 29 }, // Name
        2: { cellWidth: 34 }, // Email
        3: { cellWidth: 20 }, // Phone
        4: { cellWidth: 28 }, // Department
        5: { cellWidth: 22 }, // Degree
        6: { cellWidth: 13 }, // Start Year
        7: { cellWidth: 13 }, // End Year
        8: { cellWidth: 14 }, // Blood Group
      },
      margin: { top: 30, left: 7.5, right: 7.5 }, // Reduced left margin
      didDrawPage: () => {
        addHeader();
      },
    });

    // Add footer after table
    addFooter();

    // Save the PDF
    doc.save(`Students_${departmentName}_${degreeName}.pdf`);
    addToast('PDF downloaded successfully!', 'success');
  } catch (err) {
    console.error('Error generating PDF:', err);
    setError((prev) => ({ ...prev, downloadPDF: 'Failed to generate PDF' }));
    addToast('Failed to generate PDF', 'error');
  } finally {
    setButtonLoading((prev) => ({ ...prev, downloadPDF: false }));
  }
};

 // Filter logic with useMemo for performance
  const filteredStudents = useMemo(() => {
    return students.filter((student) => {
      const searchLower = filters.search.toLowerCase();
      return (
        (student.regno.toLowerCase().includes(searchLower) ||
         student.name.toLowerCase().includes(searchLower) ||
         student.email.toLowerCase().includes(searchLower)) &&
        (filters.startYear === '' || student.start_year.toString() === filters.startYear) &&
        (filters.endYear === '' || student.end_year.toString() === filters.endYear) &&
        (filters.bloodGroup === '' || student.blood_group.toLowerCase() === filters.bloodGroup.toLowerCase()) &&
        (filters.phone === '' || student.phone.includes(filters.phone)) &&
        (filters.email === '' || student.email.toLowerCase().includes(filters.email.toLowerCase())) &&
        (filters.degreeName === ''||filters.degreeName === degreeName)
      
      );
    });
  }, [students, filters]);

  // Pagination logic
  const indexOfLastStudent = currentPage * entriesPerPage;
  const indexOfFirstStudent = indexOfLastStudent - entriesPerPage;
  const currentStudents = filteredStudents.slice(indexOfFirstStudent, indexOfLastStudent);
  const totalPages = Math.ceil(filteredStudents.length / entriesPerPage);

  const handlePageInput = (e) => {
    const value = e.target.value;
    if (value === '' || (/^\d+$/.test(value) && value >= 1 && value <= totalPages)) {
      setCurrentPage(Number(value) || 1);
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
    setCurrentPage(1);
  };

  // Dynamic year options based on current year
  const currentYear = new Date().getFullYear();
  const startYearOptions = ['', ...Array.from({ length: 26 }, (_, i) => currentYear - 25 + i)];
  const endYearOptions = ['', ...Array.from({ length: 26 }, (_, i) => currentYear - 25 + i)];

  // Filter options
  const bloodGroupOptions = ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];


  // Reusable TableRow Component
  const TableRow = ({ student, index }) => (
    <motion.tr
      className={`border-b border-gray-100 transition-all duration-200 ${index % 2 === 0 ? 'bg-white' : 'bg-violet-50/70'}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <td className="p-2 sm:p-4 text-xs sm:text-sm text-gray-900">{student.regno}</td>
      <td className="p-2 sm:p-4 text-xs sm:text-sm text-gray-900">{student.name}</td>
      <td className="p-2 sm:p-4 text-xs sm:text-sm text-gray-900">{student.email}</td>
      <td className="p-2 sm:p-4 text-xs sm:text-sm text-gray-900">{student.phone}</td>
      <td className="p-2 sm:p-4 text-xs sm:text-sm text-gray-900">{student.department_name}</td>
      <td className="p-2 sm:p-4 text-xs sm:text-sm text-gray-900">{student.degree_name}</td>
      <td className="p-2 sm:p-4 text-xs sm:text-sm text-gray-900">{student.start_year}</td>
      <td className="p-2 sm:p-4 text-xs sm:text-sm text-gray-900">{student.end_year}</td>
      <td className="p-2 sm:p-4 text-xs sm:text-sm text-gray-900">{student.blood_group}</td>
      <td className="p-2 sm:p-4 flex space-x-1 sm:space-x-2">
        <motion.button
          onClick={() => handleEditStudent(student)}
          className="action-button edit"
          whileHover={{ scale: 1.1, rotate: 5 }}
          whileTap={{ scale: 0.9 }}
        >
          <PencilIcon className="w-4 h-4 sm:w-5 sm:h-5 text-teal-600" />
        </motion.button>
        <motion.button
          onClick={() => {
            setStudentToDelete(student.id);
            setShowDeleteModal(true);
          }}
          className="action-button delete"
          whileHover={{ scale: 1.1, rotate: 5 }}
          whileTap={{ scale: 0.9 }}
        >
          <TrashIcon className="w-4 h-4 sm:w-5 sm:h-5 text-red-600" />
        </motion.button>
      </td>
    </motion.tr>
  );

  // Progress Row Component for Upload Animation
  const ProgressRow = ({ student, current, total, isUploaded = false }) => (
    <motion.tr
      className={`border-b border-gray-100 ${isUploaded ? 'bg-blue-50/50' : 'bg-green-50/50'}`}
      variants={progressRowVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      <td className="p-2 sm:p-4 text-xs sm:text-sm text-gray-900">{student.regno || 'N/A'}</td>
      <td className="p-2 sm:p-4 text-xs sm:text-sm text-gray-900">{student.name || 'N/A'}</td>
      <td className="p-2 sm:p-4 text-xs sm:text-sm text-gray-900">{student.email || 'N/A'}</td>
      <td className="p-2 sm:p-4 text-xs sm:text-sm text-gray-900">{student.phone || 'N/A'}</td>
      <td className="p-2 sm:p-4 text-xs sm:text-sm text-gray-900">{departmentName}</td>
      <td className="p-2 sm:p-4 text-xs sm:text-sm text-gray-900">{degreeName}</td>
      <td className="p-2 sm:p-4 text-xs sm:text-sm text-gray-900">{student.start_year || 'N/A'}</td>
      <td className="p-2 sm:p-4 text-xs sm:text-sm text-gray-900">{student.end_year || 'N/A'}</td>
      <td className="p-2 sm:p-4 text-xs sm:text-sm text-gray-900">{student.blood_group || 'N/A'}</td>
      <td className="p-2 sm:p-4 text-xs sm:text-sm text-gray-900 flex items-center gap-2">
        {isUploaded ? (
          <CheckCircleIcon className="w-4 h-4 sm:w-5 sm:h-5 text-green-600" />
        ) : (
          <motion.div
            className="w-3 h-3 sm:w-4 sm:h-4 border-2 border-green-600 border-t-transparent rounded-full animate-spin"
          />
        )}
        <span className="text-xs sm:text-sm">{isUploaded ? 'Uploaded' : `Uploading ${current}/${total}`}</span>
      </td>
    </motion.tr>
  );

  return (
    <div className="ml-0  min-h-screen overflow-x-hidden">
      <div className="w-full max-w-full">
      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');
          * {
            box-sizing: border-box;
          }
          body {
            font-family: 'Inter', sans-serif;
            overflow-x: hidden;
            max-width: 100vw;
          }
          html {
            overflow-x: hidden;
            max-width: 100vw;
          }
          .gradient-text {
            background: linear-gradient(90deg, #6B21A8,rgb(76, 5, 168));
            -webkit-background-clip: text;
            background-clip: text;
            color: transparent;
            background-size: 200%;
            animation: gradientShift 3s ease infinite;
          }
          @keyframes gradientShift {
            0% { background-position: 0% 50%; }
            50% { background-position: 100% 50%; }
            100% { background-position: 0% 50%; }
          }
          .card {
            background: white;
            border-radius: 20px;
            border: 1px solid rgba(0, 0, 0, 0.05);
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
            position: relative;
            overflow: hidden;
            transition: all 0.4s ease;
          }
          .card:hover {
            transform: translateY(-6px);
            box-shadow: 0 12px 48px rgba(107, 33, 168, 0.2);
          }
          .card::before {
            content: '';
            position: absolute;
            inset: 0;
            background: linear-gradient(135deg, rgba(168, 85, 247, 0.1), rgba(236, 72, 153, 0.1));
            opacity: 0.3;
            z-index: -1;
            transition: opacity 0.5s ease;
          }
          .card:hover::before {
            opacity: 0.5;
          }
          .action-button {
            position: relative;
            border-radius: 50%;
            width: 40px;
            height: 40px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: transparent;
            transition: all 0.3s ease;
          }
          .action-button.edit svg {
            color: #6B21A8;
          }
          .action-button.edit:hover svg {
            color: #4C1D95;
            transform: scale(1.2) rotate(10deg);
            filter: drop-shadow(0 3px 6px rgba(107, 33, 168, 0.4));
          }
          .action-button.delete svg {
            color: #F43F5E;
            filter: drop-shadow(0 2px 4px rgba(244, 63, 94, 0.3));
          }
          .action-button.delete:hover svg {
            color: #E11D48;
            transform: scale(1.2) rotate(10deg);
            filter: drop-shadow(0 3px 6px rgba(244, 63, 94, 0.4));
          }
          .modal-overlay {
            position: fixed;
            inset: 0;
            background: rgba(0, 0, 0, 0.75);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 1000;
            backdrop-filter: blur(10px);
          }
          .modal-content {
            background: linear-gradient(145deg, #FFFFFF, #F8FAFC);
            border-radius: 24px;
            padding: 32px;
            box-shadow: 0 15px 60px rgba(0, 0, 0, 0.3);
            max-width: 600px;
            width: 90%;
            position: relative;
            overflow: hidden;
          }
          .modal-content::before {
            content: '';
            position: absolute;
            inset: 0;
            background: linear-gradient(145deg, rgba(168, 85, 247, 0.15), rgba(236, 72, 153, 0.15));
            z-index: -1;
           
          }
        
          .modal-button {
            position: relative;
            border-radius: 12px;
            padding: 12px 24px;
            font-weight: 600;
            color: white;
            transition: all 0.3s ease;
            overflow: hidden;
            box-shadow: 0 4px 15px var(--shadow-color);
            background-size: 200%;
          }
          .modal-button:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 20px var(--shadow-color);
            background-position: 100% 50%;
          }
          .modal-button.submit {
            background: linear-gradient(90deg, #6B21A8, #D946EF);
          }
          .modal-button.cancel {
            background: linear-gradient(90deg, #6B7280, #4B5563);
          }
          .modal-button.delete {
            background: linear-gradient(90deg, #F43F5E, #EC4899);
          }
          .modal-button:disabled {
            opacity: 0.5;
            cursor: not-allowed;
          }
          .modal-button .spinner {
            border: 2px solid rgba(255, 255, 255, 0.3);
            border-top: 2px solid white;
            border-radius: 50%;
            width: 16px;
            height: 16px;
            animation: spin 1s linear infinite;
            margin-right: 8px;
          }
          .toast {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 12px 24px;
            border-radius: 16px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            margin-bottom: 12px;
            font-weight: 500;
            color: white;
            position: relative;
            overflow: hidden;
            z-index: 2000;
          }
          .toast.success {
            background: linear-gradient(90deg, #10B981, #34D399);
          }
          .toast.error {
            background: linear-gradient(90deg, #F43F5E, #EC4899);
          }
          .toast.info {
            background: linear-gradient(90deg, #3B82F6, #60A5FA);
          }
          .toast::before {
            content: '';
            position: absolute;
            top: 0;
            left: -100%;
            width: 100%;
            height: 100%;
            background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent);
            transition: left 0.6s ease;
          }
          .toast:hover::before {
            left: 100%;
          }
          .table-header {
            background: linear-gradient(90deg, #6B21A8, #A855F7);
            color: white;
            position: sticky;
            top: 0;
            z-index: 10;
          }
          .table-header th {
            padding: 16px;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.08em;
            font-size: 0.9rem;
          }
          .action-button-container {
            display: flex;
            justify-content: flex-end;
            align-items: center;
            flex-wrap: wrap;
            gap: 12px;
            padding: 16px;
            border-radius: 16px;
          }
          .action-button-group {
            display: flex;
            flex-wrap: wrap;
            gap: 12px;
            align-items: center;
          }
          .upload-button, .download-excel-button, .download-pdf-button, .delete-all-button, .add-student-button {
            border-radius: 12px;
            padding: 12px 24px;
            font-weight: 600;
            color: white;
            transition: all 0.3s ease;
            position: relative;
            overflow: hidden;
            box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
            background-size: 200%;
            display: flex;
            align-items: center;
            gap: 8px;
          }
          .upload-button {
            background: linear-gradient(90deg, #10B981, #34D399);
            position: relative;
          }
          .upload-button::before {
            content: '';
            position: absolute;
            inset: 0;
            background: linear-gradient(45deg, rgba(255, 255, 255, 0.2), transparent, rgba(255, 255, 255, 0.2));
            opacity: 0;
            transition: opacity 0.3s ease;
          }
          .upload-button:hover::before {
            opacity: 1;
          }
          .upload-button:hover {
            background: linear-gradient(90deg, #059669, #10B981);
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(16, 185, 129, 0.4);
          }
          .upload-button:active::after {
            content: '';
            position: absolute;
            top: 50%;
            left: 50%;
            width: 0;
            height: 0;
            background: rgba(255, 255, 255, 0.3);
            border-radius: 50%;
            transform: translate(-50%, -50%);
            animation: ripple 0.6s ease-out;
          }
          .download-excel-button {
            background: linear-gradient(90deg, #F43F5E, #EC4899);
          }
          .download-excel-button:hover {
            background: linear-gradient(90deg, #E11D48, #F43F5E);
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(244, 63, 94, 0.4);
          }
          .download-pdf-button {
            background: linear-gradient(90deg, #6B21A8, #A855F7);
          }
          .download-pdf-button:hover {
            background: linear-gradient(90deg, #4C1D95, #7C3AED);
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(139, 92, 246, 0.4);
          }
          .delete-all-button {
            background: linear-gradient(90deg, #EF4444, #F87171);
            position: relative;
          }
          .delete-all-button::before {
            content: '';
            position: absolute;
            inset: 0;
            background: linear-gradient(45deg, rgba(255, 255, 255, 0.2), transparent, rgba(255, 255, 255, 0.2));
            opacity: 0;
            transition: opacity 0.3s ease;
          }
          .delete-all-button:hover::before {
            opacity: 1;
          }
          .delete-all-button:hover {
            background: linear-gradient(90deg, #DC2626, #EF4444);
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(239, 68, 68, 0.4);
          }
          .delete-all-button:active::after {
            content: '';
            position: absolute;
            top: 50%;
            left: 50%;
            width: 0;
            height: 0;
            background: rgba(255, 255, 255, 0.3);
            border-radius: 50%;
            transform: translate(-50%, -50%);
            animation: ripple 0.6s ease-out;
          }
          .add-student-button {
            background: linear-gradient(90deg, #4C1D95, #7C3AED);
          }
          .add-student-button:hover {
            background: linear-gradient(90deg, #6B21A8, rgb(44, 0, 51));
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(139, 92, 246, 0.4);
          }
          .button-spinner {
            border: 2px solid rgba(255, 255, 255, 0.3);
            border-top: 2px solid white;
            border-radius: 50%;
            width: 16px;
            height: 16px;
            animation: spin 1s linear infinite;
            margin-right: 8px;
          }
          .pagination-button {
            background: linear-gradient(90deg, #6B21A8, #A855F7);
            color: white;
            border-radius: 12px;
            padding: 8px 12px;
            font-weight: 600;
            transition: all 0.3s ease;
            display: flex;
            align-items: center;
            justify-content: center;
            width: 40px;
            height: 40px;
          }
          .pagination-button:hover {
            background: linear-gradient(90deg, #4C1D95, #7C3AED);
            transform: translateY(-2px);
          }
          .pagination-button:disabled {
            background: linear-gradient(90deg, #D1D5DB, #9CA3AF);
            cursor: not-allowed;
            opacity: 0.6;
          }
          .page-input {
            width: 60px;
            text-align: center;
            border: 1px solid #D1D5DB;
            border-radius: 12px;
            padding: 8px;
            background: white;
            font-weight: 600;
            color: #374151;
            transition: all 0.3s ease;
          }
          .page-input:focus {
            outline: none;
            border-color: #6B21A8;
          }
          .filter-card {
            background: linear-gradient(145deg, #FFFFFF, #F8FAFC);
            border-radius: 16px;
            padding: 24px;
            box-shadow: 0 6px 20px rgba(0, 0, 0, 0.1);
            transition: all 0.3s ease;
          }
          .filter-card:hover {
            transform: translateY(-4px);
            box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
          }
          .filter-input, .filter-select {
            border: 1px solid #D1D5DB;
            border-radius: 12px;
            padding: 12px 16px 12px 36px;
            background: white;
            transition: all 0.3s ease;
            font-weight: 500;
            color: #374151;
            width: 100%;
          }
          .filter-input:focus, .filter-select:focus {
            outline: none;
            border-color: #6B21A8;
            box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.2);
          }
          .filter-icon {
            position: absolute;
            left: 12px;
            top: 50%;
            transform: translateY(-50%);
            width: 20px;
            height: 20px;
            color: #6B7280;
          }
          .filter-button {
            background: linear-gradient(90deg, #6B21A8, #A855F7);
            color: white;
            border-radius: 12px;
            padding: 12px 24px;
            font-weight: 600;
            margin-left:5px;
            transition: all 0.3s ease;
            position: relative;
            overflow: hidden;
            box-shadow: 0 4px 15px rgba(139, 92, 246, 0.3);
          }
          .filter-button:hover {
            transform: translateY(-2px);
            background: linear-gradient(90deg, #4C1D95, #7C3AED);
            box-shadow: 0 6px 20px rgba(139, 92, 246, 0.4);
          }
          .action-section {
            display: flex;
            justify-content: space-between;
            align-items: center;
            flex-wrap: wrap;
            gap: 16px;
          }
          .filter-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            cursor: pointer;
            padding-bottom: 16px;
          }
          table tr {
            font-weight: 600;
          }
          .page-loading-overlay {
            position: fixed;
            inset: 0;
            background: rgba(0, 0, 0, 0.7);
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            z-index: 2000;
            backdrop-filter: blur(8px);
          }
          .page-spinner {
            border: 6px solid rgba(255, 255, 255, 0.3);
            border-top: 6px solid #A855F7;
            border-radius: 50%;
            width: 60px;
            height: 60px;
            animation: spin 1s linear infinite;
          }
          .loading-text {
            color: white;
            font-weight: 600;
            font-size: 1.2rem;
            margin-top: 16px;
            animation: pulse 2s ease-in-out infinite;
          }
          .progress-container {
            position: absolute;
            bottom: 0;
            left: 0;
            width: 100%;
            height: 4px;
            background: rgba(255, 255, 255, 0.2);
            overflow: hidden;
          }
          .progress-bar {
            height: 100%;
            background: linear-gradient(90deg, #FFFFFF, #A5B4FC);
            transition: width 0.3s ease;
          }
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
          @keyframes pulse {
            0%, 100% { opacity: 0.7; }
            50% { opacity: 1; }
          }
          @keyframes ripple {
            0% {
              width: 0;
              height: 0;
              opacity: 0.5;
            }
            100% {
              width: 200px;
              height: 200px;
              opacity: 0;
            }
          }
            .custom-select {
  position: relative;
  border: 1px solid #D1D5DB;
  border-radius: 12px;
  padding: 12px 40px 12px 36px;
  background: white;
  transition: all 0.3s ease;
  font-weight: 500;
  color: #374151;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
  background: linear-gradient(145deg, #FFFFFF, #F8FAFC);
}

.custom-select:focus {
  border-color: #6B21A8;
  box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.2), 0 4px 12px rgba(107, 33, 168, 0.1);
  outline: none;
}

.custom-select.select-active {
  border-color: #6B21A8;
  box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.2);
}

.custom-select::after {
  content: '';
  position: absolute;
  top: 50%;
  right: 12px;
  width: 0;
  height: 0;
  border-left: 5px solid transparent;
  border-right: 5px solid transparent;
  border-top: 5px solid #6B7280;
  transition: transform 0.3s ease;
}

.custom-select.select-active::after {
  transform: rotate(180deg);
}

.custom-select:hover {
  border-color: #A855F7;
  box-shadow: 0 4px 12px rgba(107, 33, 168, 0.2);
  background: linear-gradient(145deg, #F8FAFC, #FFFFFF);
}

.custom-select option {
  background: #FFFFFF;
  color: #374151;
  font-weight: 500;
  padding: 10px;
}

.custom-select::-webkit-calendar-picker-indicator {
  display: none;
}

.filter-input-container {
  position: relative;
  group: ;
}

.filter-input-container .filter-icon {
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: #6B7280;
  transition: color 0.3s ease;
}

.filter-input-container:hover .filter-icon {
  color: #6B21A8;
}

 .modal-overlay-upload  {
      position: fixed;
      inset: 0;
      background: rgba(10, 10, 10, 0.97);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      backdrop-filter: blur(10px);
      overflow-y: auto;
    }
    .modal-content-upload  {
      background: linear-gradient(145deg, #FFFFFF, #F8FAFC);
      border-radius: 24px;
      padding: 32px;
      box-shadow: 0 15px 60px rgba(85, 83, 83, 0.3);
      max-width: 600px;
      width: 90%;
      position: relative;
      overflow-y: scroll;
      max-height: 80vh;
      min-height: 85vh; /* Ensure enough content to test scrollbar */
      scrollbar-width: thin; /* Firefox */
      scrollbar-color:rgb(59, 59, 59) #E5E7EB; /* Firefox */
    }
    .modal-content-upload ::-webkit-scrollbar {
      width: 8px;
    }
    .modal-content::-webkit-scrollbar-track {
      background: #E5E7EB;
      border-radius: 4px;
    }
    .modal-content-upload ::-webkit-scrollbar-thumb {
      background: #A855F7;
      border-radius: 4px;
    }
    .modal-content-upload ::-webkit-scrollbar-thumb:hover {
      background: #7C3AED;
    }
    .modal-content-upload ::before {
      content: '';
      position: absolute;
      inset: 0;
      z-index: -1;
      animation: subtlePulse 4s infinite ease-in-out;
    }
     .download-template-button {
      background: linear-gradient(90deg, #3B82F6, #60A5FA);
      border-radius: 12px;
      padding: 12px 24px;
      font-weight: 600;
      color: white;
      transition: all 0.3s ease;
      position: relative;
      overflow: hidden;
      box-shadow: 0 4px 15px rgba(59, 130, 246, 0.3);
      background-size: 200%;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .download-template-button:hover {
      background: linear-gradient(90deg, #2563EB, #3B82F6);
      transform: translateY(-2px);
      box-shadow: 0 6px 20px rgba(59, 130, 246, 0.4);
    }
    .download-template-button:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
    .download-template-button .button-spinner {
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-top: 2px solid white;
      border-radius: 50%;
      width: 16px;
      height: 16px;
      animation: spin 1s linear infinite;
      margin-right: 8px;
    }
        `}
      </style>
      <div className="w-full relative">
        {isPageLoading && (
          <motion.div
            className="page-loading-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <div className="page-spinner"></div>
            <span className="loading-text">Loading...</span>
          </motion.div>
        )}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9 }}
          className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 sm:mb-8 gap-4"
        >
          <div className="flex items-center gap-2 sm:gap-4">
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold gradient-text">
              Manage Students - {degreeName}
            </h2>
          </div>
        </motion.div>

        {/* Action Buttons Card */}
        <motion.div
          className="action-button-container mb-6 sm:mb-8"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7 }}
        >
          <div className="action-button-group grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <motion.button
              onClick={() => setShowModal(true)}
              className="add-student-button flex items-center justify-center gap-2 text-sm sm:text-base"
              whileHover="hover"
              whileTap="tap"
              variants={buttonVariants}
              disabled={buttonLoading.add || buttonLoading.update}
            >
              {buttonLoading.add ? (
                <>
                  <div className="button-spinner"></div>
                  <span className="hidden sm:inline">Adding...</span>
                  <span className="sm:hidden">Adding...</span>
                </>
              ) : (
                <>
                  <UserPlusIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span className="hidden sm:inline">Add Student</span>
                  <span className="sm:hidden">Add</span>
                </>
              )}
            </motion.button>
            <motion.button
  onClick={() => setShowUploadModal(true)}
  className="upload-button flex items-center justify-center gap-2 text-sm sm:text-base"
  whileHover="hover"
  whileTap="tap"
  animate={buttonLoading.upload ? 'pulse' : {}}
  variants={buttonVariants}
  disabled={buttonLoading.upload}
>
  {buttonLoading.upload ? (
    <>
      <div className="button-spinner"></div>
      <span className="hidden sm:inline">Uploading...</span>
      <span className="sm:hidden">Upload...</span>
    </>
  ) : (
    <>
      <ArrowUpTrayIcon className="w-4 h-4 sm:w-5 sm:h-5" />
      <span className="hidden sm:inline">Upload Excel</span>
      <span className="sm:hidden">Upload</span>
    </>
  )}
</motion.button>
            <motion.button
              onClick={handleDownloadExcel}
              className="download-excel-button flex items-center justify-center gap-2 text-sm sm:text-base"
              whileHover="hover"
              whileTap="tap"
              variants={buttonVariants}
              disabled={buttonLoading.downloadExcel}
            >
              {buttonLoading.downloadExcel ? (
                <>
                  <div className="button-spinner"></div>
                  <span className="hidden sm:inline">Downloading...</span>
                  <span className="sm:hidden">Excel...</span>
                </>
              ) : (
                <>
                  <ArrowDownTrayIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span className="hidden sm:inline">Download Excel</span>
                  <span className="sm:hidden">Excel</span>
                </>
              )}
            </motion.button>
            <motion.button
  onClick={handleDownloadPDF}
  className="download-pdf-button flex items-center justify-center gap-2 text-sm sm:text-base"
  whileHover="hover"
  whileTap="tap"
  variants={buttonVariants}
  disabled={buttonLoading.downloadPDF}
>
  {buttonLoading.downloadPDF ? (
    <>
      <div className="button-spinner"></div>
      <span className="hidden sm:inline">Generating...</span>
      <span className="sm:hidden">PDF...</span>
    </>
  ) : (
    <>
      <DocumentTextIcon className="w-4 h-4 sm:w-5 sm:h-5" />
      <span className="hidden sm:inline">Download PDF</span>
      <span className="sm:hidden">PDF</span>
    </>
  )}
</motion.button>
            <motion.button
              onClick={() => setShowDeleteAllModal(true)}
              className="delete-all-button flex items-center justify-center gap-2 relative text-sm sm:text-base"
              whileHover="hover"
              whileTap="tap"
              animate={buttonLoading.deleteAll ? 'pulse' : {}}
              variants={buttonVariants}
              disabled={buttonLoading.deleteAll || filteredStudents.length === 0}
            >
              {buttonLoading.deleteAll ? (
                <>
                  <div className="button-spinner"></div>
                  <span className="hidden sm:inline">Deleting...</span>
                  <span className="sm:hidden">Delete...</span>
                  <span className="progress-text text-xs">
                    {deleteProgress.current}/{deleteProgress.total}
                  </span>
                  <div className="progress-container">
                    <motion.div
                      className="progress-bar"
                      initial="initial"
                      animate="animate"
                      variants={{
                        initial: { width: 0, opacity: 0 },
                        animate: { width: '100%', opacity: 1, transition: { duration: 0.5 } },
                        exit: { opacity: 0, transition: { duration: 0.3 } }
                      }}
                      style={{ width: `${(deleteProgress.current / deleteProgress.total) * 100}%` }}
                    />
                  </div>
                </>
              ) : (
                <>
                  <TrashIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span className="hidden sm:inline">Delete All</span>
                  <span className="sm:hidden">Delete</span>
                </>
              )}
            </motion.button>
          </div>
          {(error.upload || error.downloadExcel || error.downloadPDF) && (
            <motion.p
              className="text-red-600 mt-4 text-xs sm:text-sm font-medium flex items-center gap-2"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <ExclamationCircleIcon className="w-4 h-4 sm:w-5 sm:h-5 text-red-600" />
              {error.upload || error.downloadExcel || error.downloadPDF}
            </motion.p>
          )}
        </motion.div>

        {/* Filter Card */}
        <motion.div
          className="filter-card mb-6 sm:mb-8"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7 }}
        >
          <div 
            className="filter-header cursor-pointer"
            onClick={() => setIsFilterExpanded(!isFilterExpanded)}
          >
            <h3 className="text-lg sm:text-xl lg:text-2xl font-semibold gradient-text">
              Advanced Filters
            </h3>
            <motion.div
              animate={{ rotate: isFilterExpanded ? 0 : -180 }}
              transition={{ duration: 0.3 }}
            >
              {isFilterExpanded ? (
                <ChevronUpIcon className="w-5 h-5 sm:w-6 sm:h-6 text-gray-600" />
              ) : (
                <ChevronDownIcon className="w-5 h-5 sm:w-6 sm:h-6 text-gray-600" />
              )}
            </motion.div>
          </div>
          <AnimatePresence>
            {isFilterExpanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-4">
                  <div className="relative">
                    <MagnifyingGlassIcon className="filter-icon" />
                    <input
                      type="text"
                      name="search"
                      value={filters.search}
                      onChange={handleFilterChange}
                      placeholder="Reg No, Name, or Email"
                      className="filter-input"
                    />
                  </div>
                  <div className="relative">
                  <CalendarIcon className="filter-icon" />
                  <input
                  type="text"
                  name="startYear"
                  value={filters.startYear}
                  onChange={handleFilterChange}
                  placeholder="Type or select Start Year"
                  list="startYear-datalist"
                  className="filter-input"
                  />
                <datalist id="startYear-datalist">
                {startYearOptions.filter(year => year !== '').map((year) => (
                <option key={year} value={year} />
                 ))}
                </datalist>
                </div>
                <div className="relative">
                <CalendarIcon className="filter-icon" />
                <input
                  type="text"
                  name="endYear"
                  value={filters.endYear}
                  onChange={handleFilterChange}
                  placeholder="Type or select End Year"
                  list="endYear-datalist"
                  className="filter-input"
                 />
                 <datalist id="endYear-datalist">
                 {endYearOptions.filter(year => year !== '').map((year) => (
                   <option key={year} value={year} />
                  ))}
                  </datalist>
                  </div>
                  <div className="relative">
                    <HeartIcon className="filter-icon" />
                    <select
                      name="bloodGroup"
                      value={filters.bloodGroup}
                      onChange={handleFilterChange}
                      className="filter-input appearance-none"
                    >
                      {bloodGroupOptions.map((option) => (
                        <option key={option} value={option}>{option || 'Select Blood Group'}</option>
                      ))}
                    </select>
                  </div>
                  <div className="relative">
                    <PhoneIcon className="filter-icon" />
                    <input
                      type="text"
                      name="phone"
                      value={filters.phone}
                      onChange={handleFilterChange}
                      placeholder="Phone"
                      className="filter-input"
                    />
                  </div>
                  <div className="relative">
                    <svg className="filter-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l9-6 9 6v10a2 2 0 01-2 2H5a2 2 0 01-2-2V8z" />
                    </svg>
                    <input
                      type="text"
                      name="email"
                      value={filters.email}
                      onChange={handleFilterChange}
                      placeholder="Email"
                      className="filter-input"
                    />
                  </div>
                  <div className="relative">
                  <AcademicCapIcon className="filter-icon" />
                  <input
                      type="text"
                      name="departmentName"
                      value={filters.departmentName}
                      onChange={handleFilterChange}
                      readOnly
                      placeholder="Department Name"
                      className="filter-input"
                  />
                  </div>
                  <div className="relative">
                    <AcademicCapIcon className="filter-icon" />
                    <input
                      type="text"
                      name="degreeName"
                      value={filters.degreeName}
                      onChange={handleFilterChange}
                      readOnly
                      placeholder="Degree Name"
                      className="filter-input"
                    />
                  </div>
                </div>
                <motion.button
                  onClick={() => setFilters({ search: '', startYear: '', endYear: '', bloodGroup: '', phone: '', email: '', departmentName: departmentName,degreeName: degreeName })}
                  className="filter-button mt-4 sm:mt-6 flex items-center justify-center gap-2 text-sm sm:text-base w-full sm:w-auto"
                  whileHover="hover"
                  whileTap="tap"
                  variants={buttonVariants}
                >
                  <XMarkIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                  Clear Filters
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Student List */}
        <motion.div
          className="card p-4 sm:p-6 lg:p-8"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7 }}
        >
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 sm:mb-6 gap-3 sm:gap-4">
            <h3 className="text-lg sm:text-xl lg:text-2xl font-semibold gradient-text">Students</h3>
            <div className="flex items-center gap-2 sm:gap-4 w-full sm:w-auto">
              <label className="text-gray-600 font-medium text-sm sm:text-base whitespace-nowrap">Show:</label>
              <select
                value={entriesPerPage}
                onChange={(e) => {
                  setEntriesPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="p-2 border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm sm:text-base flex-1 sm:flex-none"
              >
                {entriesOptions.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </div>
          </div>
          {filteredStudents.length > 0 || uploadProgress.uploadedStudents.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px]">
                <thead className="table-header">
                  <tr>
                    <th className="text-xs sm:text-sm">Reg No</th>
                    <th className="text-xs sm:text-sm">Name</th>
                    <th className="text-xs sm:text-sm">Email</th>
                    <th className="text-xs sm:text-sm">Phone</th>
                    <th className="text-xs sm:text-sm">Department</th>
                    <th className="text-xs sm:text-sm">Degree</th>
                    <th className="text-xs sm:text-sm">Start Year</th>
                    <th className="text-xs sm:text-sm">End Year</th>
                    <th className="text-xs sm:text-sm">Blood Group</th>
                    <th className="text-xs sm:text-sm">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence>
                    {uploadProgress.uploadedStudents.map((student, index) => (
                      <ProgressRow
                        key={`progress-${index}`}
                        student={student}
                        current={index + 1}
                        total={uploadProgress.total}
                        isUploaded={index < uploadProgress.current - 1}
                      />
                    ))}
                    {uploadProgress.currentStudent && uploadProgress.current > 0 && (
                      <ProgressRow
                        key={`progress-current-${uploadProgress.current}`}
                        student={uploadProgress.currentStudent}
                        current={uploadProgress.current}
                        total={uploadProgress.total}
                        isUploaded={false}
                      />
                    )}
                    {currentStudents.map((student, index) => (
                      <TableRow key={student.id} student={student} index={index} />
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
              {/* Pagination */}
              <div className="flex flex-col sm:flex-row justify-center items-center mt-4 sm:mt-6 gap-3 sm:gap-4">
                <div className="flex items-center gap-2 sm:gap-4">
                  <motion.button
                    onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1 || isPageLoading}
                    className="pagination-button"
                    whileHover="hover"
                    whileTap="tap"
                    variants={buttonVariants}
                  >
                    <ChevronLeftIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                  </motion.button>
                  <input
                    type="text"
                    value={currentPage}
                    onChange={handlePageInput}
                    className="page-input w-12 sm:w-16 text-sm sm:text-base"
                    placeholder={currentPage.toString()}
                    disabled={isPageLoading}
                  />
                  <span className="text-gray-600 font-medium text-sm sm:text-base whitespace-nowrap">of {totalPages}</span>
                  <motion.button
                    onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages || isPageLoading}
                    className="pagination-button"
                    whileHover="hover"
                    whileTap="tap"
                    variants={buttonVariants}
                  >
                    <ChevronRightIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                  </motion.button>
                </div>
              </div>
              <p className="text-gray-600 text-center mt-3 sm:mt-4 text-xs sm:text-sm">
                Showing {indexOfFirstStudent + 1} to {Math.min(indexOfLastStudent, filteredStudents.length)} of {filteredStudents.length} entries
              </p>
            </div>
          ) : (
            <motion.p
              className="text-gray-600 text-center text-sm sm:text-base lg:text-lg flex items-center justify-center gap-2 sm:gap-3 py-8"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6 }}
            >
              <svg className="w-5 h-5 sm:w-6 sm:h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              No students found.
            </motion.p>
          )}
        </motion.div>

        {/* Add/Edit Student Modal */}
        <AnimatePresence>
          {showModal && (
            <motion.div
              className="modal-overlay px-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.div className="modal-content max-w-full sm:max-w-2xl">
                <h3 className="text-xl sm:text-2xl lg:text-3xl font-bold gradient-text mb-6 sm:mb-8">
                  {editingStudent ? 'Edit Student' : 'Add Student'}
                </h3>
                <form onSubmit={editingStudent ? handleUpdateStudent : handleAddStudent}>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <InputField
                      label="Register Number"
                      name="regno"
                      type="text"
                      value={editingStudent ? editingStudent.regno : newStudent.regno}
                      onChange={handleInputChange}
                      placeholder="Enter Register Number"
                      required
                      startYearOptions={startYearOptions}
                      endYearOptions={endYearOptions}
                    />
                    <InputField
                      label="Name"
                      name="name"
                      type="text"
                      value={editingStudent ? editingStudent.name : newStudent.name}
                      onChange={handleInputChange}
                      placeholder="Enter Name"
                      required
                      startYearOptions={startYearOptions}
                      endYearOptions={endYearOptions}
                    />
                    <InputField
                      label="Email"
                      name="email"
                      type="email"
                      value={editingStudent ? editingStudent.email : newStudent.email}
                      onChange={handleInputChange}
                      placeholder="Enter Email"
                      required
                      startYearOptions={startYearOptions}
                      endYearOptions={endYearOptions}
                    />
                    <InputField
                      label="Phone"
                      name="phone"
                      type="text"
                      value={editingStudent ? editingStudent.phone : newStudent.phone}
                      onChange={handleInputChange}
                      placeholder="Enter Phone"
                      required
                      startYearOptions={startYearOptions}
                      endYearOptions={endYearOptions}
                    />
                    <InputField
                      label="Start Year"
                      name="start_year"
                      type="number"
                      value={editingStudent ? editingStudent.start_year : newStudent.start_year}
                      onChange={handleInputChange}
                      placeholder="Enter Start Year"
                      required
                      startYearOptions={startYearOptions}
                      endYearOptions={endYearOptions}
                    />
                    <InputField
                      label="End Year"
                      name="end_year"
                      type="number"
                      value={editingStudent ? editingStudent.end_year : newStudent.end_year}
                      onChange={handleInputChange}
                      placeholder="Enter End Year"
                      required
                      startYearOptions={startYearOptions}
                      endYearOptions={endYearOptions}
                    />
                    <InputField
                      label="Blood Group"
                      name="blood_group"
                      type="text"
                      value={editingStudent ? editingStudent.blood_group : newStudent.blood_group}
                      onChange={handleInputChange}
                      placeholder="Enter Blood Group"
                      required
                      startYearOptions={startYearOptions}
                      endYearOptions={endYearOptions}
                    />
                  </div>
                  {error.addEdit && (
                    <motion.p
                      className="text-red-600 mb-6 sm:mb-8 text-xs sm:text-sm font-medium flex items-center gap-2"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <ExclamationCircleIcon className="w-4 h-4 sm:w-5 sm:h-5 text-red-600" />
                      {error.addEdit}
                    </motion.p>
                  )}
                  <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                    <motion.button
                      type="submit"
                      className="modal-button submit flex-1 flex items-center justify-center gap-2 text-sm sm:text-base py-3"
                      whileHover="hover"
                      whileTap="tap"
                      variants={buttonVariants}
                      disabled={buttonLoading.add || buttonLoading.update}
                    >
                      {editingStudent ? (
                        buttonLoading.update ? (
                          <>
                            <div className="spinner"></div>
                            <span className="hidden sm:inline">Updating...</span>
                            <span className="sm:hidden">Update...</span>
                          </>
                        ) : (
                          <>
                            <PencilIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                            <span>Update Student</span>
                          </>
                        )
                      ) : (
                        buttonLoading.add ? (
                          <>
                            <div className="spinner"></div>
                            <span className="hidden sm:inline">Adding...</span>
                            <span className="sm:hidden">Add...</span>
                          </>
                        ) : (
                          <>
                            <UserPlusIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                            <span>Add Student</span>
                          </>
                        )
                      )}
                    </motion.button>
                    <motion.button
                      type="button"
                      onClick={() => {
                        setShowModal(false);
                        setEditingStudent(null);
                        setError((prev) => ({ ...prev, addEdit: '' }));
                      }}
                      className="modal-button cancel flex-1 flex items-center justify-center gap-2 text-sm sm:text-base py-3"
                      whileHover="hover"
                      whileTap="tap"
                      variants={buttonVariants}
                      disabled={buttonLoading.add || buttonLoading.update}
                    >
                      Cancel
                    </motion.button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Delete Confirmation Modal */}
        <AnimatePresence>
          {showDeleteModal && (
            <motion.div
              className="modal-overlay px-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.div className="modal-content max-w-full sm:max-w-md">
                <div className="flex items-center gap-2 sm:gap-3 mb-4 sm:mb-6">
                  <ExclamationCircleIcon className="w-6 h-6 sm:w-8 sm:h-8 text-red-600" />
                  <h3 className="text-lg sm:text-xl lg:text-2xl font-bold gradient-text">Confirm Deletion</h3>
                </div>
                <p className="text-gray-600 mb-6 sm:mb-8 text-sm sm:text-base">
                  Are you sure you want to delete this student? This action cannot be undone.
                </p>
                {error.delete && (
                  <motion.p
                    className="text-red-600 mb-6 sm:mb-8 text-xs sm:text-sm font-medium flex items-center gap-2"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <ExclamationCircleIcon className="w-4 h-4 sm:w-5 sm:h-5 text-red-600" />
                    {error.delete}
                  </motion.p>
                )}
                <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                  <motion.button
                    onClick={handleDeleteStudent}
                    className="modal-button delete flex-1 flex items-center justify-center gap-2 text-sm sm:text-base py-3"
                    whileHover="hover"
                    whileTap="tap"
                    variants={buttonVariants}
                    disabled={buttonLoading.delete}
                  >
                    {buttonLoading.delete ? (
                      <>
                        <div className="spinner"></div>
                        <span>Deleting...</span>
                      </>
                    ) : (
                      <>
                        <TrashIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                        <span>Delete Student</span>
                      </>
                    )}
                  </motion.button>
                  <motion.button
                    onClick={() => {
                      setShowDeleteModal(false);
                      setStudentToDelete(null);
                      setError((prev) => ({ ...prev, delete: '' }));
                    }}
                    className="modal-button cancel flex-1 flex items-center justify-center gap-2 text-sm sm:text-base py-3"
                    whileHover="hover"
                    whileTap="tap"
                    variants={buttonVariants}
                    disabled={buttonLoading.delete}
                  >
                    Cancel
                  </motion.button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

  <AnimatePresence>
  {showUploadModal && (
    <motion.div
      className="modal-overlay-upload overflow-y-auto"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
    >
      <motion.div
        className="modal-content-upload  max-w-lg w-full max-h-[80vh] min-h-[85vh] overflow-y-scroll scrollbar-width-thin scrollbar-thumb-purple-500 scrollbar-track-gray-100 relative"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
      >
        {/* Close Button */}
        <motion.button
          onClick={() => setShowUploadModal(false)}
          className="absolute top-4 right-4 p-2 rounded-full bg-gradient-to-r from-purple-600 to-purple-800 text-white shadow-md"
          whileHover={{ scale: 1.1, rotate: 90 }}
          whileTap={{ scale: 0.9 }}
          variants={buttonVariants}
          disabled={buttonLoading.upload}
        >
          <XMarkIcon className="w-5 h-5" />
        </motion.button>

        <div className="flex items-center gap-3 mb-6">
          <ArrowUpTrayIcon className="w-8 h-8 text-green-600" />
          <h3 className="text-2xl font-bold gradient-text">Upload Students Excel</h3>
        </div>
        <p className="text-gray-600 mb-6 text-base">
          Upload an Excel file to add multiple students. Follow the format below to ensure successful processing.
        </p>
        <div className="bg-gradient-to-r from-purple-50 to-purple-80 p-6 rounded-xl mb-6">
        <h4 className="text-lg font-semibold text-gray-800 mb-4">Excel File Requirements</h4>
        <ul className="list-disc list-inside text-gray-600 space-y-2">
        <li><strong>File Format:</strong> Excel file (.xlsx).</li>
        <li><strong>Columns:</strong> Include these required columns in order:</li>
        <ul className="list-decimal list-inside ml-4 space-y-1">
        <li><strong>regno:</strong> Unique registration number (e.g., STU12345)</li>
        <li><strong>name:</strong> Full name (e.g., John Doe)</li>
        <li><strong>email:</strong> Valid email (e.g., john.doe@example.com)</li>
        <li><strong>phone:</strong> Phone number (e.g., +1234567890)</li>
        <li><strong>department_name:</strong> Must be "{departmentName}"</li>
        <li><strong>degree_name:</strong> Must be "{degreeName}"</li>
        <li><strong>start_year:</strong> Admission year (e.g., 2024)</li>
        <li><strong>end_year:</strong> Graduation year (e.g., 2026)</li>
        <li><strong>blood_group:</strong> Blood group (e.g., A+, O-)</li>
      </ul>
      <li><strong>No Duplicates:</strong> Ensure unique emails and registration numbers.</li>
      </ul>
      <motion.button
      onClick={handleDownloadTemplate}
      className="download-template-button mt-4 flex items-center gap-2 text-sm font-semibold"
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      variants={buttonVariants}
      disabled={buttonLoading.downloadTemplate}
      >
      {buttonLoading.downloadTemplate ? (
      <>
        <div className="button-spinner"></div>
        Downloading...
       </>
        ) : (
       <>
        <ArrowDownTrayIcon className="w-5 h-5" />
        Download Template
        </>
           )}
        </motion.button>
      </div>
        <div className="relative mb-6">
          <label className="flex items-center gap-2 text-gray-800 font-semibold mb-3 text-lg">
            <ArrowUpTrayIcon className="w-5 h-5 text-green-600" />
            Choose Excel File
          </label>
          <motion.label
            className="flex items-center justify-center gap-2 w-full p-3 rounded-xl border border-gray-200 bg-gradient-to-r from-white to-gray-50 hover:from-purple-50 hover:to-green-50 transition-all duration-300 cursor-pointer shadow-sm"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <ArrowUpTrayIcon className="w-5 h-5 text-green-600" />
            <span className="text-gray-700 font-medium">
              {file ? file.name : 'Select .xlsx file'}
            </span>
            <input
              type="file"
              accept=".xlsx"
              onChange={handleFileSelect}
              className="hidden"
              disabled={buttonLoading.upload}
            />
          </motion.label>
        </div>
        {error.upload && (
          <motion.p
            className="text-red-600 mb-6 text-sm font-medium flex items-center gap-2"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <ExclamationCircleIcon className="w-5 h-5 text-red-600" />
            {error.upload}
          </motion.p>
        )}
        <div className="flex gap-4">
          <motion.button
            onClick={() => setShowUploadModal(false)}
            className="modal-button cancel flex-1 flex items-center justify-center gap-2 text-sm"
            whileHover="hover"
            whileTap="tap"
            variants={buttonVariants}
            disabled={buttonLoading.upload}
          >
            Cancel
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  )}
</AnimatePresence>
        {/* Delete All Confirmation Modal */}
        <AnimatePresence>
          {showDeleteAllModal && (
            <motion.div
              className="modal-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.div className="modal-content max-w-md">
                <div className="flex items-center gap-3 mb-6">
                  <ExclamationCircleIcon className="w-8 h-8 text-red-600" />
                  <h3 className="text-2xl font-bold gradient-text">Confirm Delete All</h3>
                </div>
                <p className="text-gray-600 mb-8 text-base">
                  Are you sure you want to delete all students for {degreeName}? This action cannot be undone.
                </p>
                {deleteProgress.total > 0 && (
                  <motion.div
                    className="relative mb-6"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3 }}
                  >
                    <div className="progress-container">
                      <motion.div
                        className="progress-bar"
                        initial="initial"
                        animate="animate"
                        variants={{
                          initial: { width: 0, opacity: 0 },
                          animate: { width: '100%', opacity: 1, transition: { duration: 0.5 } },
                          exit: { opacity: 0, transition: { duration: 0.3 } }
                        }}
                        style={{ width: `${(deleteProgress.current / deleteProgress.total) * 100}%` }}
                      />
                    </div>
                    <p className="text-gray-600 text-sm font-medium text-center mt-2">
                      Deleting {deleteProgress.current} of {deleteProgress.total} students
                    </p>
                  </motion.div>
                )}
                {error.deleteAll && (
                  <motion.p
                    className="text-red-600 mb-8 text-sm font-medium flex items-center gap-2"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <ExclamationCircleIcon className="w-5 h-5 text-red-600" />
                    {error.deleteAll}
                  </motion.p>
                )}
                <div className="flex gap-4">
                  <motion.button
                    onClick={handleDeleteAllStudents}
                    className="modal-button delete flex-1 flex items-center justify-center gap-2 text-sm"
                    whileHover="hover"
                    whileTap="tap"
                    variants={buttonVariants}
                    disabled={buttonLoading.deleteAll}
                  >
                    {buttonLoading.deleteAll ? (
                      <>
                        <div className="spinner"></div>
                        Deleting...
                      </>
                    ) : (
                      <>
                        <TrashIcon className="w-5 h-5" />
                        Delete All Students
                      </>
                    )}
                  </motion.button>
                  <motion.button
                    onClick={() => {
                      setShowDeleteAllModal(false);
                      setError((prev) => ({ ...prev, deleteAll: '' }));
                    }}
                    className="modal-button cancel flex-1 flex items-center justify-center gap-2 text-sm"
                    whileHover="hover"
                    whileTap="tap"
                    variants={buttonVariants}
                    disabled={buttonLoading.deleteAll}
                  >
                    Cancel
                  </motion.button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Toast Notifications */}
        <div className="fixed top-4 right-4 z-[2500]">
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
                ) : toast.type === 'error' ? (
                  <ExclamationCircleIcon className="w-6 h-6" />
                ) : (
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                )}
                <span>{toast.message}</span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
      </div>
    </div>
  );
}

export default StudentList;