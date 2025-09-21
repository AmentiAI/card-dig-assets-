const express = require('express');
const { body, query, validationResult } = require('express-validator');
const pool = require('../config/database');
const { authenticateToken, requireVerification } = require('../middleware/auth');

const router = express.Router();

// Get all listings with filters
router.get('/', [
  query('sportId').optional().isInt().withMessage('Sport ID must be an integer'),
  query('listingType').optional().isIn(['sale', 'trade', 'both']).withMessage('Invalid listing type'),
  query('isDigital').optional().isBoolean().withMessage('isDigital must be boolean'),
  query('isPhysical').optional().isBoolean().withMessage('isPhysical must be boolean'),
  query('minPrice').optional().isDecimal().withMessage('Min price must be a valid decimal'),
  query('maxPrice').optional().isDecimal().withMessage('Max price must be a valid decimal'),
  query('condition').optional().isIn(['Mint', 'Near Mint', 'Excellent', 'Very Good', 'Good', 'Fair', 'Poor']).withMessage('Invalid condition')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { 
      sportId, 
      listingType, 
      isDigital, 
      isPhysical, 
      minPrice, 
      maxPrice, 
      condition,
      playerName,
      page = 1, 
      limit = 20,
      sortBy = 'created_at',
      sortOrder = 'DESC'
    } = req.query;
    
    const offset = (page - 1) * limit;

    let query = `
      SELECT l.*, c.name, c.player_name, c.image_url, c.year, c.rarity,
             s.name as sport_name, b.name as brand_name, cs.name as set_name,
             u.username as seller_username, u.first_name as seller_first_name, u.last_name as seller_last_name
      FROM listings l
      JOIN user_cards uc ON l.user_card_id = uc.id
      JOIN cards c ON uc.card_id = c.id
      LEFT JOIN sports s ON c.sport_id = s.id
      LEFT JOIN brands b ON c.brand_id = b.id
      LEFT JOIN card_sets cs ON c.set_id = cs.id
      JOIN users u ON l.user_id = u.id
      WHERE l.is_active = true
    `;
    const params = [];
    let paramCount = 0;

    if (sportId) {
      paramCount++;
      query += ` AND c.sport_id = $${paramCount}`;
      params.push(sportId);
    }

    if (listingType) {
      paramCount++;
      query += ` AND l.listing_type = $${paramCount}`;
      params.push(listingType);
    }

    if (isDigital !== undefined) {
      paramCount++;
      query += ` AND l.is_digital = $${paramCount}`;
      params.push(isDigital === 'true');
    }

    if (isPhysical !== undefined) {
      paramCount++;
      query += ` AND l.is_physical = $${paramCount}`;
      params.push(isPhysical === 'true');
    }

    if (minPrice) {
      paramCount++;
      query += ` AND l.price >= $${paramCount}`;
      params.push(parseFloat(minPrice));
    }

    if (maxPrice) {
      paramCount++;
      query += ` AND l.price <= $${paramCount}`;
      params.push(parseFloat(maxPrice));
    }

    if (condition) {
      paramCount++;
      query += ` AND l.condition = $${paramCount}`;
      params.push(condition);
    }

    if (playerName) {
      paramCount++;
      query += ` AND LOWER(c.player_name) LIKE LOWER($${paramCount})`;
      params.push(`%${playerName}%`);
    }

    // Add sorting
    const validSortFields = ['created_at', 'price', 'name', 'player_name'];
    const sortField = validSortFields.includes(sortBy) ? sortBy : 'created_at';
    const order = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    query += ` ORDER BY l.${sortField} ${order}`;

    query += ` LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    params.push(parseInt(limit), offset);

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Get listings error:', error);
    res.status(500).json({ message: 'Failed to fetch listings' });
  }
});

// Get single listing
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      SELECT l.*, c.name, c.player_name, c.image_url, c.year, c.rarity, c.description as card_description,
             s.name as sport_name, b.name as brand_name, cs.name as set_name,
             u.username as seller_username, u.first_name as seller_first_name, u.last_name as seller_last_name,
             u.email as seller_email, u.phone as seller_phone
      FROM listings l
      JOIN user_cards uc ON l.user_card_id = uc.id
      JOIN cards c ON uc.card_id = c.id
      LEFT JOIN sports s ON c.sport_id = s.id
      LEFT JOIN brands b ON c.brand_id = b.id
      LEFT JOIN card_sets cs ON c.set_id = cs.id
      JOIN users u ON l.user_id = u.id
      WHERE l.id = $1 AND l.is_active = true
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get listing error:', error);
    res.status(500).json({ message: 'Failed to fetch listing' });
  }
});

// Create listing
router.post('/', authenticateToken, requireVerification, [
  body('userCardId').isInt().withMessage('User card ID must be an integer'),
  body('listingType').isIn(['sale', 'trade', 'both']).withMessage('Invalid listing type'),
  body('price').optional().isDecimal().withMessage('Price must be a valid decimal'),
  body('isDigital').isBoolean().withMessage('isDigital must be boolean'),
  body('isPhysical').isBoolean().withMessage('isPhysical must be boolean'),
  body('condition').isIn(['Mint', 'Near Mint', 'Excellent', 'Very Good', 'Good', 'Fair', 'Poor']).withMessage('Invalid condition'),
  body('description').optional().isLength({ max: 1000 }).withMessage('Description too long')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { userCardId, listingType, price, isDigital, isPhysical, condition, description, images } = req.body;
    const userId = req.user.id;

    // Validate that user owns the card
    const userCardResult = await pool.query(
      'SELECT id, quantity FROM user_cards WHERE id = $1 AND user_id = $2',
      [userCardId, userId]
    );

    if (userCardResult.rows.length === 0) {
      return res.status(404).json({ message: 'Card not found in your collection' });
    }

    // Check if card is already listed
    const existingListing = await pool.query(
      'SELECT id FROM listings WHERE user_card_id = $1 AND is_active = true',
      [userCardId]
    );

    if (existingListing.rows.length > 0) {
      return res.status(400).json({ message: 'This card is already listed' });
    }

    // Validate price for sale listings
    if ((listingType === 'sale' || listingType === 'both') && (!price || price <= 0)) {
      return res.status(400).json({ message: 'Price is required for sale listings' });
    }

    // Create listing
    const result = await pool.query(
      `INSERT INTO listings (user_id, user_card_id, listing_type, price, is_digital, is_physical, condition, description, images)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [userId, userCardId, listingType, price, isDigital, isPhysical, condition, description, images]
    );

    res.status(201).json({
      message: 'Listing created successfully',
      listing: result.rows[0]
    });
  } catch (error) {
    console.error('Create listing error:', error);
    res.status(500).json({ message: 'Failed to create listing' });
  }
});

