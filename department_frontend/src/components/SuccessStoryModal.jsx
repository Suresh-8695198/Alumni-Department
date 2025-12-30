import React, { useState, useEffect } from 'react';
import { X, Upload, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import { v4 as uuidv4 } from 'uuid';

const SuccessStoryModal = ({ isOpen, onClose, story, departmentId, onSave }) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    url: '',
    uploaded_images: [],
    request_id: uuidv4(),
  });
  const [existingImages, setExistingImages] = useState([]);
  const [previewImages, setPreviewImages] = useState([]);
  const [imagesToDelete, setImagesToDelete] = useState([]);
  const [error, setError] = useState(null);
  const [wordCount, setWordCount] = useState(0);
  const MAX_WORDS = 500;

  const placeholderImage = 'https://placehold.co/150x150?text=Image+Not+Found';

  const resetForm = () => {
    const newRequestId = uuidv4();
    setFormData({
      title: '',
      description: '',
      url: '',
      uploaded_images: [],
      request_id: newRequestId,
    });
    setExistingImages([]);
    setPreviewImages([]);
    setImagesToDelete([]);
    setWordCount(0);
    setError(null);
  };

  useEffect(() => {
    if (story) {
      setFormData({
        title: story.title || '',
        description: story.description || '',
        url: story.url || '',
        uploaded_images: [],
        request_id: uuidv4(),
      });
      const validImages = Array.isArray(story.images)
        ? story.images.filter(
            (img) =>
              img &&
              typeof img === 'object' &&
              img.id &&
              img.image &&
              typeof img.image === 'string' &&
              (img.image.match(/^https:\/\/res\.cloudinary\.com\/[a-zA-Z0-9]+\/image\/upload\/v[0-9]+\/success_stories\/[a-zA-Z0-9]+\/[a-zA-Z0-9_.-]+$/) ||
               img.image.match(/^\/media\/success_stories\/[a-zA-Z0-9]+\/[a-zA-Z0-9_.-]+$/))
          )
        : [];
      setExistingImages(validImages);
      setPreviewImages([]);
      setImagesToDelete([]);
      const descriptionText = story.description || '';
      const words = descriptionText
        .trim()
        .split(/\s+/)
        .filter((word) => word.length > 0);
      setWordCount(words.length);
    } else {
      resetForm();
    }
  }, [story]);

  useEffect(() => {
    if (isOpen && !story) {
      resetForm();
    }
  }, [isOpen, story]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleDescriptionChange = (e) => {
    const value = e.target.value;
    const words = value.trim().split(/\s+/).filter((word) => word.length > 0);
    if (words.length <= MAX_WORDS) {
      setFormData({ ...formData, description: value });
      setWordCount(words.length);
    } else {
      toast.error(`Description cannot exceed ${MAX_WORDS} words.`);
    }
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    const validFiles = files.filter(file => file.size > 0 && file.type.startsWith('image/'));
    if (validFiles.length < files.length) {
      toast.error('Some selected files are invalid or empty.');
    }
    setFormData({ ...formData, uploaded_images: [...formData.uploaded_images, ...validFiles] });
    const previews = validFiles.map((file) => URL.createObjectURL(file));
    setPreviewImages([...previewImages, ...previews]);
  };

  const handleRemoveNewImage = (index) => {
    const newImages = [...formData.uploaded_images];
    const newPreviews = [...previewImages];
    newImages.splice(index, 1);
    newPreviews.splice(index, 1);
    setFormData({ ...formData, uploaded_images: newImages });
    setPreviewImages(newPreviews);
  };

  const handleRemoveExistingImage = (index, imageId) => {
    const newExistingImages = [...existingImages];
    newExistingImages.splice(index, 1);
    setExistingImages(newExistingImages);
    setImagesToDelete([...imagesToDelete, imageId]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!departmentId) {
      setError('Department ID is missing. Please log in again.');
      toast.error('Department ID is missing. Please log in again.');
      return;
    }

    const dataToSave = {
      title: formData.title,
      description: formData.description,
      url: formData.url,
      uploaded_images: formData.uploaded_images,
      images_to_delete: imagesToDelete,
      request_id: formData.request_id,
    };
    await onSave(dataToSave);
    resetForm();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">
            {story ? 'Edit Success Story' : 'Add Success Story'}
          </h2>
          <button
            onClick={() => { onClose(); resetForm(); }}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 flex items-center gap-3">
              <AlertTriangle size={20} />
              <span className="font-medium">{error}</span>
            </div>
          )}

          <form id="success-story-form" onSubmit={handleSubmit} className="space-y-6">
            {/* Title Field */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Title *</label>
              <input
                type="text"
                name="title"
                value={formData.title || ''}
                onChange={handleInputChange}
                placeholder="Enter story title"
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            {/* Description Field */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Description *</label>
              <div className="relative">
                <textarea
                  name="description"
                  value={formData.description || ''}
                  onChange={handleDescriptionChange}
                  placeholder="Share the inspiring details of your success story..."
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  rows="6"
                />
                <div className="absolute bottom-3 right-3 bg-white px-2 py-1 rounded text-xs text-gray-500 border">
                  {wordCount}/{MAX_WORDS} words
                </div>
              </div>
            </div>

            {/* URL Field */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">URL (Optional)</label>
              <input
                type="url"
                name="url"
                value={formData.url || ''}
                onChange={handleInputChange}
                placeholder="https://example.com"
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Images Section */}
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
                <input type="file" accept="image/*" multiple onChange={handleImageChange} hidden />
                <button
                  type="button"
                  onClick={() => document.querySelector('input[type="file"]').click()}
                  className="mt-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Select Images
                </button>
              </div>
              {(existingImages.length > 0 || previewImages.length > 0) && (
                <div className="mt-4 grid grid-cols-2 md:grid-cols-3 gap-4">
                  {existingImages.map((img, index) => (
                    <div key={`existing-${img.id}`} className="relative group rounded-lg overflow-hidden border border-gray-200">
                      <img
                        src={img.image || placeholderImage}
                        alt={`Existing ${index + 1}`}
                        className="w-full h-24 object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveExistingImage(index, img.id)}
                        className="absolute -top-2 -right-2 w-8 h-8 bg-red-600 text-white rounded-full hover:bg-red-700 flex items-center justify-center"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                  {previewImages.map((img, index) => (
                    <div key={`preview-${index}`} className="relative group rounded-lg overflow-hidden border border-gray-200">
                      <img
                        src={img}
                        alt={`New ${index + 1}`}
                        className="w-full h-24 object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveNewImage(index)}
                        className="absolute -top-2 -right-2 w-8 h-8 bg-red-600 text-white rounded-full hover:bg-red-700 flex items-center justify-center"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 p-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => { onClose(); resetForm(); }}
            className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => document.getElementById('success-story-form').requestSubmit()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            {story ? 'Update Story' : 'Create Story'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SuccessStoryModal;