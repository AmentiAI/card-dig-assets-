const { Pool } = require('pg');
require('dotenv').config();

// Mock database for development when PostgreSQL is not available
class MockDatabase {
  constructor() {
    this.data = {
      users: [],
      sports: [
        { id: 1, name: 'Baseball', description: "America's pastime" },
        { id: 2, name: 'Basketball', description: 'Fast-paced court action' },
        { id: 3, name: 'Football', description: 'Gridiron glory' },
        { id: 4, name: 'Hockey', description: 'Ice and speed' },
        { id: 5, name: 'Soccer', description: 'The beautiful game' }
      ],
      brands: [
        { id: 1, name: 'Topps', description: 'The classic trading card company' },
        { id: 2, name: 'Panini', description: 'Modern sports cards and collectibles' },
        { id: 3, name: 'Upper Deck', description: 'Premium sports cards' },
        { id: 4, name: 'Fleer', description: 'Vintage and modern cards' }
      ],
      cards: [
        {
          id: 1,
          name: 'Mike Trout Rookie Card',
          player_name: 'Mike Trout',
          year: 2011,
          sport_id: 1,
          brand_id: 1,
          rarity: 'Rare',
          image_url: 'https://via.placeholder.com/300x400/3b82f6/ffffff?text=Mike+Trout+Rookie',
          created_at: new Date()
        },
        {
          id: 2,
          name: 'LeBron James Rookie Card',
          player_name: 'LeBron James',
          year: 2003,
          sport_id: 2,
          brand_id: 2,
          rarity: 'Ultra Rare',
          image_url: 'https://via.placeholder.com/300x400/ef4444/ffffff?text=LeBron+James+Rookie',
          created_at: new Date()
        },
        {
          id: 3,
          name: 'Tom Brady Rookie Card',
          player_name: 'Tom Brady',
          year: 2000,
          sport_id: 3,
          brand_id: 1,
          rarity: 'Legendary',
          image_url: 'https://via.placeholder.com/300x400/22c55e/ffffff?text=Tom+Brady+Rookie',
          created_at: new Date()
        },
        {
          id: 4,
          name: 'Lionel Messi Base Card',
          player_name: 'Lionel Messi',
          year: 2023,
          sport_id: 5,
          brand_id: 2,
          rarity: 'Common',
          image_url: 'https://via.placeholder.com/300x400/f59e0b/ffffff?text=Lionel+Messi',
          created_at: new Date()
        },
        {
          id: 5,
          name: 'Connor McDavid Rookie Card',
          player_name: 'Connor McDavid',
          year: 2015,
          sport_id: 4,
          brand_id: 3,
          rarity: 'Rare',
          image_url: 'https://via.placeholder.com/300x400/8b5cf6/ffffff?text=Connor+McDavid',
          created_at: new Date()
        },
        {
          id: 6,
          name: 'Aaron Judge Home Run Card',
          player_name: 'Aaron Judge',
          year: 2022,
          sport_id: 1,
          brand_id: 1,
          rarity: 'Epic',
          image_url: 'https://via.placeholder.com/300x400/ec4899/ffffff?text=Aaron+Judge',
          created_at: new Date()
        }
      ],
      listings: [
        {
          id: 1,
          user_id: 1,
          card_id: 1,
          listing_type: 'sale',
          price: 150.00,
          is_digital: true,
          is_physical: false,
          condition: 'Mint',
          is_active: true,
          created_at: new Date(),
          seller_username: 'CardCollector123'
        },
        {
          id: 2,
          user_id: 1,
          card_id: 2,
          listing_type: 'both',
          price: 500.00,
          is_digital: true,
          is_physical: true,
          condition: 'Near Mint',
          is_active: true,
          created_at: new Date(),
          seller_username: 'CardCollector123'
        },
        {
          id: 3,
          user_id: 1,
          card_id: 3,
          listing_type: 'sale',
          price: 1200.00,
          is_digital: false,
          is_physical: true,
          condition: 'Mint',
          is_active: true,
          created_at: new Date(),
          seller_username: 'VintageCards'
        },
        {
          id: 4,
          user_id: 1,
          card_id: 4,
          listing_type: 'trade',
          price: null,
          is_digital: true,
          is_physical: true,
          condition: 'Excellent',
          is_active: true,
          created_at: new Date(),
          seller_username: 'SoccerFan99'
        },
        {
          id: 5,
          user_id: 1,
          card_id: 5,
          listing_type: 'sale',
          price: 75.00,
          is_digital: true,
          is_physical: false,
          condition: 'Near Mint',
          is_active: true,
          created_at: new Date(),
          seller_username: 'HockeyCards'
        },
        {
          id: 6,
          user_id: 1,
          card_id: 6,
          listing_type: 'both',
          price: 300.00,
          is_digital: true,
          is_physical: true,
          condition: 'Mint',
          is_active: true,
          created_at: new Date(),
          seller_username: 'YankeesFan'
        }
      ]
    };
  }

