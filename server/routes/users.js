const express = require('express');
const { body, query, validationResult } = require('express-validator');
const pool = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Get user profile
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      SELECT id, username, first_name, last_name, profile_image_url, 
             created_at, is_verified,
             (SELECT COUNT(*) FROM reviews WHERE reviewee_id = $1) as review_count,
             (SELECT AVG(rating) FROM reviews WHERE reviewee_id = $1) as average_rating
      FROM users 
      WHERE id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({ message: 'Failed to fetch user profile' });
  }
});

// Get user's reviews
router.get('/:id/reviews', [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const result = await pool.query(`
      SELECT r.*, 
             reviewer.username as reviewer_username, 
             reviewer.first_name as reviewer_first_name, 
             reviewer.last_name as reviewer_last_name,
             t.transaction_type
      FROM reviews r
      JOIN users reviewer ON r.reviewer_id = reviewer.id
      LEFT JOIN transactions t ON r.transaction_id = t.id
      WHERE r.reviewee_id = $1
      ORDER BY r.created_at DESC
      LIMIT $2 OFFSET $3
    `, [id, parseInt(limit), offset]);

    res.json(result.rows);
  } catch (error) {
    console.error('Get user reviews error:', error);
    res.status(500).json({ message: 'Failed to fetch user reviews' });
  }
});

// Get user's listings
router.get('/:id/listings', [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50'),
  query('isActive').optional().isBoolean().withMessage('isActive must be boolean')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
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
    const params = [id];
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

// Search users
router.get('/search', [
  query('q').isLength({ min: 1 }).withMessage('Search query is required'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { q, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const result = await pool.query(`
      SELECT id, username, first_name, last_name, profile_image_url, created_at, is_verified
      FROM users 
      WHERE LOWER(username) LIKE LOWER($1) 
         OR LOWER(first_name) LIKE LOWER($1) 
         OR LOWER(last_name) LIKE LOWER($1)
         OR LOWER(CONCAT(first_name, ' ', last_name)) LIKE LOWER($1)
      ORDER BY 
        CASE 
          WHEN LOWER(username) = LOWER($1) THEN 1
          WHEN LOWER(username) LIKE LOWER($1 || '%') THEN 2
          ELSE 3
        END,
        username
      LIMIT $2 OFFSET $3
    `, [`%${q}%`, parseInt(limit), offset]);

    res.json(result.rows);
  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({ message: 'Failed to search users' });
  }
});

// Create review
router.post('/:id/reviews', authenticateToken, [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('comment').optional().isLength({ max: 500 }).withMessage('Comment too long'),
  body('transactionId').isInt().withMessage('Transaction ID is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id: revieweeId } = req.params;
    const { rating, comment, transactionId } = req.body;
    const reviewerId = req.user.id;

    // Check if transaction exists and user is part of it
    const transactionResult = await pool.query(
      'SELECT id, status FROM transactions WHERE id = $1 AND (buyer_id = $2 OR seller_id = $2)',
      [transactionId, reviewerId]
    );

    if (transactionResult.rows.length === 0) {
      return res.status(404).json({ message: 'Transaction not found or access denied' });
    }

    if (transactionResult.rows[0].status !== 'completed') {
      return res.status(400).json({ message: 'Can only review completed transactions' });
    }

    // Check if user is reviewing the other party
    const otherPartyResult = await pool.query(
      'SELECT CASE WHEN buyer_id = $1 THEN seller_id ELSE buyer_id END as other_party_id FROM transactions WHERE id = $2',
      [reviewerId, transactionId]
    );

    if (otherPartyResult.rows[0].other_party_id !== parseInt(revieweeId)) {
      return res.status(400).json({ message: 'Can only review the other party in the transaction' });
    }

    // Check if review already exists
    const existingReview = await pool.query(
      'SELECT id FROM reviews WHERE reviewer_id = $1 AND transaction_id = $2',
      [reviewerId, transactionId]
    );

    if (existingReview.rows.length > 0) {
      return res.status(400).json({ message: 'Review already exists for this transaction' });
    }

    // Create review
    const result = await pool.query(
      `INSERT INTO reviews (reviewer_id, reviewee_id, transaction_id, rating, comment)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [reviewerId, revieweeId, transactionId, rating, comment]
    );

    res.status(201).json({
      message: 'Review created successfully',
      review: result.rows[0]
    });
  } catch (error) {
    console.error('Create review error:', error);
    res.status(500).json({ message: 'Failed to create review' });
  }
});

// Get all users (admin only)
router.get('/', authenticateToken, requireAdmin, [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('isVerified').optional().isBoolean().withMessage('isVerified must be boolean'),
  query('isAdmin').optional().isBoolean().withMessage('isAdmin must be boolean')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { page = 1, limit = 20, isVerified, isAdmin } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT id, username, email, first_name, last_name, is_verified, is_admin, created_at
      FROM users
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 0;

    if (isVerified !== undefined) {
      paramCount++;
      query += ` AND is_verified = $${paramCount}`;
      params.push(isVerified);
    }

    if (isAdmin !== undefined) {
      paramCount++;
      query += ` AND is_admin = $${paramCount}`;
      params.push(isAdmin);
    }

    query += ` ORDER BY created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    params.push(parseInt(limit), offset);

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ message: 'Failed to fetch users' });
  }
});

// Update user verification status (admin only)
router.put('/:id/verify', authenticateToken, requireAdmin, [
  body('isVerified').isBoolean().withMessage('isVerified must be boolean')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { isVerified } = req.body;

    const result = await pool.query(
      'UPDATE users SET is_verified = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING id, username, is_verified',
      [isVerified, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      message: `User ${isVerified ? 'verified' : 'unverified'} successfully`,
      user: result.rows[0]
    });
  } catch (error) {
    console.error('Update user verification error:', error);
    res.status(500).json({ message: 'Failed to update user verification' });
  }
});

module.exports = router;
