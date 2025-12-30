import React from 'react';
import { Carousel } from 'react-responsive-carousel';
import 'react-responsive-carousel/lib/styles/carousel.min.css';
import { Transition, Dialog } from '@headlessui/react';
import { Fragment } from 'react';
import { ShareIcon, ArrowTopRightOnSquareIcon } from '@heroicons/react/24/outline';

const NewsletterModal = ({ newsletter, isOpen, onClose }) => {
  if (!isOpen || !newsletter) return null;

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-gradient-to-br from-purple-900/80 to-blue-900/80 backdrop-blur-sm" />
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
              <Dialog.Panel className="w-full max-w-4xl transform overflow-hidden rounded-lg bg-white p-6 md:p-8 text-left align-middle shadow-lg transition-all border border-gray-200">
                <div className="relative overflow-hidden">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
                    {/* Left: Images */}
                    <div className="order-2 md:order-1">
                      {newsletter.images && newsletter.images.length > 0 ? (
                        <Carousel
                          showThumbs={false}
                          autoPlay
                          infiniteLoop
                          interval={3500}
                          transitionTime={600}
                          className="rounded-lg overflow-hidden shadow-md"
                        >
                          {newsletter.images.map((image, index) => (
                            <div key={index} className="h-72 md:h-96 w-full bg-gray-100">
                              <img
                                src={image.image}
                                alt={`Image ${index + 1}`}
                                className="w-full h-full object-cover"
                                onError={(e) => (e.target.src = '/placeholder.jpg')}
                              />
                            </div>
                          ))}
                        </Carousel>
                      ) : (
                        <div className="h-72 md:h-96 w-full rounded-lg bg-gray-50 flex items-center justify-center border border-dashed border-gray-200">
                          <p className="text-gray-400">No preview images</p>
                        </div>
                      )}
                    </div>

                    {/* Right: Content */}
                    <div className="order-1 md:order-2 flex flex-col">
                      <div className="mb-2">
                        <h3 className="text-2xl md:text-3xl font-bold text-gray-900 leading-tight">{newsletter.title}</h3>
                        {newsletter.subtitle && (
                          <p className="text-sm md:text-base text-gray-600 mt-1">{newsletter.subtitle}</p>
                        )}
                      </div>

                      <div className="flex items-center text-sm text-gray-500 gap-3 mt-3">
                        <span>Published: {new Date(newsletter.created_at).toLocaleDateString()}</span>
                        <span className="mx-1">•</span>
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${newsletter.status === 'published' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                          {newsletter.status.charAt(0).toUpperCase() + newsletter.status.slice(1)}
                        </span>
                      </div>

                      <div className="mt-4 mb-4 flex-1 overflow-auto">
                        <div className="text-gray-700 prose prose-sm md:prose-base max-w-none leading-relaxed" dangerouslySetInnerHTML={{ __html: newsletter.description }} />
                      </div>

                      {newsletter.url && (
                        <a
                          href={newsletter.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center text-blue-600 hover:text-blue-800 font-medium space-x-2 mt-2"
                        >
                          <span>Open link</span>
                          <ArrowTopRightOnSquareIcon className="w-4 h-4" />
                        </a>
                      )}

                      <div className="mt-6 flex items-center gap-3 justify-end">
                        <button
                          type="button"
                          className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-md text-sm font-medium text-gray-700 hover:shadow-sm"
                          onClick={() => {
                            if (navigator.share) {
                              navigator.share({ title: newsletter.title, text: newsletter.subtitle || '', url: newsletter.url || window.location.href });
                            } else {
                              navigator.clipboard.writeText(newsletter.url || window.location.href);
                              alert('Link copied to clipboard');
                            }
                          }}
                        >
                          <ShareIcon className="w-4 h-4 text-gray-600" />
                          <span>Share</span>
                        </button>

                        <button
                          type="button"
                          className="bg-blue-600 text-white px-6 py-2 rounded-md font-medium hover:bg-blue-700 transition-colors duration-200"
                          onClick={onClose}
                        >
                          Close
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
};

export default NewsletterModal;