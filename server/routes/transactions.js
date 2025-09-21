const express = require('express');
const { body, query, validationResult } = require('express-validator');
const pool = require('../config/database');
const { authenticateToken, requireVerification } = require('../middleware/auth');

const router = express.Router();

// Get user's transactions
router.get('/my', authenticateToken, [
  query('status').optional().isIn(['pending', 'completed', 'cancelled', 'disputed']).withMessage('Invalid status'),
  query('type').optional().isIn(['sale', 'trade']).withMessage('Invalid transaction type')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { status, type, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    const userId = req.user.id;

    let query = `
      SELECT t.*, 
             c.name as card_name, c.player_name, c.image_url, c.year,
             s.name as sport_name, b.name as brand_name,
             buyer.username as buyer_username, buyer.first_name as buyer_first_name, buyer.last_name as buyer_last_name,
             seller.username as seller_username, seller.first_name as seller_first_name, seller.last_name as seller_last_name
      FROM transactions t
      JOIN listings l ON t.listing_id = l.id
      JOIN user_cards uc ON l.user_card_id = uc.id
      JOIN cards c ON uc.card_id = c.id
      LEFT JOIN sports s ON c.sport_id = s.id
      LEFT JOIN brands b ON c.brand_id = b.id
      JOIN users buyer ON t.buyer_id = buyer.id
      JOIN users seller ON t.seller_id = seller.id
      WHERE (t.buyer_id = $1 OR t.seller_id = $1)
    `;
    const params = [userId];
    let paramCount = 1;

    if (status) {
      paramCount++;
      query += ` AND t.status = $${paramCount}`;
      params.push(status);
    }

    if (type) {
      paramCount++;
      query += ` AND t.transaction_type = $${paramCount}`;
      params.push(type);
    }

    query += ` ORDER BY t.created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    params.push(parseInt(limit), offset);

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ message: 'Failed to fetch transactions' });
  }
});

// Get single transaction
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const result = await pool.query(`
      SELECT t.*, 
             c.name as card_name, c.player_name, c.image_url, c.year, c.rarity,
             s.name as sport_name, b.name as brand_name, cs.name as set_name,
             buyer.username as buyer_username, buyer.first_name as buyer_first_name, buyer.last_name as buyer_last_name,
             buyer.email as buyer_email, buyer.phone as buyer_phone,
             seller.username as seller_username, seller.first_name as seller_first_name, seller.last_name as seller_last_name,
             seller.email as seller_email, seller.phone as seller_phone
      FROM transactions t
      JOIN listings l ON t.listing_id = l.id
      JOIN user_cards uc ON l.user_card_id = uc.id
      JOIN cards c ON uc.card_id = c.id
      LEFT JOIN sports s ON c.sport_id = s.id
      LEFT JOIN brands b ON c.brand_id = b.id
      LEFT JOIN card_sets cs ON c.set_id = cs.id
      JOIN users buyer ON t.buyer_id = buyer.id
      JOIN users seller ON t.seller_id = seller.id
      WHERE t.id = $1 AND (t.buyer_id = $2 OR t.seller_id = $2)
    `, [id, userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get transaction error:', error);
    res.status(500).json({ message: 'Failed to fetch transaction' });
  }
});

// Create transaction (buy card)
router.post('/buy', authenticateToken, requireVerification, [
  body('listingId').isInt().withMessage('Listing ID must be an integer'),
  body('paymentMethod').isIn(['stripe', 'paypal', 'bank_transfer']).withMessage('Invalid payment method'),
  body('shippingAddress').isObject().withMessage('Shipping address is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { listingId, paymentMethod, shippingAddress, paymentId } = req.body;
    const buyerId = req.user.id;

    // Get listing details
    const listingResult = await pool.query(`
      SELECT l.*, uc.user_id as seller_id, c.name as card_name
      FROM listings l
      JOIN user_cards uc ON l.user_card_id = uc.id
      JOIN cards c ON uc.card_id = c.id
      WHERE l.id = $1 AND l.is_active = true
    `, [listingId]);

    if (listingResult.rows.length === 0) {
      return res.status(404).json({ message: 'Listing not found or no longer available' });
    }

    const listing = listingResult.rows[0];

    // Check if user is trying to buy their own card
    if (listing.seller_id === buyerId) {
      return res.status(400).json({ message: 'Cannot buy your own card' });
    }

    // Check if listing is for sale
    if (listing.listing_type === 'trade') {
      return res.status(400).json({ message: 'This card is only available for trade' });
    }

    // Create transaction
    const transactionResult = await pool.query(
      `INSERT INTO transactions (buyer_id, seller_id, listing_id, transaction_type, amount, status, payment_method, payment_id, shipping_address, digital_delivery)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        buyerId,
        listing.seller_id,
        listingId,
        'sale',
        listing.price,
        'pending',
        paymentMethod,
        paymentId,
        JSON.stringify(shippingAddress),
        listing.is_digital
      ]
    );

    // Deactivate listing
    await pool.query(
      'UPDATE listings SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
      [listingId]
    );

    res.status(201).json({
      message: 'Transaction created successfully',
      transaction: transactionResult.rows[0]
    });
  } catch (error) {
    console.error('Create transaction error:', error);
    res.status(500).json({ message: 'Failed to create transaction' });
  }
});

