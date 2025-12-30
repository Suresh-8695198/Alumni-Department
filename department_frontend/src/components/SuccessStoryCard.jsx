import React, { useState } from 'react';
import { Edit, Eye, Trash2, MoreVertical, Calendar, Link, FileText, Clock } from 'lucide-react';
import { Carousel } from 'react-responsive-carousel';
import 'react-responsive-carousel/lib/styles/carousel.min.css';

const SuccessStoryCard = ({ story, onEdit, onView, onDelete }) => {
  const [showActions, setShowActions] = useState(false);

  const isValidImageUrl = (url) => {
    if (!url || typeof url !== 'string') return false;
    const localRegex = /^\/media\/success_stories\/[a-zA-Z0-9]+\/[a-zA-Z0-9_.-]+$/;
    return localRegex.test(url);
  };

  const hasValidImages = story.images && Array.isArray(story.images) && story.images.length > 0 && story.images.every(img => img && img.image && isValidImageUrl(img.image));

  const placeholderImage = 'https://placehold.co/150x150?text=Image+Not+Found';

  const now = new Date();
  const expiresAt = new Date(story.expires_at);
  const isExpired = expiresAt < now;
  const daysLeft = Math.ceil((expiresAt - now) / (1000 * 60 * 60 * 24));

  return (
    <div className="relative bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-lg transition-all duration-300 overflow-hidden group">
      {/* Status Badge */}
      <div className={`absolute top-3 right-3 px-2 py-1 rounded-full text-xs font-medium ${isExpired ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'} z-10`}>
        {isExpired ? 'Expired' : 'Active'}
      </div>

      {/* Image Carousel */}
      {hasValidImages ? (
        <div className="relative">
          <Carousel showThumbs={false} autoPlay infiniteLoop showStatus={false} showIndicators={story.images.length > 1}>
            {story.images.map((image, index) => (
              <div key={index} className="h-48">
                <img
                  src={image.image}
                  alt={`Success Story image ${index + 1}`}
                  className="w-full h-full object-cover"
                  onError={(e) => (e.target.src = placeholderImage)}
                />
              </div>
            ))}
          </Carousel>
          {story.images.length > 1 && (
            <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 flex space-x-1">
              {story.images.map((_, index) => (
                <div key={index} className="w-2 h-2 bg-white rounded-full opacity-50"></div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="h-48 bg-gray-100 flex items-center justify-center">
          <FileText className="w-12 h-12 text-gray-400" />
        </div>
      )}

      <div className="p-5">
        {/* Title */}
        <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">{story.title || 'Untitled'}</h3>

        {/* Description Preview */}
        {story.description && (
          <div className="text-sm text-gray-700 mb-3 line-clamp-3" dangerouslySetInnerHTML={{ __html: story.description }} />
        )}

        {/* URL Link */}
        {story.url && (
          <a
            href={story.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 text-sm font-medium mb-3 transition-colors"
          >
            <Link size={14} />
            View Link
          </a>
        )}

        {/* Metadata */}
        <div className="flex items-center justify-between text-xs text-gray-500 mb-4">
          <div className="flex items-center gap-1">
            <Calendar size={12} />
            <span>{new Date(story.created_at).toLocaleDateString()}</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock size={12} />
            <span>{isExpired ? 'Expired' : `${daysLeft} days left`}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          <button
            onClick={onView}
            className="flex-1 flex items-center justify-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors duration-200 text-sm font-medium"
          >
            <Eye size={16} />
            View
          </button>

          {/* More Actions Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowActions(!showActions)}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <MoreVertical size={16} />
            </button>

            {showActions && (
              <div className="absolute right-0 bottom-full mb-2 w-32 bg-white border border-gray-200 rounded-lg shadow-lg z-20">
                <button
                  onClick={() => {
                    onEdit();
                    setShowActions(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-blue-600 hover:bg-blue-50 transition-colors"
                >
                  <Edit size={14} />
                  Edit
                </button>
                <button
                  onClick={() => {
                    onDelete();
                    setShowActions(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                >
                  <Trash2 size={14} />
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Overlay for actions */}
      {showActions && (
        <div
          className="fixed inset-0 z-10"
          onClick={() => setShowActions(false)}
        ></div>
      )}
    </div>
  );
};

export default SuccessStoryCard;