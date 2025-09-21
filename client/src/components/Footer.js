import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Facebook, 
  Twitter, 
  Instagram, 
  Mail, 
  Phone, 
  MapPin,
  CreditCard,
  Shield,
  Truck,
  Headphones
} from 'lucide-react';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-gray-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Company Info */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-r from-primary-600 to-primary-800 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">SC</span>
              </div>
              <span className="text-xl font-bold">Sports Cards</span>
            </div>
            <p className="text-gray-400 text-sm">
              The ultimate platform for buying, selling, and trading sports cards. 
              Connect with collectors worldwide and build your dream collection.
            </p>
            <div className="flex space-x-4">
              <a href="#" className="text-gray-400 hover:text-white transition-colors">
                <Facebook className="w-5 h-5" />
              </a>
              <a href="#" className="text-gray-400 hover:text-white transition-colors">
                <Twitter className="w-5 h-5" />
              </a>
              <a href="#" className="text-gray-400 hover:text-white transition-colors">
                <Instagram className="w-5 h-5" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Quick Links</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/marketplace" className="text-gray-400 hover:text-white transition-colors">
                  Marketplace
                </Link>
              </li>
              <li>
                <Link to="/collection" className="text-gray-400 hover:text-white transition-colors">
                  My Collection
                </Link>
              </li>
              <li>
                <Link to="/trades" className="text-gray-400 hover:text-white transition-colors">
                  Trading
                </Link>
              </li>
              <li>
                <Link to="/messages" className="text-gray-400 hover:text-white transition-colors">
                  Messages
                </Link>
              </li>
              <li>
                <Link to="/create-listing" className="text-gray-400 hover:text-white transition-colors">
                  Sell Cards
                </Link>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Support</h3>
            <ul className="space-y-2">
              <li>
                <a href="#" className="text-gray-400 hover:text-white transition-colors">
                  Help Center
                </a>
              </li>
              <li>
                <a href="#" className="text-gray-400 hover:text-white transition-colors">
                  Contact Us
                </a>
              </li>
              <li>
                <a href="#" className="text-gray-400 hover:text-white transition-colors">
                  Shipping Info
                </a>
              </li>
              <li>
                <a href="#" className="text-gray-400 hover:text-white transition-colors">
                  Return Policy
                </a>
              </li>
              <li>
                <a href="#" className="text-gray-400 hover:text-white transition-colors">
                  Terms of Service
                </a>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Contact Info</h3>
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <Mail className="w-5 h-5 text-primary-400" />
                <span className="text-gray-400 text-sm">support@sportscards.com</span>
              </div>
              <div className="flex items-center space-x-3">
                <Phone className="w-5 h-5 text-primary-400" />
                <span className="text-gray-400 text-sm">+1 (555) 123-4567</span>
              </div>
              <div className="flex items-center space-x-3">
                <MapPin className="w-5 h-5 text-primary-400" />
                <span className="text-gray-400 text-sm">123 Card Street, Collectors City, CC 12345</span>
              </div>
            </div>
          </div>
        </div>

        {/* Features */}
        <div className="mt-12 pt-8 border-t border-gray-800">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="flex items-center space-x-3">
              <Shield className="w-6 h-6 text-primary-400" />
              <div>
                <h4 className="font-semibold">Secure Payments</h4>
                <p className="text-gray-400 text-sm">Your transactions are protected</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Truck className="w-6 h-6 text-primary-400" />
              <div>
                <h4 className="font-semibold">Fast Shipping</h4>
                <p className="text-gray-400 text-sm">Quick delivery worldwide</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <CreditCard className="w-6 h-6 text-primary-400" />
              <div>
                <h4 className="font-semibold">Digital & Physical</h4>
                <p className="text-gray-400 text-sm">Choose your preferred format</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Headphones className="w-6 h-6 text-primary-400" />
              <div>
                <h4 className="font-semibold">24/7 Support</h4>
                <p className="text-gray-400 text-sm">We're here to help</p>
              </div>
            </div>
          </div>
        </div>

        {/* Copyright */}
        <div className="mt-12 pt-8 border-t border-gray-800 text-center">
          <p className="text-gray-400 text-sm">
            © {currentYear} Sports Cards Marketplace. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
