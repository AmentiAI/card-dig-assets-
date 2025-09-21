import React from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from 'react-query';
import { cardsAPI } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const CardDetails = () => {
  const { id } = useParams();

  const { data: card, isLoading } = useQuery(
    ['card', id],
    () => cardsAPI.getCard(id),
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

  if (!card) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Card not found</h1>
          <p className="text-gray-600">The card you're looking for doesn't exist.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow-sm p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            {card.name}
          </h1>
          <p className="text-gray-600">
            Card details page - Coming soon!
          </p>
        </div>
      </div>
    </div>
  );
};

export default CardDetails;