  async query(text, params = []) {
    console.log('Mock DB Query:', text, params);
    
    // Parse the SQL query to determine what to return
    const query = text.toLowerCase().trim();
    
    // Sports queries
    if (query.includes('select') && query.includes('sports')) {
      return { rows: this.data.sports };
    }
    
    // Brands queries
    if (query.includes('select') && query.includes('brands')) {
      return { rows: this.data.brands };
    }
    
    // Cards queries
    if (query.includes('select') && query.includes('cards')) {
      let cards = [...this.data.cards];
      
      // Add sport and brand names
      cards = cards.map(card => ({
        ...card,
        sport_name: this.data.sports.find(s => s.id === card.sport_id)?.name || 'Unknown',
        brand_name: this.data.brands.find(b => b.id === card.brand_id)?.name || 'Unknown',
        set_name: `2024 ${this.data.brands.find(b => b.id === card.brand_id)?.name || 'Unknown'} Set`
      }));
      
      return { rows: cards };
    }
    
    // Listings queries with joins
    if (query.includes('select') && query.includes('listings')) {
      let listings = [...this.data.listings];
      
      // Add card details and seller info
      listings = listings.map(listing => {
        const card = this.data.cards.find(c => c.id === listing.card_id);
        return {
          ...listing,
          name: card?.name || 'Unknown Card',
          player_name: card?.player_name || 'Unknown Player',
          image_url: card?.image_url || 'https://via.placeholder.com/300x400/6b7280/ffffff?text=Card',
          year: card?.year || 2024,
          rarity: card?.rarity || 'Common',
          sport_name: this.data.sports.find(s => s.id === card?.sport_id)?.name || 'Unknown',
          brand_name: this.data.brands.find(b => b.id === card?.brand_id)?.name || 'Unknown',
          set_name: `2024 ${this.data.brands.find(b => b.id === card?.brand_id)?.name || 'Unknown'} Set`,
          seller_username: 'CardCollector123',
          seller_first_name: 'John',
          seller_last_name: 'Doe'
        };
      });
      
      return { rows: listings };
    }
    
    // User registration
    if (query.includes('insert') && query.includes('users')) {
      const newUser = {
        id: this.data.users.length + 1,
        username: params[0],
        email: params[1],
        password_hash: params[2],
        first_name: params[3],
        last_name: params[4],
        phone: params[5] || null,
        is_verified: false,
        is_admin: false,
        created_at: new Date()
      };
      this.data.users.push(newUser);
      return { rows: [newUser] };
    }
    
    // User login by email
    if (query.includes('select') && query.includes('users') && query.includes('email') && params[0]) {
      const user = this.data.users.find(u => u.email === params[0]);
      return { rows: user ? [user] : [] };
    }
    
    // User by ID
    if (query.includes('select') && query.includes('users') && query.includes('id') && params[0]) {
      const user = this.data.users.find(u => u.id === parseInt(params[0]));
      return { rows: user ? [user] : [] };
    }
    
    // User by username
    if (query.includes('select') && query.includes('users') && query.includes('username') && params[0]) {
      const user = this.data.users.find(u => u.username === params[0]);
      return { rows: user ? [user] : [] };
    }
    
    // Check existing user by email or username
    if (query.includes('select') && query.includes('users') && query.includes('email') && query.includes('username')) {
      const user = this.data.users.find(u => u.email === params[0] || u.username === params[1]);
      return { rows: user ? [user] : [] };
    }
    
    // Health check
    if (query.includes('select 1')) {
      return { rows: [{ '?column?': 1 }] };
    }
    
    // Default empty result
    return { rows: [] };
  }
}

let pool;

try {
  // Try to connect to real PostgreSQL
  pool = new Pool({
    connectionString: process.env.NEON_DATABASE_URL || process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
  });

  pool.on('connect', () => {
    console.log('✅ Connected to PostgreSQL database');
  });

  pool.on('error', (err) => {
    console.error('❌ Database connection error:', err.message);
    console.log('🔄 Falling back to mock database for development');
    pool = new MockDatabase();
  });

} catch (error) {
  console.log('🔄 Using mock database for development');
  pool = new MockDatabase();
}

module.exports = pool;
