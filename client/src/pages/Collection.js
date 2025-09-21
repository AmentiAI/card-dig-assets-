import React from 'react';
import { useQuery } from 'react-query';
import { cardsAPI } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const Collection = () => {
  const { data: collection, isLoading } = useQuery(
    'my-collection',
    () => cardsAPI.getMyCollection(),
    {
      select: (response) => response.data
    }
  );

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow-sm p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            My Collection
          </h1>
          <p className="text-gray-600">
            Collection management page - Coming soon!
          </p>
        </div>
      </div>
    </div>
  );
};

export default Collection;
