import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Eye, ShoppingCart, Star } from 'lucide-react';
import { useCart } from '../contexts/CartContext';

const Card = ({ item, type = 'card' }) => {
  const { addToCart, addToWishlist, isInWishlist } = useCart();

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(item);
  };

  const handleAddToWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isInWishlist(item.id)) {
      return;
    }
    addToWishlist(item);
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(price);
  };

  const getCardImage = () => {
    if (item.image_url) {
      return item.image_url;
    }
    // Placeholder image
    return `https://via.placeholder.com/300x400/3b82f6/ffffff?text=${encodeURIComponent(item.name || 'Card')}`;
  };

  const getCardTitle = () => {
    if (type === 'listing') {
      return item.name || item.card_name || 'Card';
    }
    return item.name || 'Card';
  };

  const getCardSubtitle = () => {
    if (type === 'listing') {
      return item.player_name || item.sport_name || '';
    }
    return item.player_name || item.sport_name || '';
  };

  const getCardPrice = () => {
    if (type === 'listing' && item.price) {
      return formatPrice(item.price);
    }
    return null;
  };

  const getCardCondition = () => {
    if (type === 'listing' && item.condition) {
      return item.condition;
    }
    return null;
  };

  const getCardYear = () => {
    return item.year || '';
  };

  const getCardRarity = () => {
    return item.rarity || '';
  };

  const getListingType = () => {
    if (type === 'listing') {
      return item.listing_type;
    }
    return null;
  };

  const getDigitalPhysical = () => {
    if (type === 'listing') {
      const types = [];
      if (item.is_digital) types.push('Digital');
      if (item.is_physical) types.push('Physical');
      return types.join(' / ');
    }
    return null;
  };

  return (
    <div className="group relative bg-white rounded-lg shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden">
      {/* Image */}
      <div className="relative aspect-[3/4] overflow-hidden">
        <img
          src={getCardImage()}
          alt={getCardTitle()}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        
        {/* Overlay */}
        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all duration-300">
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <Link
              to={type === 'listing' ? `/listings/${item.id}` : `/card/${item.id}`}
              className="btn btn-primary btn-sm mr-2"
            >
              <Eye className="w-4 h-4 mr-1" />
              View
            </Link>
            {type === 'listing' && item.price && (
              <button
                onClick={handleAddToCart}
                className="btn btn-secondary btn-sm"
              >
                <ShoppingCart className="w-4 h-4 mr-1" />
                Add
              </button>
            )}
          </div>
        </div>

        {/* Wishlist Button */}
        <button
          onClick={handleAddToWishlist}
          className={`absolute top-2 right-2 p-2 rounded-full transition-colors ${
            isInWishlist(item.id)
              ? 'bg-red-500 text-white'
              : 'bg-white bg-opacity-80 text-gray-600 hover:bg-red-500 hover:text-white'
          }`}
        >
          <Heart className="w-4 h-4" />
        </button>

        {/* Listing Type Badge */}
        {type === 'listing' && (
          <div className="absolute top-2 left-2">
            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
              getListingType() === 'sale' 
                ? 'bg-green-100 text-green-800'
                : getListingType() === 'trade'
                ? 'bg-blue-100 text-blue-800'
                : 'bg-purple-100 text-purple-800'
            }`}>
              {getListingType()?.charAt(0).toUpperCase() + getListingType()?.slice(1)}
            </span>
          </div>
        )}

        {/* Digital/Physical Badge */}
        {type === 'listing' && getDigitalPhysical() && (
          <div className="absolute bottom-2 left-2">
            <span className="px-2 py-1 text-xs font-semibold bg-primary-100 text-primary-800 rounded-full">
              {getDigitalPhysical()}
            </span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="font-semibold text-gray-900 mb-1 line-clamp-2">
          {getCardTitle()}
        </h3>
        
        {getCardSubtitle() && (
          <p className="text-sm text-gray-600 mb-2 line-clamp-1">
            {getCardSubtitle()}
          </p>
        )}

        <div className="flex items-center justify-between mb-2">
          {getCardYear() && (
            <span className="text-sm text-gray-500">{getCardYear()}</span>
          )}
          {getCardRarity() && (
            <span className="text-sm text-primary-600 font-medium">
              {getCardRarity()}
            </span>
          )}
        </div>

        {getCardCondition() && (
          <div className="flex items-center mb-2">
            <span className="text-sm text-gray-500">Condition: </span>
            <span className="text-sm font-medium text-gray-900 ml-1">
              {getCardCondition()}
            </span>
          </div>
        )}

        {type === 'listing' && (
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Star className="w-4 h-4 text-yellow-400 mr-1" />
              <span className="text-sm text-gray-600">
                {item.seller_username || 'Seller'}
              </span>
            </div>
            {getCardPrice() && (
              <span className="text-lg font-bold text-primary-600">
                {getCardPrice()}
              </span>
            )}
          </div>
        )}

        {type === 'card' && (
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-500">
              {item.sport_name || 'Sports Card'}
            </span>
            <Link
              to={`/card/${item.id}`}
              className="text-primary-600 hover:text-primary-700 text-sm font-medium"
            >
              View Details
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default Card;