// Update transaction status
router.put('/:id/status', authenticateToken, [
  body('status').isIn(['completed', 'cancelled', 'disputed']).withMessage('Invalid status'),
  body('trackingNumber').optional().isString().withMessage('Tracking number must be a string')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { status, trackingNumber } = req.body;
    const userId = req.user.id;

    // Check if user is part of this transaction
    const transactionResult = await pool.query(
      'SELECT id, seller_id, buyer_id, status FROM transactions WHERE id = $1 AND (buyer_id = $2 OR seller_id = $2)',
      [id, userId]
    );

    if (transactionResult.rows.length === 0) {
      return res.status(404).json({ message: 'Transaction not found or access denied' });
    }

    const transaction = transactionResult.rows[0];

    // Only seller can mark as completed or add tracking
    if (status === 'completed' && transaction.seller_id !== userId) {
      return res.status(403).json({ message: 'Only seller can mark transaction as completed' });
    }

    // Update transaction
    const result = await pool.query(
      `UPDATE transactions 
       SET status = $1, tracking_number = COALESCE($2, tracking_number), updated_at = CURRENT_TIMESTAMP
       WHERE id = $3
       RETURNING *`,
      [status, trackingNumber, id]
    );

    // If transaction is completed, transfer card ownership
    if (status === 'completed') {
      // Get listing details
      const listingResult = await pool.query(
        'SELECT user_card_id FROM transactions WHERE id = $1',
        [id]
      );

      if (listingResult.rows.length > 0) {
        const userCardId = listingResult.rows[0].user_card_id;
        
        // Transfer card to buyer
        await pool.query(
          'UPDATE user_cards SET user_id = $1 WHERE id = $2',
          [transaction.buyer_id, userCardId]
        );
      }
    }

    res.json({
      message: 'Transaction status updated successfully',
      transaction: result.rows[0]
    });
  } catch (error) {
    console.error('Update transaction status error:', error);
    res.status(500).json({ message: 'Failed to update transaction status' });
  }
});

// Get transaction statistics
router.get('/stats/overview', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const stats = await pool.query(`
      SELECT 
        COUNT(*) as total_transactions,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_transactions,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_transactions,
        COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_transactions,
        COUNT(CASE WHEN status = 'disputed' THEN 1 END) as disputed_transactions,
        COUNT(CASE WHEN buyer_id = $1 THEN 1 END) as purchases,
        COUNT(CASE WHEN seller_id = $1 THEN 1 END) as sales,
        COALESCE(SUM(CASE WHEN buyer_id = $1 AND status = 'completed' THEN amount END), 0) as total_spent,
        COALESCE(SUM(CASE WHEN seller_id = $1 AND status = 'completed' THEN amount END), 0) as total_earned
      FROM transactions
      WHERE buyer_id = $1 OR seller_id = $1
    `, [userId]);

    res.json(stats.rows[0]);
  } catch (error) {
    console.error('Get transaction stats error:', error);
    res.status(500).json({ message: 'Failed to fetch transaction statistics' });
  }
});

module.exports = router;
