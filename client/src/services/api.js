import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && error.config?.url !== '/auth/me') {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  getMe: () => api.get('/auth/me'),
  updateProfile: (profileData) => api.put('/auth/profile', profileData),
  changePassword: (passwordData) => api.put('/auth/password', passwordData),
};

// Cards API
export const cardsAPI = {
  getSports: () => api.get('/cards/sports'),
  getBrands: () => api.get('/cards/brands'),
  getSets: (params) => api.get('/cards/sets', { params }),
  getCards: (params) => api.get('/cards', { params }),
  getCard: (id) => api.get(`/cards/${id}`),
  addToCollection: (cardData) => api.post('/cards/add-to-collection', cardData),
  getMyCollection: (params) => api.get('/cards/collection/my', { params }),
  addToWishlist: (cardData) => api.post('/cards/wishlist', cardData),
  getMyWishlist: () => api.get('/cards/wishlist/my'),
  removeFromWishlist: (cardId) => api.delete(`/cards/wishlist/${cardId}`),
};

// Listings API
export const listingsAPI = {
  getListings: (params) => api.get('/listings', { params }),
  getListing: (id) => api.get(`/listings/${id}`),
  createListing: (listingData) => api.post('/listings', listingData),
  updateListing: (id, listingData) => api.put(`/listings/${id}`, listingData),
  deleteListing: (id) => api.delete(`/listings/${id}`),
  getMyListings: (params) => api.get('/listings/my/listings', { params }),
};

// Transactions API
export const transactionsAPI = {
  getMyTransactions: (params) => api.get('/transactions/my', { params }),
  getTransaction: (id) => api.get(`/transactions/${id}`),
  createTransaction: (transactionData) => api.post('/transactions/buy', transactionData),
  updateTransactionStatus: (id, statusData) => api.put(`/transactions/${id}/status`, statusData),
  getTransactionStats: () => api.get('/transactions/stats/overview'),
};

// Trades API
export const tradesAPI = {
  getTradeOffers: (params) => api.get('/trades/offers', { params }),
  getTradeOffer: (id) => api.get(`/trades/offers/${id}`),
  createTradeOffer: (offerData) => api.post('/trades/offers', offerData),
  respondToTradeOffer: (id, responseData) => api.put(`/trades/offers/${id}/respond`, responseData),
  cancelTradeOffer: (id) => api.put(`/trades/offers/${id}/cancel`),
};

// Messages API
export const messagesAPI = {
  getConversations: (params) => api.get('/messages/conversations', { params }),
  getMessages: (userId, params) => api.get(`/messages/conversations/${userId}`, { params }),
  sendMessage: (messageData) => api.post('/messages', messageData),
  markAsRead: (senderId) => api.put('/messages/mark-read', { senderId }),
  getUnreadCount: () => api.get('/messages/unread-count'),
  deleteConversation: (userId) => api.delete(`/messages/conversations/${userId}`),
};

// Users API
export const usersAPI = {
  getUser: (id) => api.get(`/users/${id}`),
  getUserReviews: (id, params) => api.get(`/users/${id}/reviews`, { params }),
  getUserListings: (id, params) => api.get(`/users/${id}/listings`, { params }),
  searchUsers: (params) => api.get('/users/search', { params }),
  createReview: (userId, reviewData) => api.post(`/users/${userId}/reviews`, reviewData),
  getAllUsers: (params) => api.get('/users', { params }),
  updateUserVerification: (id, verificationData) => api.put(`/users/${id}/verify`, verificationData),
};

export default api;
