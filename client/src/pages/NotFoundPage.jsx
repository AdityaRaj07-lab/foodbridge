import React from 'react';
import { Link } from 'react-router-dom';
import { HelpCircle, ArrowLeft } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="max-w-md mx-auto text-center py-20 px-4">
      <HelpCircle className="w-16 h-16 text-forest-700 mx-auto mb-4" />
      <h1 className="text-3xl font-bold text-charcoal-900">404 - Page Not Found</h1>
      <p className="text-charcoal-600 mt-2 text-sm">
        The page you are looking for does not exist or may have been moved.
      </p>
      <div className="mt-6">
        <Link
          to="/"
          className="inline-flex items-center text-sm font-semibold text-forest-800 hover:text-forest-900"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          <span>Return to Homepage</span>
        </Link>
      </div>
    </div>
  );
}
