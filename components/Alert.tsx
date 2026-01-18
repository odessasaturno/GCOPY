
import React, { useState } from 'react';
import { InformationCircleIcon, XMarkIcon } from './icons';

interface AlertProps {
  message: string;
}

const Alert: React.FC<AlertProps> = ({ message }) => {
  const [isVisible, setIsVisible] = useState(true);

  if (!isVisible) {
    return null;
  }

  return (
    <div className="bg-dark-800 border border-dark-700 rounded-lg p-4 mb-6 flex items-start space-x-4 animate-fade-in" role="alert">
      <div className="flex-shrink-0 text-brand-orange-500">
        <InformationCircleIcon className="w-6 h-6" />
      </div>
      <div className="flex-1">
        <p className="font-bold text-white">Goryhub</p>
        <p className="text-gray-300 text-sm">{message}</p>
      </div>
      <div className="flex-shrink-0">
        <button 
          onClick={() => setIsVisible(false)}
          className="text-gray-400 hover:text-white transition-colors"
          aria-label="Close alert"
        >
          <XMarkIcon className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

export default Alert;