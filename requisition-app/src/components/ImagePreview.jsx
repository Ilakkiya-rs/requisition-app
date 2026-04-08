import { useState, useEffect } from 'react';
import { X } from 'lucide-react';

export const ImagePreview = ({ file, onRemove }) => {
    const [isOpen, setIsOpen] = useState(false);
    const isImage = file.type?.startsWith('image/');
    
    useEffect(() => {
        if (!isOpen) return;
        
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                setIsOpen(false);
            }
        };
        
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [isOpen]);
    
    if (!isImage) {
        return null;
    }

    return (
        <>
            {/* Grid Item - 250x250 Preview */}
            <div className="relative group w-[250px] h-[250px] rounded-lg overflow-hidden border border-slate-200 shadow-sm hover:shadow-md transition-all">
                {/* Image */}
                <img 
                    src={file.url} 
                    alt={file.name}
                    className="w-full h-full object-cover cursor-pointer"
                    onClick={() => setIsOpen(true)}
                />
                
                {/* Hover Overlay with Preview Text */}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all duration-200 flex items-center justify-center cursor-pointer"
                     onClick={() => setIsOpen(true)}>
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 text-white font-semibold text-sm">
                        Preview
                    </span>
                </div>
                
                {/* Cancel Button - Top Right */}
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        onRemove();
                    }}
                    className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white p-1.5 rounded-full shadow-md hover:shadow-lg transition-all opacity-0 group-hover:opacity-100"
                    aria-label="Remove image"
                >
                    <X className="h-4 w-4" />
                </button>

                {/* Image Name - Bottom */}
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-2">
                    <p className="text-white text-xs font-medium truncate">{file.name}</p>
                </div>
            </div>

            {/* Modal - Fullscreen View */}
            {isOpen && (
                <div 
                    className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
                    onClick={() => setIsOpen(false)}
                >
                    <div className="relative max-w-4xl max-h-[90vh]" onClick={e => e.stopPropagation()}>
                        {/* Close Button */}
                        <button
                            onClick={() => setIsOpen(false)}
                            className="absolute -top-10 right-0 text-white hover:text-red-400 transition-colors"
                            aria-label="Close modal"
                        >
                            <X className="h-6 w-6" />
                        </button>
                        
                        {/* Full Image */}
                        <img 
                            src={file.url} 
                            alt={file.name}
                            className="max-w-full max-h-[80vh] object-contain rounded-lg shadow-2xl"
                        />
                        
                        {/* Image Info */}
                        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4 rounded-b-lg">
                            <p className="text-white font-semibold">{file.name}</p>
                            <p className="text-gray-300 text-sm mt-1">Click anywhere to close</p>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};
