const express = require('express');
const { body, query, validationResult } = require('express-validator');
const pool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get all sports
router.get('/sports', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM sports ORDER BY name');
    res.json(result.rows);
  } catch (error) {
    console.error('Get sports error:', error);
    res.status(500).json({ message: 'Failed to fetch sports' });
  }
});

// Get all brands
router.get('/brands', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM brands ORDER BY name');
    res.json(result.rows);
  } catch (error) {
    console.error('Get brands error:', error);
    res.status(500).json({ message: 'Failed to fetch brands' });
  }
});

// Get card sets
router.get('/sets', [
  query('sportId').optional().isInt().withMessage('Sport ID must be an integer'),
  query('brandId').optional().isInt().withMessage('Brand ID must be an integer'),
  query('year').optional().isInt().withMessage('Year must be an integer')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { sportId, brandId, year, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT cs.*, s.name as sport_name, b.name as brand_name
      FROM card_sets cs
      LEFT JOIN sports s ON cs.sport_id = s.id
      LEFT JOIN brands b ON cs.brand_id = b.id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 0;

    if (sportId) {
      paramCount++;
      query += ` AND cs.sport_id = $${paramCount}`;
      params.push(sportId);
    }

    if (brandId) {
      paramCount++;
      query += ` AND cs.brand_id = $${paramCount}`;
      params.push(brandId);
    }

    if (year) {
      paramCount++;
      query += ` AND cs.year = $${paramCount}`;
      params.push(year);
    }

    query += ` ORDER BY cs.year DESC, cs.name LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    params.push(parseInt(limit), offset);

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Get card sets error:', error);
    res.status(500).json({ message: 'Failed to fetch card sets' });
  }
});

// Get cards with filters
router.get('/', [
  query('sportId').optional().isInt().withMessage('Sport ID must be an integer'),
  query('setId').optional().isInt().withMessage('Set ID must be an integer'),
  query('brandId').optional().isInt().withMessage('Brand ID must be an integer'),
  query('year').optional().isInt().withMessage('Year must be an integer'),
  query('playerName').optional().isLength({ min: 1 }).withMessage('Player name cannot be empty'),
  query('rarity').optional().isLength({ min: 1 }).withMessage('Rarity cannot be empty')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { 
      sportId, 
      setId, 
      brandId, 
      year, 
      playerName, 
      rarity, 
      page = 1, 
      limit = 20,
      sortBy = 'name',
      sortOrder = 'ASC'
    } = req.query;
    
    const offset = (page - 1) * limit;

    let query = `
      SELECT c.*, s.name as sport_name, b.name as brand_name, cs.name as set_name
      FROM cards c
      LEFT JOIN sports s ON c.sport_id = s.id
      LEFT JOIN brands b ON c.brand_id = b.id
      LEFT JOIN card_sets cs ON c.set_id = cs.id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 0;

    if (sportId) {
      paramCount++;
      query += ` AND c.sport_id = $${paramCount}`;
      params.push(sportId);
    }

    if (setId) {
      paramCount++;
      query += ` AND c.set_id = $${paramCount}`;
      params.push(setId);
    }

    if (brandId) {
      paramCount++;
      query += ` AND c.brand_id = $${paramCount}`;
      params.push(brandId);
    }

    if (year) {
      paramCount++;
      query += ` AND c.year = $${paramCount}`;
      params.push(year);
    }

    if (playerName) {
      paramCount++;
      query += ` AND LOWER(c.player_name) LIKE LOWER($${paramCount})`;
      params.push(`%${playerName}%`);
    }

    if (rarity) {
      paramCount++;
      query += ` AND LOWER(c.rarity) LIKE LOWER($${paramCount})`;
      params.push(`%${rarity}%`);
    }

    // Add sorting
    const validSortFields = ['name', 'player_name', 'year', 'created_at'];
    const sortField = validSortFields.includes(sortBy) ? sortBy : 'name';
    const order = sortOrder.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
    query += ` ORDER BY c.${sortField} ${order}`;

    query += ` LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    params.push(parseInt(limit), offset);

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Get cards error:', error);
    res.status(500).json({ message: 'Failed to fetch cards' });
  }
});

// Get single card
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      SELECT c.*, s.name as sport_name, b.name as brand_name, cs.name as set_name
      FROM cards c
      LEFT JOIN sports s ON c.sport_id = s.id
      LEFT JOIN brands b ON c.brand_id = b.id
      LEFT JOIN card_sets cs ON c.set_id = cs.id
      WHERE c.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Card not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get card error:', error);
    res.status(500).json({ message: 'Failed to fetch card' });
  }
});

// Add card to user's collection
router.post('/add-to-collection', authenticateToken, [
  body('cardId').isInt().withMessage('Card ID must be an integer'),
  body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  body('condition').optional().isIn(['Mint', 'Near Mint', 'Excellent', 'Very Good', 'Good', 'Fair', 'Poor']).withMessage('Invalid condition'),
  body('isDigital').optional().isBoolean().withMessage('isDigital must be boolean'),
  body('isPhysical').optional().isBoolean().withMessage('isPhysical must be boolean'),
  body('purchasePrice').optional().isDecimal().withMessage('Purchase price must be a valid decimal')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { cardId, quantity, condition = 'Mint', isDigital = false, isPhysical = true, purchasePrice, notes } = req.body;
    const userId = req.user.id;

    // Check if card exists
    const cardResult = await pool.query('SELECT id FROM cards WHERE id = $1', [cardId]);
    if (cardResult.rows.length === 0) {
      return res.status(404).json({ message: 'Card not found' });
    }

    // Check if user already has this card
    const existingCard = await pool.query(
      'SELECT id, quantity FROM user_cards WHERE user_id = $1 AND card_id = $2 AND condition = $3',
      [userId, cardId, condition]
    );

    if (existingCard.rows.length > 0) {
      // Update quantity
      const newQuantity = existingCard.rows[0].quantity + quantity;
      await pool.query(
        'UPDATE user_cards SET quantity = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [newQuantity, existingCard.rows[0].id]
      );
    } else {
      // Add new card to collection
      await pool.query(
        `INSERT INTO user_cards (user_id, card_id, quantity, condition, is_digital, is_physical, purchase_price, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [userId, cardId, quantity, condition, isDigital, isPhysical, purchasePrice, notes]
      );
    }

    res.json({ message: 'Card added to collection successfully' });
  } catch (error) {
    console.error('Add card to collection error:', error);
    res.status(500).json({ message: 'Failed to add card to collection' });
  }
});

