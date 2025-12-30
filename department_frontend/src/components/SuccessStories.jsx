import React, { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import Sidebar from './Sidebar';
import SuccessStoryModal from './SuccessStoryModal';
import SuccessStoryCard from './SuccessStoryCard';
import SuccessStoryDetailsModal from './SuccessStoryDetailsModal';
import { Plus, Trash2, RefreshCw, Search, Filter, SortAsc } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import { Dialog, Transition } from '@headlessui/react';
import { Fragment } from 'react';
import { AlertTriangle } from 'lucide-react';

// Set default axios configuration
axios.defaults.withCredentials = true;

const SuccessStories = () => {
  const [stories, setStories] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleteAllModalOpen, setIsDeleteAllModalOpen] = useState(false);
  const [selectedStory, setSelectedStory] = useState(null);
  const [editingStory, setEditingStory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [storyToDelete, setStoryToDelete] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const { state } = useLocation();
  const navigate = useNavigate();

  // Retrieve department_id, department_name, and email from state or localStorage
  const departmentId = state?.department_id || localStorage.getItem('department_id') || '';
  const departmentName = state?.department_name || localStorage.getItem('department_name') || '';
  const email = state?.email || localStorage.getItem('email') || '';

  // Fetch CSRF token
  const getCsrfToken = async () => {
    try {
      const response = await axios.get('http://localhost:8000/api/get-csrf-token/');
      const csrfToken = response.data.csrfToken;
      axios.defaults.headers.common['X-CSRFToken'] = csrfToken;
      return csrfToken;
    } catch (error) {
      console.error('Error fetching CSRF token:', error);
      toast.error('Failed to fetch CSRF token.', { duration: 5000 });
      return '';
    }
  };

  const fetchStories = useCallback(async () => {
    if (!departmentId) {
      toast.error('Please log in to view success stories.', { duration: 5000 });
      navigate('/department/login');
      return;
    }
    setLoading(true);
    try {
      await getCsrfToken(); // Ensure CSRF token is set
      const response = await axios.get('http://localhost:8000/api/success-stories/', {
        params: { department_id: departmentId },
      });
      console.log('Success stories fetched:', response.data);
      setStories(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Error fetching success stories:', error);
      toast.error(error.response?.data?.message || 'Failed to load success stories.', { duration: 5000 });
      if (error.response?.status === 403 || error.response?.status === 401) {
        localStorage.removeItem('department_id');
        localStorage.removeItem('department_name');
        localStorage.removeItem('email');
        navigate('/department/login');
      }
    } finally {
      setLoading(false);
    }
  }, [departmentId, navigate]);

  useEffect(() => {
    // Store department_id in sessionStorage to persist across refreshes
    if (departmentId) {
      sessionStorage.setItem('department_id', departmentId);
      sessionStorage.setItem('department_name', departmentName);
      sessionStorage.setItem('email', email);
    }
    fetchStories();
  }, [fetchStories, departmentId, departmentName, email]);

  const handleSave = useCallback(
    async (storyData) => {
      if (!storyData || !storyData.title || typeof storyData.title !== 'string' || storyData.title.trim() === '') {
        toast.error('Please provide a valid title for the success story.', { duration: 5000 });
        console.error('handleSave: Invalid success story data', storyData);
        return;
      }

      try {
        await getCsrfToken(); // Ensure CSRF token is fresh
        const formData = new FormData();
        formData.append('title', storyData.title.trim());
        formData.append('description', storyData.description?.trim() || '');
        formData.append('url', storyData.url?.trim() || '');
        formData.append('request_id', storyData.request_id);
        formData.append('department_id', departmentId); // Include department_id
        if (storyData.uploaded_images) {
          storyData.uploaded_images.forEach((image) => {
            formData.append('uploaded_images[]', image);
          });
        }
        if (storyData.images_to_delete) {
          storyData.images_to_delete.forEach((imgId) => {
            formData.append('images_to_delete[]', imgId);
          });
        }

        let response;
        const config = {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        };

        if (editingStory) {
          response = await axios.patch(
            `http://localhost:8000/api/success-stories/${editingStory.id}/`,
            formData,
            config
          );
        } else {
          response = await axios.post('http://localhost:8000/api/success-stories/', formData, config);
        }

        toast.success(response.data.message, { duration: 5000 });
        if (response.data.warning) {
          toast.error(response.data.warning, { icon: '⚠️', duration: 6000 });
        }

        if (response.status === 201 || response.status === 200) {
          console.log('Successful operation, refreshing stories...');
          await fetchStories();
        }

        setIsModalOpen(false);
        setEditingStory(null);
      } catch (error) {
        console.error('Save success story error:', error.response?.data || error.message);
        if (error.response?.status === 429) {
          toast.error('Please wait a moment before trying again.', { duration: 5000 });
        } else if (error.response?.status === 401 || error.response?.status === 403) {
          toast.error('Authentication failed. Please log in again.', { duration: 5000 });
          localStorage.removeItem('department_id');
          localStorage.removeItem('department_name');
          localStorage.removeItem('email');
          sessionStorage.removeItem('department_id');
          sessionStorage.removeItem('department_name');
          sessionStorage.removeItem('email');
          navigate('/department/login');
        } else if (error.response?.status === 404) {
          toast.error('Success story not found. Please refresh and try again.', { duration: 5000 });
        } else {
          toast.error(error.response?.data?.message || 'Failed to save success story.', { duration: 5000 });
        }
      }
    },
    [departmentId, editingStory, navigate, fetchStories]
  );

  const handleCardClick = (story) => {
    console.log('Editing story with ID:', story.id);
    setEditingStory({
      id: story.id,
      title: story.title,
      description: story.description || '',
      url: story.url || '',
      images: Array.isArray(story.images) ? story.images : [],
    });
    setIsModalOpen(true);
  };

  const handleAddNewStory = () => {
    console.log('Opening modal for new story, clearing editingStory');
    setEditingStory(null);
    setIsModalOpen(true);
  };

  const handleDelete = async () => {
    if (!storyToDelete) return;
    try {
      await getCsrfToken();
      const response = await axios.delete(`http://localhost:8000/api/success-stories/${storyToDelete}/`, {
        params: { department_id: departmentId },
      });
      toast.success(response.data.message, { duration: 5000 });
      console.log('Successful deletion, refreshing stories...');
      await fetchStories();
      setIsDeleteModalOpen(false);
      setStoryToDelete(null);
    } catch (error) {
      console.error('Delete success story error:', error.response?.data || error.message);
      if (error.response?.status === 401 || error.response?.status === 403) {
        toast.error('Authentication failed. Please log in again.', { duration: 5000 });
        localStorage.removeItem('department_id');
        localStorage.removeItem('department_name');
        localStorage.removeItem('email');
        sessionStorage.removeItem('department_id');
        sessionStorage.removeItem('department_name');
        sessionStorage.removeItem('email');
        navigate('/department/login');
      } else if (error.response?.status === 404) {
        toast.error('Success story not found. Please refresh and try again.', { duration: 5000 });
      } else {
        toast.error(error.response?.data?.message || 'Failed to delete success story.', { duration: 5000 });
      }
      setIsDeleteModalOpen(false);
      setStoryToDelete(null);
    }
  };

  const handleDeleteAll = async () => {
    try {
      await getCsrfToken();
      const response = await axios.delete('http://localhost:8000/api/success-stories/delete-all/', {
        params: { department_id: departmentId },
      });
      toast.success(response.data.message, { duration: 5000 });
      console.log('Successful delete all, refreshing stories...');
      await fetchStories();
      setIsDeleteAllModalOpen(false);
    } catch (error) {
      console.error('Delete all success stories error:', error.response?.data || error.message);
      if (error.response?.status === 401 || error.response?.status === 403) {
        toast.error('Authentication failed. Please log in again.', { duration: 5000 });
        localStorage.removeItem('department_id');
        localStorage.removeItem('department_name');
        localStorage.removeItem('email');
        sessionStorage.removeItem('department_id');
        sessionStorage.removeItem('department_name');
        sessionStorage.removeItem('email');
        navigate('/department/login');
      } else {
        toast.error(error.response?.data?.message || 'Failed to delete all success stories.', { duration: 5000 });
      }
      setIsDeleteAllModalOpen(false);
    }
  };

  const openDeleteModal = (storyId) => {
    setStoryToDelete(storyId);
    setIsDeleteModalOpen(true);
  };

  const filteredStories = stories
    .filter(story =>
      story.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (story.description && story.description.toLowerCase().includes(searchTerm.toLowerCase()))
    )
    .filter(story => {
      if (statusFilter === 'all') return true;
      const now = new Date();
      const expiresAt = new Date(story.expires_at);
      const isExpired = expiresAt < now;
      return statusFilter === 'active' ? !isExpired : isExpired;
    })
    .sort((a, b) => {
      if (sortBy === 'newest') return new Date(b.created_at) - new Date(a.created_at);
      if (sortBy === 'oldest') return new Date(a.created_at) - new Date(b.created_at);
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      return 0;
    });

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans flex">
      <Sidebar departmentId={departmentId} departmentName={departmentName} email={email} />
      <main className="flex-1 p-6 md:p-8 lg:p-12 relative">
        <Toaster position="top-right" toastOptions={{ className: 'bg-white text-gray-800 shadow-lg border border-gray-200' }} />
        <div className="max-w-7xl mx-auto">
          {!departmentId ? (
            <div className="text-center text-gray-600 text-lg bg-white p-8 rounded-lg shadow-sm border border-gray-200 max-w-2xl mx-auto">
              <div className="mb-4">
                <svg className="w-12 h-12 mx-auto text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              No department ID found. Please log in again.
            </div>
          ) : (
            <>
              {/* Header Section */}
              <div className="text-center bg-white p-6 md:p-8 rounded-lg shadow-sm border border-gray-200 mb-8">
                <h1 className="text-2xl md:text-4xl font-bold text-gray-900 mb-2">
                  Manage Success Stories
                </h1>
                <p className="text-base text-gray-600">
                  Department: <span className="text-gray-900 font-medium">{departmentName}</span> ({departmentId})
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-6 gap-4">
                <div>
                  <h2 className="text-xl md:text-2xl font-semibold text-gray-900 mb-1">Success Stories</h2>
                  <p className="text-sm text-gray-600">{filteredStories.length} story{filteredStories.length !== 1 ? 's' : ''} found</p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={handleAddNewStory}
                    className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md font-medium hover:bg-blue-700 transition-colors duration-200 shadow-sm"
                  >
                    <Plus size={16} />
                    <span className="hidden sm:inline">Add Story</span>
                  </button>
                  <button
                    onClick={() => setIsDeleteAllModalOpen(true)}
                    className="flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-md font-medium hover:bg-red-700 transition-colors duration-200 shadow-sm"
                  >
                    <Trash2 size={16} />
                    <span className="hidden sm:inline">Delete All</span>
                  </button>
                  <button
                    onClick={fetchStories}
                    className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md font-medium hover:bg-blue-700 transition-colors duration-200 shadow-sm"
                  >
                    <RefreshCw size={16} />
                    <span className="hidden sm:inline">Refresh</span>
                  </button>
                </div>
              </div>

              {/* Search and Filter Controls */}
              <div className="flex flex-col sm:flex-row gap-4 mb-6">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                    <input
                      type="text"
                      placeholder="Search stories..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="all">All Status</option>
                    <option value="active">Active</option>
                    <option value="expired">Expired</option>
                  </select>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                    <option value="title">Title A-Z</option>
                  </select>
                </div>
              </div>

              {loading ? (
                <div className="text-center py-12">
                  <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-blue-500 border-r-transparent mb-4"></div>
                  <p className="text-gray-600">Loading success stories...</p>
                </div>
              ) : filteredStories.length === 0 ? (
                <div className="text-center text-gray-600 bg-gray-50 p-8 rounded-lg border border-dashed border-gray-300">
                  <div className="mb-4">
                    <svg className="w-12 h-12 mx-auto text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  {stories.length === 0 ? 'No success stories available. Create a new one above!' : 'No stories match your search criteria.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {filteredStories.map((story) => (
                    <SuccessStoryCard
                      key={story.id}
                      story={story}
                      onEdit={() => handleCardClick(story)}
                      onView={() => {
                        setSelectedStory(story);
                        setIsDetailsModalOpen(true);
                      }}
                      onDelete={() => openDeleteModal(story.id)}
                    />
                  ))}
                </div>
              )}

              <SuccessStoryModal
                isOpen={isModalOpen}
                onClose={() => {
                  setIsModalOpen(false);
                  setEditingStory(null);
                }}
                story={editingStory}
                departmentId={departmentId}
                onSave={handleSave}
              />
              <SuccessStoryDetailsModal
                isOpen={isDetailsModalOpen}
                onClose={() => {
                  setIsDetailsModalOpen(false);
                  setSelectedStory(null);
                }}
                story={selectedStory}
              />
              <Transition appear show={isDeleteModalOpen} as={Fragment}>
                <Dialog as="div" className="relative z-50" onClose={() => setIsDeleteModalOpen(false)}>
                  <Transition.Child
                    as={Fragment}
                    enter="ease-out duration-300"
                    enterFrom="opacity-0"
                    enterTo="opacity-100"
                    leave="ease-in duration-200"
                    leaveFrom="opacity-100"
                    leaveTo="opacity-0"
                  >
                    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" />
                  </Transition.Child>
                  <div className="fixed inset-0 overflow-y-auto">
                    <div className="flex min-h-full items-center justify-center p-4 text-center">
                      <Transition.Child
                        as={Fragment}
                        enter="ease-out duration-300"
                        enterFrom="opacity-0 scale-95"
                        enterTo="opacity-100 scale-100"
                        leave="ease-in duration-200"
                        leaveFrom="opacity-100 scale-100"
                        leaveTo="opacity-0 scale-95"
                      >
                        <Dialog.Panel className="w-full max-w-md transform overflow-hidden rounded-lg bg-white p-6 text-left align-middle shadow-lg transition-all border border-gray-200">
                          <div className="flex items-center gap-4 mb-4">
                            <div className="flex-shrink-0 w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                              <AlertTriangle className="text-red-600 w-5 h-5" />
                            </div>
                            <div>
                              <Dialog.Title as="h3" className="text-lg font-semibold text-gray-900">
                                Confirm Deletion
                              </Dialog.Title>
                              <p className="text-sm text-gray-600">This action cannot be undone</p>
                            </div>
                          </div>
                          <div className="mb-6">
                            <p className="text-sm text-gray-700">
                              Are you sure you want to delete this success story? All associated images will also be removed.
                            </p>
                          </div>
                          <div className="flex justify-end gap-3">
                            <button
                              type="button"
                              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors duration-200"
                              onClick={() => setIsDeleteModalOpen(false)}
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors duration-200"
                              onClick={handleDelete}
                            >
                              Delete
                            </button>
                          </div>
                        </Dialog.Panel>
                      </Transition.Child>
                    </div>
                  </div>
                </Dialog>
              </Transition>
              <Transition appear show={isDeleteAllModalOpen} as={Fragment}>
                <Dialog as="div" className="relative z-50" onClose={() => setIsDeleteAllModalOpen(false)}>
                  <Transition.Child
                    as={Fragment}
                    enter="ease-out duration-300"
                    enterFrom="opacity-0"
                    enterTo="opacity-100"
                    leave="ease-in duration-200"
                    leaveFrom="opacity-100"
                    leaveTo="opacity-0"
                  >
                    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" />
                  </Transition.Child>
                  <div className="fixed inset-0 overflow-y-auto">
                    <div className="flex min-h-full items-center justify-center p-4 text-center">
                      <Transition.Child
                        as={Fragment}
                        enter="ease-out duration-300"
                        enterFrom="opacity-0 scale-95"
                        enterTo="opacity-100 scale-100"
                        leave="ease-in duration-200"
                        leaveFrom="opacity-100 scale-100"
                        leaveTo="opacity-0 scale-95"
                      >
                        <Dialog.Panel className="w-full max-w-md transform overflow-hidden rounded-lg bg-white p-6 text-left align-middle shadow-lg transition-all border border-gray-200">
                          <div className="flex items-center gap-4 mb-4">
                            <div className="flex-shrink-0 w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                              <AlertTriangle className="text-red-600 w-5 h-5" />
                            </div>
                            <div>
                              <Dialog.Title as="h3" className="text-lg font-semibold text-gray-900">
                                Confirm Delete All
                              </Dialog.Title>
                              <p className="text-sm text-gray-600">This action cannot be undone</p>
                            </div>
                          </div>
                          <div className="mb-6">
                            <p className="text-sm text-gray-700">
                              Are you sure you want to delete all success stories? This will remove all stories and their associated images permanently.
                            </p>
                          </div>
                          <div className="flex justify-end gap-3">
                            <button
                              type="button"
                              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors duration-200"
                              onClick={() => setIsDeleteAllModalOpen(false)}
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors duration-200"
                              onClick={handleDeleteAll}
                            >
                              Delete All
                            </button>
                          </div>
                        </Dialog.Panel>
                      </Transition.Child>
                    </div>
                  </div>
                </Dialog>
              </Transition>
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default SuccessStories;