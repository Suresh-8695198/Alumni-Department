import React, { useState } from 'react';
import { Carousel } from 'react-responsive-carousel';
import 'react-responsive-carousel/lib/styles/carousel.min.css';
import { Edit, Eye, Trash2, MoreVertical, Calendar, Link, FileText } from 'lucide-react';

const NewsletterCard = ({ newsletter, onEdit, onView, onDelete }) => {
  const [showActions, setShowActions] = useState(false);
  const isDraft = newsletter.status === 'draft';

  const statusConfig = {
    draft: { bg: 'bg-blue-100', text: 'text-blue-800', border: 'border-blue-200' },
    published: { bg: 'bg-green-100', text: 'text-green-800', border: 'border-green-200' },
  };

  const config = statusConfig[newsletter.status] || statusConfig.draft;

  return (
    <div className={`relative bg-white rounded-xl shadow-sm border ${config.border} hover:shadow-lg transition-all duration-300 overflow-hidden group`}>
      {/* Status Badge */}
      <div className={`absolute top-3 right-3 px-2 py-1 rounded-full text-xs font-medium ${config.bg} ${config.text} z-10`}>
        {newsletter.status.charAt(0).toUpperCase() + newsletter.status.slice(1)}
      </div>

      {/* Image Carousel */}
      {newsletter.images && newsletter.images.length > 0 && (
        <div className="relative">
          <Carousel showThumbs={false} autoPlay infiniteLoop showStatus={false} showIndicators={newsletter.images.length > 1}>
            {newsletter.images.map((image, index) => (
              <div key={index} className="h-48">
                <img
                  src={image.image}
                  alt={`Newsletter image ${index + 1}`}
                  className="w-full h-full object-cover"
                  onError={(e) => (e.target.src = '/placeholder.jpg')}
                />
              </div>
            ))}
          </Carousel>
          {newsletter.images.length > 1 && (
            <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 flex space-x-1">
              {newsletter.images.map((_, index) => (
                <div key={index} className="w-2 h-2 bg-white rounded-full opacity-50"></div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="p-5">
        {/* Title and Subtitle */}
        <div className="mb-3">
          <h3 className="text-lg font-semibold text-gray-900 mb-1 line-clamp-2">{newsletter.title}</h3>
          {newsletter.subtitle && (
            <p className="text-sm text-gray-600 line-clamp-1">{newsletter.subtitle}</p>
          )}
        </div>

        {/* Description Preview */}
        {newsletter.description && (
          <div className="text-sm text-gray-700 mb-3 line-clamp-3" dangerouslySetInnerHTML={{ __html: newsletter.description }} />
        )}

        {/* URL Link */}
        {newsletter.url && (
          <a
            href={newsletter.url}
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
            <span>{new Date(newsletter.created_at).toLocaleDateString()}</span>
          </div>
          <div className="flex items-center gap-1">
            <FileText size={12} />
            <span>{newsletter.images ? newsletter.images.length : 0} images</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          {isDraft ? (
            <button
              onClick={onEdit}
              className="flex-1 flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors duration-200 text-sm font-medium"
            >
              <Edit size={16} />
              Edit
            </button>
          ) : (
            <button
              onClick={onView}
              className="flex-1 flex items-center justify-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors duration-200 text-sm font-medium"
            >
              <Eye size={16} />
              View
            </button>
          )}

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

export default NewsletterCard;