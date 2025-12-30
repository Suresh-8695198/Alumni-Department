import { useState, useEffect, useCallback, Fragment } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast, { Toaster } from 'react-hot-toast';
import { RefreshCw, Trash2, AlertTriangle } from 'lucide-react';
import { Dialog, Transition } from '@headlessui/react';
import NewsletterCard from '../components/NewsletterCard';
import NewsletterEditor from '../components/NewsletterEditor';
import NewsletterModal from '../components/NewsletterModal';
import Sidebar from '../components/Sidebar';

const Newsletter = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state;
  const [newsletters, setNewsletters] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedNewsletter, setSelectedNewsletter] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingNewsletter, setEditingNewsletter] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleteAllModalOpen, setIsDeleteAllModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [newsletterToDelete, setNewsletterToDelete] = useState(null);

  const departmentId = state?.department_id || localStorage.getItem('department_id') || '';
  const departmentName = state?.department_name || localStorage.getItem('department_name') || '';
  const email = state?.email || localStorage.getItem('email') || '';

  const fetchNewsletters = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await axios.get('http://localhost:8000/api/newsletters/', {
        params: { department_id: departmentId },
        withCredentials: true,
      });
      setNewsletters(response.data);
    } catch (error) {
      console.error('Fetch newsletters error:', error.response?.data || error.message);
      toast.error(error.response?.data?.message || 'Failed to load newsletters. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [departmentId]);

  useEffect(() => {
    if (departmentId) {
      fetchNewsletters();
    }
  }, [departmentId, fetchNewsletters]);

  const handleSave = useCallback(async (newsletterData) => {
    if (!newsletterData || !newsletterData.title) {
      toast.error('Invalid newsletter data');
      console.error('handleSave: Invalid newsletter data', newsletterData);
      return;
    }

    try {
      const formData = new FormData();
      formData.append('title', newsletterData.title);
      formData.append('subtitle', newsletterData.subtitle || '');
      formData.append('description', newsletterData.description || '');
      formData.append('url', newsletterData.url || '');
      formData.append('status', newsletterData.status || 'draft');
      formData.append('department_id', departmentId);
      if (newsletterData.uploaded_images) {
        newsletterData.uploaded_images.forEach((image) => {
          formData.append('uploaded_images[]', image);
        });
      }
      if (newsletterData.images_to_delete) {
        newsletterData.images_to_delete.forEach((imgId) => {
          formData.append('images_to_delete[]', imgId);
        });
      }

      let response;
      const config = {
        headers: {
          'Content-Type': 'multipart/form-data',
          'X-CSRFToken': document.querySelector('[name=csrfmiddlewaretoken]')?.value || '',
        },
        withCredentials: true,
      };

      if (editingNewsletter) {
        response = await axios.patch(
          `http://localhost:8000/api/newsletters/${editingNewsletter.id}/`,
          formData,
          {
            ...config,
            params: { department_id: departmentId },
          }
        );
      } else {
        response = await axios.post(
          'http://localhost:8000/api/newsletters/',
          formData,
          config
        );
      }
      toast.success(response.data.message);
      if (response.data.warning) {
        toast(response.data.warning, { icon: '⚠️' });
      }
      setEditingNewsletter(null);
      fetchNewsletters();
    } catch (error) {
      console.error('Save newsletter error:', error.response?.data || error.message);
      if (error.response?.status === 429) {
       // toast.error('Please wait a moment before trying again.');
      } else if (error.response?.status === 403) {
        toast.error('Session expired. Please log in again.');
        navigate('/login');
      } else if (error.response?.status === 404) {
        toast.error('Newsletter not found. Please refresh and try again.');
      } else {
       // toast.error(error.response?.data?.message || 'Failed to save newsletter. Please try again.');
      }
    }
  }, [departmentId, editingNewsletter, fetchNewsletters, navigate]);

  const handleCardClick = (newsletter) => {
    if (newsletter.status === 'draft') {
      setEditingNewsletter({
        id: newsletter.id,
        title: newsletter.title,
        subtitle: newsletter.subtitle || '',
        description: newsletter.description || '',
        url: newsletter.url || '',
        status: newsletter.status,
        images: newsletter.images || [],
      });
    } else {
      setSelectedNewsletter(newsletter);
      setIsModalOpen(true);
    }
  };

  const handleDelete = async () => {
    if (!newsletterToDelete) return;
    try {
      const response = await axios.delete(
        `http://localhost:8000/api/newsletters/${newsletterToDelete}/`,
        {
          params: { department_id: departmentId },
          withCredentials: true,
          headers: {
            'X-CSRFToken': document.querySelector('[name=csrfmiddlewaretoken]')?.value || '',
          },
        }
      );
      toast.success(response.data.message);
      fetchNewsletters();
      setIsDeleteModalOpen(false);
      setNewsletterToDelete(null);
    } catch (error) {
      console.error('Delete newsletter error:', error.response?.data || error.message);
      if (error.response?.status === 403) {
        toast.error('Session expired. Please log in again.');
        navigate('/login');
      } else if (error.response?.status === 404) {
        toast.error('Newsletter not found. Please refresh and try again.');
      } else {
        toast.error(error.response?.data?.message || 'Failed to delete newsletter. Please try again.');
      }
      setIsDeleteModalOpen(false);
      setNewsletterToDelete(null);
    }
  };

  const handleDeleteAll = async () => {
    try {
      const response = await axios.delete(
        'http://localhost:8000/api/newsletters/delete-all/',
        {
          params: { department_id: departmentId },
          withCredentials: true,
          headers: {
            'X-CSRFToken': document.querySelector('[name=csrfmiddlewaretoken]')?.value || '',
          },
        }
      );
      toast.success(response.data.message);
      fetchNewsletters();
      setIsDeleteAllModalOpen(false);
    } catch (error) {
      console.error('Delete all newsletters error:', error.response?.data || error.message);
      if (error.response?.status === 403) {
        toast.error('Session expired. Please log in again.');
        navigate('/login');
      } else {
        toast.error(error.response?.data?.message || 'Failed to delete all newsletters. Please try again.');
      }
      setIsDeleteAllModalOpen(false);
    }
  };

  const filteredNewsletters = newsletters
    .filter(newsletter =>
      newsletter.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (newsletter.subtitle && newsletter.subtitle.toLowerCase().includes(searchTerm.toLowerCase()))
    )
    .filter(newsletter => statusFilter === 'all' || newsletter.status === statusFilter)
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
              No department ID found. Please enter a valid Department ID.
            </div>
          ) : (
            <>
              {/* Header Section */}
              <div className="text-center bg-white p-6 md:p-8 rounded-lg shadow-sm border border-gray-200 mb-8">
                <h1 className="text-2xl md:text-4xl font-bold text-gray-900 mb-2">
                  Manage Newsletters
                </h1>
                <p className="text-base text-gray-600">
                  Department: <span className="text-gray-900 font-medium">{departmentName}</span> ({departmentId})
                </p>
              </div>

              {/* Newsletter Editor */}
              <div className="mb-8">
                <NewsletterEditor
                  initialData={editingNewsletter || {}}
                  isEditing={!!editingNewsletter}
                  onSave={handleSave}
                  onCancel={() => setEditingNewsletter(null)}
                  departmentId={departmentId}
                />
              </div>

              {/* Previous Newsletters Section */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-6 gap-4">
                  <div>
                    <h2 className="text-xl md:text-2xl font-semibold text-gray-900 mb-1">Previous Newsletters</h2>
                    <p className="text-sm text-gray-600">{filteredNewsletters.length} newsletter{filteredNewsletters.length !== 1 ? 's' : ''} found</p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={fetchNewsletters}
                      className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md font-medium hover:bg-blue-700 transition-colors duration-200 shadow-sm"
                    >
                      <RefreshCw size={16} />
                      <span className="hidden sm:inline">Refresh</span>
                    </button>
                    <button
                      onClick={() => setIsDeleteAllModalOpen(true)}
                      className="flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-md font-medium hover:bg-red-700 transition-colors duration-200 shadow-sm"
                    >
                      <Trash2 size={16} />
                      <span className="hidden sm:inline">Delete All</span>
                    </button>
                  </div>
                </div>

                {/* Search and Filter Controls */}
                <div className="flex flex-col sm:flex-row gap-4 mb-6">
                  <div className="flex-1">
                    <input
                      type="text"
                      placeholder="Search newsletters..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div className="flex gap-2">
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="all">All Status</option>
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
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

                {isLoading ? (
                  <div className="text-center py-12">
                    <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-blue-500 border-r-transparent mb-4"></div>
                    <p className="text-gray-600">Loading newsletters...</p>
                  </div>
                ) : filteredNewsletters.length === 0 ? (
                  <div className="text-center text-gray-600 bg-gray-50 p-8 rounded-lg border border-dashed border-gray-300">
                    <div className="mb-4">
                      <svg className="w-12 h-12 mx-auto text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    {newsletters.length === 0 ? 'No newsletters available. Create a new one above!' : 'No newsletters match your search criteria.'}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {filteredNewsletters.map((newsletter) => (
                      <NewsletterCard
                        key={newsletter.id}
                        newsletter={newsletter}
                        onEdit={() => handleCardClick(newsletter)}
                        onView={() => handleCardClick(newsletter)}
                        onDelete={() => {
                          setNewsletterToDelete(newsletter.id);
                          setIsDeleteModalOpen(true);
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Delete Confirmation Modal */}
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
                              Are you sure you want to delete this newsletter? All associated images will also be removed.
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

              {/* Delete All Confirmation Modal */}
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
                              Are you sure you want to delete all newsletters? This will remove all newsletters and their associated images permanently.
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

              {/* Preview Modal */}
              <NewsletterModal
                newsletter={selectedNewsletter}
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
              />
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default Newsletter;