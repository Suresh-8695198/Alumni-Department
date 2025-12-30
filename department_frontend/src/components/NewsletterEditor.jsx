import React, { useState, useRef, useEffect, useCallback } from 'react';
import api from '../services/api';
import toast, { Toaster } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { Bold, Italic, Underline, Image, X, Eye, Save, Send, Upload, FileText, Link as LinkIcon, List, ListOrdered, Heading1, Heading2 } from 'lucide-react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import UnderlineExtension from '@tiptap/extension-underline';
import ImageExtension from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import Sortable from 'sortablejs';
import { Dialog, Transition } from '@headlessui/react';
import { Fragment } from 'react';

const ToolbarPlugin = ({ editor, onImageInsert }) => {
  return (
    <div className="flex flex-wrap gap-1 p-3 bg-gray-50 border border-gray-200 rounded-t-lg">
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleBold().run()}
        className={`p-2 rounded transition-all duration-200 ${
          editor.isActive('bold')
            ? 'bg-blue-600 text-white'
            : 'text-gray-700 hover:bg-gray-200'
        }`}
      >
        <Bold size={18} />
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleItalic().run()}
        className={`p-2 rounded transition-all duration-200 ${
          editor.isActive('italic')
            ? 'bg-blue-600 text-white'
            : 'text-gray-700 hover:bg-gray-200'
        }`}
      >
        <Italic size={18} />
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleUnderline().run()}
        className={`p-2 rounded transition-all duration-200 ${
          editor.isActive('underline')
            ? 'bg-blue-600 text-white'
            : 'text-gray-700 hover:bg-gray-200'
        }`}
      >
        <Underline size={18} />
      </button>
      <div className="w-px h-6 bg-gray-300 mx-1"></div>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        className={`p-2 rounded transition-all duration-200 ${
          editor.isActive('heading', { level: 1 })
            ? 'bg-blue-600 text-white'
            : 'text-gray-700 hover:bg-gray-200'
        }`}
      >
        <Heading1 size={18} />
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        className={`p-2 rounded transition-all duration-200 ${
          editor.isActive('heading', { level: 2 })
            ? 'bg-blue-600 text-white'
            : 'text-gray-700 hover:bg-gray-200'
        }`}
      >
        <Heading2 size={18} />
      </button>
      <div className="w-px h-6 bg-gray-300 mx-1"></div>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        className={`p-2 rounded transition-all duration-200 ${
          editor.isActive('bulletList')
            ? 'bg-blue-600 text-white'
            : 'text-gray-700 hover:bg-gray-200'
        }`}
      >
        <List size={18} />
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        className={`p-2 rounded transition-all duration-200 ${
          editor.isActive('orderedList')
            ? 'bg-blue-600 text-white'
            : 'text-gray-700 hover:bg-gray-200'
        }`}
      >
        <ListOrdered size={18} />
      </button>
      <div className="w-px h-6 bg-gray-300 mx-1"></div>
      <label className="p-2 text-gray-700 hover:bg-gray-200 rounded cursor-pointer transition-all duration-200">
        <Image size={18} />
        <input type="file" accept="image/*" multiple onChange={onImageInsert} hidden />
      </label>
    </div>
  );
};