// Get user's collection
router.get('/collection/my', authenticateToken, [
  query('sportId').optional().isInt().withMessage('Sport ID must be an integer'),
  query('isDigital').optional().isBoolean().withMessage('isDigital must be boolean'),
  query('isPhysical').optional().isBoolean().withMessage('isPhysical must be boolean')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { sportId, isDigital, isPhysical, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    const userId = req.user.id;

    let query = `
      SELECT uc.*, c.name, c.player_name, c.image_url, c.year, c.rarity,
             s.name as sport_name, b.name as brand_name, cs.name as set_name
      FROM user_cards uc
      JOIN cards c ON uc.card_id = c.id
      LEFT JOIN sports s ON c.sport_id = s.id
      LEFT JOIN brands b ON c.brand_id = b.id
      LEFT JOIN card_sets cs ON c.set_id = cs.id
      WHERE uc.user_id = $1
    `;
    const params = [userId];
    let paramCount = 1;

    if (sportId) {
      paramCount++;
      query += ` AND c.sport_id = $${paramCount}`;
      params.push(sportId);
    }

    if (isDigital !== undefined) {
      paramCount++;
      query += ` AND uc.is_digital = $${paramCount}`;
      params.push(isDigital === 'true');
    }

    if (isPhysical !== undefined) {
      paramCount++;
      query += ` AND uc.is_physical = $${paramCount}`;
      params.push(isPhysical === 'true');
    }

    query += ` ORDER BY uc.created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    params.push(parseInt(limit), offset);

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Get collection error:', error);
    res.status(500).json({ message: 'Failed to fetch collection' });
  }
});

// Add to wishlist
router.post('/wishlist', authenticateToken, [
  body('cardId').isInt().withMessage('Card ID must be an integer'),
  body('maxPrice').optional().isDecimal().withMessage('Max price must be a valid decimal'),
  body('conditionPreference').optional().isIn(['Mint', 'Near Mint', 'Excellent', 'Very Good', 'Good', 'Fair', 'Poor']).withMessage('Invalid condition')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { cardId, maxPrice, conditionPreference } = req.body;
    const userId = req.user.id;

    // Check if card exists
    const cardResult = await pool.query('SELECT id FROM cards WHERE id = $1', [cardId]);
    if (cardResult.rows.length === 0) {
      return res.status(404).json({ message: 'Card not found' });
    }

    // Add to wishlist (ON CONFLICT will update if already exists)
    await pool.query(
      `INSERT INTO wishlist (user_id, card_id, max_price, condition_preference)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, card_id)
       DO UPDATE SET max_price = EXCLUDED.max_price, condition_preference = EXCLUDED.condition_preference`,
      [userId, cardId, maxPrice, conditionPreference]
    );

    res.json({ message: 'Added to wishlist successfully' });
  } catch (error) {
    console.error('Add to wishlist error:', error);
    res.status(500).json({ message: 'Failed to add to wishlist' });
  }
});

// Get wishlist
router.get('/wishlist/my', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(`
      SELECT w.*, c.name, c.player_name, c.image_url, c.year, c.rarity,
             s.name as sport_name, b.name as brand_name, cs.name as set_name
      FROM wishlist w
      JOIN cards c ON w.card_id = c.id
      LEFT JOIN sports s ON c.sport_id = s.id
      LEFT JOIN brands b ON c.brand_id = b.id
      LEFT JOIN card_sets cs ON c.set_id = cs.id
      WHERE w.user_id = $1
      ORDER BY w.created_at DESC
    `, [userId]);

    res.json(result.rows);
  } catch (error) {
    console.error('Get wishlist error:', error);
    res.status(500).json({ message: 'Failed to fetch wishlist' });
  }
});

// Remove from wishlist
router.delete('/wishlist/:cardId', authenticateToken, async (req, res) => {
  try {
    const { cardId } = req.params;
    const userId = req.user.id;

    const result = await pool.query(
      'DELETE FROM wishlist WHERE user_id = $1 AND card_id = $2',
      [userId, cardId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Item not found in wishlist' });
    }

    res.json({ message: 'Removed from wishlist successfully' });
  } catch (error) {
    console.error('Remove from wishlist error:', error);
    res.status(500).json({ message: 'Failed to remove from wishlist' });
  }
});

module.exports = router;
