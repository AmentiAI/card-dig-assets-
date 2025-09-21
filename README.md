# Sports Trading Cards Platform

A full-stack sports trading cards marketplace that allows users to buy, sell, and trade sports cards both digitally and physically. Built with Node.js, Express, React, and PostgreSQL.

## Features

### 🎯 Core Features
- **User Authentication & Registration** - Secure JWT-based authentication
- **Card Management** - Add, search, and manage sports cards
- **Digital & Physical Trading** - Choose between digital ownership or physical delivery
- **Marketplace** - Browse and search cards with advanced filters
- **Trading System** - Trade cards with other users
- **Messaging** - Communicate with other users
- **Transaction Management** - Track all purchases and sales
- **Wishlist** - Save cards you want to buy
- **Reviews & Ratings** - Rate and review other users

### 🛡️ Security Features
- Password hashing with bcrypt
- JWT token authentication
- Rate limiting
- Input validation
- CORS protection
- Helmet security headers

### 🎨 UI/UX Features
- Modern, responsive design with Tailwind CSS
- Dark/light mode support
- Mobile-first approach
- Smooth animations with Framer Motion
- Real-time notifications
- Intuitive navigation

## Tech Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **PostgreSQL** - Database (with Neon for cloud hosting)
- **JWT** - Authentication
- **bcryptjs** - Password hashing
- **Stripe** - Payment processing
- **Cloudinary** - Image storage
- **Nodemailer** - Email notifications

### Frontend
- **React 18** - UI library
- **React Router** - Client-side routing
- **React Query** - Data fetching and caching
- **React Hook Form** - Form management
- **Tailwind CSS** - Styling
- **Lucide React** - Icons
- **Framer Motion** - Animations
- **React Hot Toast** - Notifications

## Database Schema

The platform uses a comprehensive PostgreSQL schema with the following main tables:

- **users** - User accounts and profiles
- **sports** - Sports categories (Baseball, Basketball, etc.)
- **brands** - Card manufacturers (Topps, Panini, etc.)
- **card_sets** - Card series and sets
- **cards** - Individual card information
- **user_cards** - User's card collection
- **listings** - Cards for sale/trade
- **transactions** - Purchase and sale records
- **trade_offers** - Trade proposals between users
- **messages** - User communications
- **reviews** - User ratings and feedback
- **wishlist** - Saved cards

## Getting Started

### Prerequisites
- Node.js (v16 or higher)
- PostgreSQL database
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd sports-trading-cards-platform
   ```

2. **Install dependencies**
   ```bash
   # Install server dependencies
   npm install
   
   # Install client dependencies
   cd client
   npm install
   cd ..
   ```

3. **Set up environment variables**
   ```bash
   # Copy the example environment file
   cp env.example .env
   ```
   
   Update the `.env` file with your configuration:
   ```env
   # Database Configuration
   DATABASE_URL=postgresql://username:password@localhost:5432/sports_cards_db
   NEON_DATABASE_URL=postgresql://username:password@ep-xxx.us-east-1.aws.neon.tech/neondb
   
   # JWT Configuration
   JWT_SECRET=your-super-secret-jwt-key-here
   JWT_EXPIRE=7d
   
   # Server Configuration
   PORT=5000
   NODE_ENV=development
   
   # Cloudinary Configuration (for image uploads)
   CLOUDINARY_CLOUD_NAME=your-cloud-name
   CLOUDINARY_API_KEY=your-api-key
   CLOUDINARY_API_SECRET=your-api-secret
   
   # Stripe Configuration (for payments)
   STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
   STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key
   STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
   
   # Email Configuration
   EMAIL_HOST=smtp.gmail.com
   EMAIL_PORT=587
   EMAIL_USER=your-email@gmail.com
   EMAIL_PASS=your-app-password
   
   # Frontend URL
   CLIENT_URL=http://localhost:3000
   ```

4. **Set up the database**
   ```bash
   # Connect to your PostgreSQL database and run the schema
   psql -d your_database_name -f server/config/database-schema.sql
   ```

5. **Start the development servers**
   ```bash
   # Start both server and client in development mode
   npm run dev
   
   # Or start them separately:
   # Terminal 1 - Start the server
   npm run server
   
   # Terminal 2 - Start the client
   npm run client
   ```

6. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000
   - API Health Check: http://localhost:5000/api/health

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update user profile
- `PUT /api/auth/password` - Change password

### Cards
- `GET /api/cards` - Get cards with filters
- `GET /api/cards/:id` - Get single card
- `GET /api/cards/sports` - Get all sports
- `GET /api/cards/brands` - Get all brands
- `GET /api/cards/sets` - Get card sets
- `POST /api/cards/add-to-collection` - Add card to collection
- `GET /api/cards/collection/my` - Get user's collection
- `POST /api/cards/wishlist` - Add to wishlist
- `GET /api/cards/wishlist/my` - Get user's wishlist

### Listings
- `GET /api/listings` - Get listings with filters
- `GET /api/listings/:id` - Get single listing
- `POST /api/listings` - Create listing
- `PUT /api/listings/:id` - Update listing
- `DELETE /api/listings/:id` - Delete listing
- `GET /api/listings/my/listings` - Get user's listings

### Transactions
- `GET /api/transactions/my` - Get user's transactions
- `GET /api/transactions/:id` - Get single transaction
- `POST /api/transactions/buy` - Create transaction
- `PUT /api/transactions/:id/status` - Update transaction status
- `GET /api/transactions/stats/overview` - Get transaction stats

### Trades
- `GET /api/trades/offers` - Get trade offers
- `GET /api/trades/offers/:id` - Get single trade offer
- `POST /api/trades/offers` - Create trade offer
- `PUT /api/trades/offers/:id/respond` - Respond to trade offer
- `PUT /api/trades/offers/:id/cancel` - Cancel trade offer

### Messages
- `GET /api/messages/conversations` - Get conversations
- `GET /api/messages/conversations/:userId` - Get messages with user
- `POST /api/messages` - Send message
- `PUT /api/messages/mark-read` - Mark messages as read
- `GET /api/messages/unread-count` - Get unread count

### Users
- `GET /api/users/:id` - Get user profile
- `GET /api/users/:id/reviews` - Get user reviews
- `GET /api/users/:id/listings` - Get user listings
- `GET /api/users/search` - Search users
- `POST /api/users/:id/reviews` - Create review

## Project Structure

```
sports-trading-cards-platform/
├── server/                 # Backend code
│   ├── config/            # Database configuration
│   ├── middleware/        # Express middleware
│   ├── routes/           # API routes
│   └── index.js          # Server entry point
├── client/               # Frontend code
│   ├── public/           # Static assets
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── contexts/     # React contexts
│   │   ├── pages/        # Page components
│   │   ├── services/     # API services
│   │   └── index.js      # App entry point
│   └── package.json
├── package.json          # Root package.json
├── env.example          # Environment variables example
└── README.md
```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the ISC License.

## Support

For support, email support@sportscards.com or create an issue in the repository.

## Roadmap

- [ ] Payment integration with Stripe
- [ ] Shipping management system
- [ ] Advanced admin panel
- [ ] Mobile app
- [ ] Real-time notifications
- [ ] Card grading integration
- [ ] Auction system
- [ ] Social features