const NewsletterEditor = ({ initialData = {}, isEditing = false, onSave, departmentId }) => {
  const [formData, setFormData] = useState({
    title: initialData.title || '',
    subtitle: initialData.subtitle || '',
    description: initialData.description || '',
    url: initialData.url || '',
    uploaded_images: [],
  });
  const [imagePreviews, setImagePreviews] = useState(
    initialData.images?.map((img) => ({ url: img.image, id: img.id })) || []
  );
  const [imagesToDelete, setImagesToDelete] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const isSubmittingRef = useRef(false);
  const hasSubmittedRef = useRef(false); // Track if a successful submission has occurred
  const fileInputRef = useRef(null);
  const sortableRef = useRef(null);
  const submitTimeoutRef = useRef(null);
  const navigate = useNavigate();

  const editor = useEditor({
    extensions: [
      StarterKit,
      UnderlineExtension,
      ImageExtension.configure({ inline: true, allowBase64: true }),
      Placeholder.configure({ placeholder: 'Enter your content here...', emptyEditorClass: 'text-gray-400' }),
    ],
    content: initialData.description || '',
    onUpdate: ({ editor }) => {
      setFormData((prev) => ({ ...prev, description: editor.getHTML() }));
    },
    editorProps: { attributes: { class: 'prose max-w-none focus:outline-none text-gray-800' } },
  });

  useEffect(() => {
    if (editor && initialData.description) {
      editor.commands.setContent(initialData.description);
    }
  }, [editor, initialData.description]);

  useEffect(() => {
    setFormData({
      title: initialData.title || '',
      subtitle: initialData.subtitle || '',
      description: initialData.description || '',
      url: initialData.url || '',
      uploaded_images: [],
    });
    setImagePreviews(initialData.images?.map((img) => ({ url: img.image, id: img.id })) || []);
    setImagesToDelete([]);
  }, [initialData]);

  useEffect(() => {
    if (sortableRef.current) {
      Sortable.create(sortableRef.current, {
        animation: 150,
        handle: '.drag-handle',
        onEnd: (evt) => {
          const newPreviews = [...imagePreviews];
          const [movedItem] = newPreviews.splice(evt.oldIndex, 1);
          newPreviews.splice(evt.newIndex, 0, movedItem);
          setImagePreviews(newPreviews);
          setFormData((prev) => ({
            ...prev,
            uploaded_images: newPreviews
              .filter((preview) => !preview.id)
              .map((preview) => preview.file),
          }));
        },
      });
    }
  }, [imagePreviews]);

  useEffect(() => {
    // Cleanup on component unmount to prevent submissions during refresh
    return () => {
      if (submitTimeoutRef.current) {
        clearTimeout(submitTimeoutRef.current);
        console.log('Cleared pending submission timeout on unmount');
      }
    };
  }, []);

  const resetForm = useCallback(() => {
    setFormData({
      title: '',
      subtitle: '',
      description: '',
      url: '',
      uploaded_images: [],
    });
    setImagePreviews([]);
    setImagesToDelete([]);
    if (editor) {
      editor.commands.setContent('');
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    isSubmittingRef.current = false;
    hasSubmittedRef.current = false;
  }, [editor]);

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  }, []);

  const handleImageChange = useCallback((e) => {
    const files = Array.from(e.target.files);
    if (files.length + imagePreviews.length > 5) {
      toast.error('Maximum 5 images allowed');
      return;
    }
    const validFiles = files.filter((file) => {
      if (file.size === 0) {
        toast.error(`${file.name} is empty. Please select a valid image.`);
        return false;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} is too large. Max size is 5MB`);
        return false;
      }
      return true;
    });
    if (validFiles.length === 0) return;
    setFormData((prev) => ({
      ...prev,
      uploaded_images: [...prev.uploaded_images, ...validFiles],
    }));
    setImagePreviews((prev) => [
      ...prev,
      ...validFiles.map((file) => ({ url: URL.createObjectURL(file), file })),
    ]);
  }, [imagePreviews]);

  const handleRemoveImage = useCallback((index) => {
    const newPreviews = [...imagePreviews];
    const removed = newPreviews.splice(index, 1)[0];
    setImagePreviews(newPreviews);
    setFormData((prev) => ({
      ...prev,
      uploaded_images: prev.uploaded_images.filter((img) => img !== removed.file),
    }));
    if (removed.id && isEditing) {
      setImagesToDelete((prev) => [...prev, removed.id]);
    }
  }, [imagePreviews, isEditing]);

  const handleImageInsert = useCallback((e) => {
    const files = Array.from(e.target.files);
    files.forEach((file) => {
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} is too large. Max size is 5MB`);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        editor.chain().focus().setImage({ src: reader.result }).run();
      };
      reader.readAsDataURL(file);
    });
  }, [editor]);

  const generateUUID = useCallback(() => {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }, []);

  const debounce = (func, wait) => {
    return (...args) => {
      if (submitTimeoutRef.current) {
        clearTimeout(submitTimeoutRef.current);
        console.log('Cleared previous debounce timeout');
      }
      submitTimeoutRef.current = setTimeout(() => {
        func(...args);
      }, wait);
    };
  };

  const handleSubmit = useCallback(
    debounce(async (status) => {
      if (isSubmittingRef.current || hasSubmittedRef.current) {
        console.log('Submission blocked:', {
          isSubmitting: isSubmittingRef.current,
          hasSubmitted: hasSubmittedRef.current,
        });
        return;
      }
      isSubmittingRef.current = true;
      setIsSubmitting(true);

      console.log('Initiating submission with status:', status);

      if (!formData.title) {
        toast.error('Title is required');
        isSubmittingRef.current = false;
        setIsSubmitting(false);
        return;
      }
      if (!formData.description) {
        toast.error('Description is required');
        isSubmittingRef.current = false;
        setIsSubmitting(false);
        return;
      }

      let csrfToken = document.querySelector('[name=csrfmiddlewaretoken]')?.value;
      if (!csrfToken) {
        try {
          console.log('Fetching CSRF token');
          const csrfResponse = await api.get('http://localhost:8000/api/get-csrf-token/');
          csrfToken = csrfResponse.data.csrfToken;
          const csrfInput = document.createElement('input');
          csrfInput.type = 'hidden';
          csrfInput.name = 'csrfmiddlewaretoken';
          csrfInput.value = csrfToken;
          document.body.appendChild(csrfInput);
        } catch (error) {
          console.error('Failed to fetch CSRF token:', error);
          toast.error('Failed to authenticate. Please refresh and try again.');
          isSubmittingRef.current = false;
          setIsSubmitting(false);
          return;
        }
      }

      const requestId = generateUUID();
      console.log('Generated request_id:', requestId);

      const data = {
        title: formData.title,
        subtitle: formData.subtitle || '',
        description: formData.description,
        url: formData.url || '',
        status,
        department_id: departmentId,
        request_id: requestId,
        uploaded_images: formData.uploaded_images,
        images_to_delete: imagesToDelete,
      };

      try {
        const formDataToSend = new FormData();
        Object.keys(data).forEach((key) => {
          if (key === 'uploaded_images') {
            data[key].forEach((image) => {
              formDataToSend.append(`uploaded_images[]`, image);
            });
          } else if (key === 'images_to_delete') {
            data[key].forEach((id) => {
              formDataToSend.append(`images_to_delete[]`, id);
            });
          } else {
            formDataToSend.append(key, data[key]);
          }
        });

        console.log('Sending API request with data:', {
          title: data.title,
          subtitle: data.subtitle,
          description: data.description,
          url: data.url,
          status: data.status,
          department_id: data.department_id,
          request_id: data.request_id,
          uploaded_images: data.uploaded_images.map(img => img.name),
          images_to_delete: data.images_to_delete,
        });

        let response;
        if (isEditing) {
          response = await api.patch(`newsletters/${initialData.id}/`, formDataToSend, {
            headers: {
              'Content-Type': 'multipart/form-data',
              'X-CSRFToken': csrfToken,
            },
            withCredentials: true,
            params: { department_id: departmentId },
          });
        } else {
          response = await api.post('newsletters/', formDataToSend, {
            headers: {
              'Content-Type': 'multipart/form-data',
              'X-CSRFToken': csrfToken,
            },
            withCredentials: true,
          });
        }
        toast.success(response.data.message);
        if (response.data.warning) {
          toast(response.data.warning, { icon: '⚠️' });
        }
        hasSubmittedRef.current = true; // Mark submission as successful
        onSave(data);
        resetForm();
        // Navigate to refresh the page and display the newsletter
        navigate(0); // Force page refresh
      } catch (error) {
        console.error('Save error details:', error.response?.data || error.message);
        if (error.response?.status === 429 && hasSubmittedRef.current) {
          console.log('Suppressing 429 error toast due to prior successful submission');
          // Silently ignore duplicate error if a successful submission occurred
        } else if (error.response?.status === 429) {
          toast.error('Please wait a moment before trying again.');
        } else if (error.response?.status === 403) {
          toast.error('Session expired. Please log in again.');
          navigate('/login');
        } else if (error.response?.status === 404) {
          toast.error('Newsletter not found. Please refresh and try again.');
        } else {
          toast.error(error.response?.data?.message || 'Failed to save newsletter. Please try again.');
        }
      } finally {
        isSubmittingRef.current = false;
        setIsSubmitting(false);
      }
    }, 1500),
    [formData, imagesToDelete, isEditing, initialData.id, departmentId, navigate, onSave, resetForm, generateUUID]
  );

  return (
    <div className="max-w-4xl mx-auto p-6 bg-gray-50 min-h-screen">
      <Toaster position="top-right" toastOptions={{ className: 'bg-white text-gray-800 shadow-lg border border-gray-200' }} />
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">
          {isEditing ? 'Edit Newsletter' : 'Create Newsletter'}
        </h1>
        <button
          onClick={() => setIsPreviewOpen(true)}
          className="flex items-center gap-2 bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors"
        >
          <Eye size={16} />
          Preview
        </button>
      </div>
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Title *</label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter newsletter title"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Subtitle</label>
            <input
              type="text"
              name="subtitle"
              value={formData.subtitle}
              onChange={handleChange}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter newsletter subtitle"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Description *</label>
            {editor && <ToolbarPlugin editor={editor} onImageInsert={handleImageInsert} />}
            <EditorContent
              editor={editor}
              className="w-full p-4 border border-gray-300 rounded-b-lg min-h-[200px] focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent prose max-w-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Images (Max 5)</label>
            <div
              className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors"
              onDrop={(e) => {
                e.preventDefault();
                const files = Array.from(e.dataTransfer.files);
                handleImageChange({ target: { files } });
              }}
              onDragOver={(e) => e.preventDefault()}
            >
              <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <p className="text-gray-600">Drag and drop images here, or click to select</p>
              <input
                type="file"
                accept="image/*"
                ref={fileInputRef}
                multiple
                onChange={handleImageChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Select Images
              </button>
            </div>
            {imagePreviews.length > 0 && (
              <div
                ref={sortableRef}
                className="mt-4 grid grid-cols-2 md:grid-cols-3 gap-4"
              >
                {imagePreviews.map((preview, index) => (
                  <div
                    key={index}
                    className="relative group rounded-lg overflow-hidden border border-gray-200"
                  >
                    <img
                      src={preview.url}
                      alt={`Preview ${index + 1}`}
                      className="w-full h-24 object-cover"
                    />
                    <div className="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(index)}
                        className="bg-red-600 text-white p-2 rounded-full hover:bg-red-700"
                        title="Remove Image"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">URL</label>
            <input
              type="url"
              name="url"
              value={formData.url}
              onChange={handleChange}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="https://example.com"
            />
          </div>
          <div className="flex gap-4 pt-4">
            <button
              type="button"
              onClick={() => handleSubmit('draft')}
              disabled={isSubmitting}
              className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              <Save size={16} />
              Save as Draft
            </button>
            <button
              type="button"
              onClick={() => handleSubmit('published')}
              disabled={isSubmitting}
              className="flex items-center gap-2 bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
            >
              <Send size={16} />
              Publish
            </button>
          </div>
        </div>
      </div>

      {/* Preview Modal */}
      <Transition appear show={isPreviewOpen} as={Fragment}>
        <Dialog as="div" className="relative z-50" onClose={() => setIsPreviewOpen(false)}>
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-300"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-200"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black bg-opacity-50" />
          </Transition.Child>
          <div className="fixed inset-0 overflow-y-auto">
            <div className="flex min-h-full items-center justify-center p-4">
              <Transition.Child
                as={Fragment}
                enter="ease-out duration-300"
                enterFrom="opacity-0 scale-95"
                enterTo="opacity-100 scale-100"
                leave="ease-in duration-200"
                leaveFrom="opacity-100 scale-100"
                leaveTo="opacity-0 scale-95"
              >
                <Dialog.Panel className="w-full max-w-2xl bg-white rounded-lg shadow-xl p-6">
                  <div className="flex justify-between items-center mb-4">
                    <Dialog.Title as="h3" className="text-lg font-semibold text-gray-900">
                      Newsletter Preview
                    </Dialog.Title>
                    <button
                      onClick={() => setIsPreviewOpen(false)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <X size={24} />
                    </button>
                  </div>
                  <div className="space-y-4">
                    <h1 className="text-2xl font-bold text-gray-900">{formData.title || 'Untitled'}</h1>
                    {formData.subtitle && <h2 className="text-lg text-gray-600">{formData.subtitle}</h2>}
                    {formData.description && (
                      <div className="prose max-w-none" dangerouslySetInnerHTML={{ __html: formData.description }} />
                    )}
                    {imagePreviews.length > 0 && (
                      <div className="grid grid-cols-1 gap-4">
                        {imagePreviews.map((preview, index) => (
                          <img
                            key={index}
                            src={preview.url}
                            alt={`Preview ${index + 1}`}
                            className="w-full h-48 object-cover rounded-lg"
                          />
                        ))}
                      </div>
                    )}
                    {formData.url && (
                      <a
                        href={formData.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800"
                      >
                        <LinkIcon size={16} />
                        {formData.url}
                      </a>
                    )}
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </Dialog>
      </Transition>
    </div>
  );
};

export default NewsletterEditor;