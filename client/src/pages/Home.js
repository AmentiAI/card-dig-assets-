import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from 'react-query';
import { 
  Search, 
  TrendingUp, 
  Shield, 
  Truck, 
  Star,
  ArrowRight,
  Play,
  Users,
  Package,
  CreditCard
} from 'lucide-react';
import { listingsAPI, cardsAPI } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import Card from '../components/Card';

const Home = () => {
  // Fetch featured listings
  const { data: featuredListings, isLoading: listingsLoading } = useQuery(
    'featured-listings',
    () => listingsAPI.getListings({ limit: 8, sortBy: 'created_at', sortOrder: 'DESC' }),
    {
      select: (response) => response.data
    }
  );

  // Fetch popular cards
  const { data: popularCards, isLoading: cardsLoading } = useQuery(
    'popular-cards',
    () => cardsAPI.getCards({ limit: 6, sortBy: 'created_at', sortOrder: 'DESC' }),
    {
      select: (response) => response.data
    }
  );

  const features = [
    {
      icon: Shield,
      title: 'Secure Trading',
      description: 'All transactions are protected with industry-standard security measures.'
    },
    {
      icon: Truck,
      title: 'Fast Shipping',
      description: 'Get your physical cards delivered quickly with tracking.'
    },
    {
      icon: CreditCard,
      title: 'Digital & Physical',
      description: 'Choose between digital ownership or physical delivery.'
    },
    {
      icon: Users,
      title: 'Global Community',
      description: 'Connect with collectors from around the world.'
    }
  ];

  const stats = [
    { label: 'Active Users', value: '10,000+', icon: Users },
    { label: 'Cards Listed', value: '50,000+', icon: Package },
    { label: 'Successful Trades', value: '25,000+', icon: TrendingUp },
    { label: 'Average Rating', value: '4.9/5', icon: Star }
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-r from-primary-600 to-primary-800 text-white">
        <div className="absolute inset-0 bg-black opacity-20"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold mb-6">
              Trade Sports Cards
              <span className="block text-primary-200">Like Never Before</span>
            </h1>
            <p className="text-xl md:text-2xl text-primary-100 mb-8 max-w-3xl mx-auto">
              Buy, sell, and trade sports cards with collectors worldwide. 
              Choose digital ownership or physical delivery.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to="/marketplace"
                className="btn btn-lg bg-white text-primary-600 hover:bg-gray-100 px-8 py-4 rounded-lg font-semibold"
              >
                <Search className="w-5 h-5 mr-2" />
                Browse Marketplace
              </Link>
              <Link
                to="/register"
                className="btn btn-lg border-2 border-white text-white hover:bg-white hover:text-primary-600 px-8 py-4 rounded-lg font-semibold"
              >
                <Play className="w-5 h-5 mr-2" />
                Start Trading
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => {
              const Icon = stat.icon;
              return (
                <div key={index} className="text-center">
                  <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-100 rounded-full mb-4">
                    <Icon className="w-8 h-8 text-primary-600" />
                  </div>
                  <div className="text-3xl font-bold text-gray-900 mb-2">{stat.value}</div>
                  <div className="text-gray-600">{stat.label}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Why Choose Our Platform?
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              We provide everything you need to build and manage your sports card collection
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div key={index} className="text-center p-6 bg-white rounded-lg shadow-sm">
                  <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-100 rounded-full mb-4">
                    <Icon className="w-8 h-8 text-primary-600" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">{feature.title}</h3>
                  <p className="text-gray-600">{feature.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Listings */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center mb-12">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                Featured Listings
              </h2>
              <p className="text-xl text-gray-600">
                Discover the latest cards from our community
              </p>
            </div>
            <Link
              to="/marketplace"
              className="btn btn-outline btn-lg hidden md:flex items-center"
            >
              View All
              <ArrowRight className="w-5 h-5 ml-2" />
            </Link>
          </div>

          {listingsLoading ? (
            <div className="flex justify-center py-12">
              <LoadingSpinner size="lg" />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredListings?.slice(0, 8).map((listing) => (
                <Card key={listing.id} item={listing} type="listing" />
              ))}
            </div>
          )}

          <div className="text-center mt-8 md:hidden">
            <Link
              to="/marketplace"
              className="btn btn-primary btn-lg"
            >
              View All Listings
            </Link>
          </div>
        </div>
      </section>

      {/* Popular Cards */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center mb-12">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                Popular Cards
              </h2>
              <p className="text-xl text-gray-600">
                Trending cards in the community
              </p>
            </div>
            <Link
              to="/marketplace"
              className="btn btn-outline btn-lg hidden md:flex items-center"
            >
              View All
              <ArrowRight className="w-5 h-5 ml-2" />
            </Link>
          </div>

          {cardsLoading ? (
            <div className="flex justify-center py-12">
              <LoadingSpinner size="lg" />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {popularCards?.slice(0, 6).map((card) => (
                <Card key={card.id} item={card} type="card" />
              ))}
            </div>
          )}

          <div className="text-center mt-8 md:hidden">
            <Link
              to="/marketplace"
              className="btn btn-primary btn-lg"
            >
              View All Cards
            </Link>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-primary-600 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">
            Ready to Start Trading?
          </h2>
          <p className="text-xl text-primary-100 mb-8 max-w-2xl mx-auto">
            Join thousands of collectors and start building your dream collection today.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/register"
              className="btn btn-lg bg-white text-primary-600 hover:bg-gray-100 px-8 py-4 rounded-lg font-semibold"
            >
              Create Account
            </Link>
            <Link
              to="/marketplace"
              className="btn btn-lg border-2 border-white text-white hover:bg-white hover:text-primary-600 px-8 py-4 rounded-lg font-semibold"
            >
              Browse Cards
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
