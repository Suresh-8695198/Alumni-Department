// src/components/DepartmentPortal/SuccessStoryDetailsModal.jsx
import React from 'react';
import { X, ChevronLeft, ChevronRight, Calendar, Link, Clock } from 'lucide-react';

const SuccessStoryDetailsModal = ({ isOpen, onClose, story }) => {
  const [currentImageIndex, setCurrentImageIndex] = React.useState(0);

  const handlePrev = () => {
    setCurrentImageIndex((prevIndex) =>
      prevIndex === 0 ? story.images.length - 1 : prevIndex - 1
    );
  };

  const handleNext = () => {
    setCurrentImageIndex((prevIndex) =>
      prevIndex === story.images.length - 1 ? 0 : prevIndex + 1
    );
  };

  const hasValidImages = story?.images && Array.isArray(story.images) && story.images.length > 0 && story.images.every(img => img.image && typeof img.image === 'string');

  if (!isOpen || !story) return null;

  const now = new Date();
  const expiresAt = new Date(story.expires_at);
  const isExpired = expiresAt < now;
  const daysLeft = Math.ceil((expiresAt - now) / (1000 * 60 * 60 * 24));

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-gray-200">
          <div>
            <h2 className="text-2xl font-semibold text-gray-900">{story.title || 'Untitled'}</h2>
            <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
              <div className="flex items-center gap-1">
                <Calendar size={16} />
                <span>{new Date(story.created_at).toLocaleDateString()}</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock size={16} />
                <span className={isExpired ? 'text-red-600' : 'text-green-600'}>
                  {isExpired ? 'Expired' : `${daysLeft} days left`}
                </span>
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {/* Image Carousel */}
          {hasValidImages ? (
            <div className="relative w-full h-64 bg-gray-100">
              <img
                src={story.images[currentImageIndex].image}
                alt={story.title || 'Success Story Image'}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.src = 'https://via.placeholder.com/150?text=Image+Not+Found';
                }}
              />
              {story.images.length > 1 && (
                <>
                  <button
                    onClick={handlePrev}
                    className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white rounded-full p-2 hover:bg-opacity-75 transition-colors"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    onClick={handleNext}
                    className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white rounded-full p-2 hover:bg-opacity-75 transition-colors"
                  >
                    <ChevronRight size={20} />
                  </button>
                  <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-2">
                    {story.images.map((_, index) => (
                      <button
                        key={index}
                        onClick={() => setCurrentImageIndex(index)}
                        className={`w-3 h-3 rounded-full transition-colors ${
                          index === currentImageIndex ? 'bg-white' : 'bg-gray-400'
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="w-full h-64 bg-gray-100 flex items-center justify-center text-gray-500">
              No Images Available
            </div>
          )}

          {/* Story Content */}
          <div className="p-6">
            <div className="prose max-w-none" dangerouslySetInnerHTML={{ __html: story.description || 'No description' }} />
            {story.url && (
              <a
                href={story.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 mt-4 text-blue-600 hover:text-blue-800 font-medium transition-colors"
              >
                <Link size={16} />
                Read More
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SuccessStoryDetailsModal;