// Update listing
router.put('/:id', authenticateToken, [
  body('price').optional().isDecimal().withMessage('Price must be a valid decimal'),
  body('description').optional().isLength({ max: 1000 }).withMessage('Description too long'),
  body('isActive').optional().isBoolean().withMessage('isActive must be boolean')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { price, description, images, isActive } = req.body;
    const userId = req.user.id;

    // Check if user owns the listing
    const listingResult = await pool.query(
      'SELECT id FROM listings WHERE id = $1 AND user_id = $2',
      [id, userId]
    );

    if (listingResult.rows.length === 0) {
      return res.status(404).json({ message: 'Listing not found or access denied' });
    }

    // Update listing
    const result = await pool.query(
      `UPDATE listings 
       SET price = COALESCE($1, price),
           description = COALESCE($2, description),
           images = COALESCE($3, images),
           is_active = COALESCE($4, is_active),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $5
       RETURNING *`,
      [price, description, images, isActive, id]
    );

    res.json({
      message: 'Listing updated successfully',
      listing: result.rows[0]
    });
  } catch (error) {
    console.error('Update listing error:', error);
    res.status(500).json({ message: 'Failed to update listing' });
  }
});

// Delete listing
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Check if user owns the listing
    const listingResult = await pool.query(
      'SELECT id FROM listings WHERE id = $1 AND user_id = $2',
      [id, userId]
    );

    if (listingResult.rows.length === 0) {
      return res.status(404).json({ message: 'Listing not found or access denied' });
    }

    // Soft delete (set is_active to false)
    await pool.query(
      'UPDATE listings SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
      [id]
    );

    res.json({ message: 'Listing deleted successfully' });
  } catch (error) {
    console.error('Delete listing error:', error);
    res.status(500).json({ message: 'Failed to delete listing' });
  }
});

// Get user's listings
router.get('/my/listings', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 20, isActive } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT l.*, c.name, c.player_name, c.image_url, c.year, c.rarity,
             s.name as sport_name, b.name as brand_name, cs.name as set_name
      FROM listings l
      JOIN user_cards uc ON l.user_card_id = uc.id
      JOIN cards c ON uc.card_id = c.id
      LEFT JOIN sports s ON c.sport_id = s.id
      LEFT JOIN brands b ON c.brand_id = b.id
      LEFT JOIN card_sets cs ON c.set_id = cs.id
      WHERE l.user_id = $1
    `;
    const params = [userId];
    let paramCount = 1;

    if (isActive !== undefined) {
      paramCount++;
      query += ` AND l.is_active = $${paramCount}`;
      params.push(isActive === 'true');
    }

    query += ` ORDER BY l.created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    params.push(parseInt(limit), offset);

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Get user listings error:', error);
    res.status(500).json({ message: 'Failed to fetch user listings' });
  }
});

module.exports = router;
