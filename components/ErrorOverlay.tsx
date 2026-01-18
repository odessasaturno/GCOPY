
import React from 'react';

interface ErrorOverlayProps {
  title: string;
  message: string;
}

const ErrorOverlay: React.FC<ErrorOverlayProps> = ({ title, message }) => {
  return (
    <div className="fixed inset-0 bg-dark-900 bg-opacity-95 z-50 flex items-center justify-center p-4 font-sans">
      <div className="bg-dark-800 border border-red-500 rounded-lg p-8 max-w-2xl text-center shadow-2xl animate-fade-in">
        <h2 className="text-2xl font-bold text-red-500 mb-4">{title}</h2>
        <p className="text-gray-300 mb-6">{message}</p>
        
        <div className="space-y-6 text-left">
            <div>
                <h3 className="font-semibold text-lg text-white mb-2">1. Missing Environment Variables</h3>
                <p className="text-gray-400 mb-3 text-sm">
                    Your Supabase URL and Key are not set. Please ensure you have a configuration file or environment variables set up correctly.
                </p>
                <code className="bg-dark-900 text-brand-orange-500 p-3 rounded-md block whitespace-pre-wrap text-sm">
                  {`// Example for a .env file
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_KEY=your-public-anon-key`}
                </code>
            </div>
            <div>
                <h3 className="font-semibold text-lg text-white mb-2">2. Incorrect CORS Settings</h3>
                <p className="text-gray-400 mb-3 text-sm">
                    If your credentials are correct, the issue might be CORS. Supabase needs to know which domains can access it. Go to your Supabase dashboard and add your application's URL to the CORS origins list.
                </p>
                <div className="text-sm bg-dark-900 p-3 rounded-md">
                    <p className="text-gray-300">
                        <span className="font-semibold">Dashboard Location:</span> <code className="text-brand-orange-500">Project Settings &gt; API &gt; CORS configuration</code>
                    </p>
                    <p className="text-gray-300 mt-2">
                        <span className="font-semibold">URL to add (for local development):</span> <code className="text-brand-orange-500">http://localhost:your_port_number</code>
                    </p>
                </div>
            </div>
        </div>

        <p className="text-gray-400 mt-8 text-xs">
          After making changes, please refresh the page.
        </p>
      </div>
    </div>
  );
};

export default ErrorOverlay;
