const express = require('express');
const { body, query, validationResult } = require('express-validator');
const pool = require('../config/database');
const { authenticateToken, requireVerification } = require('../middleware/auth');

const router = express.Router();

// Get trade offers
router.get('/offers', authenticateToken, [
  query('status').optional().isIn(['pending', 'accepted', 'rejected', 'expired']).withMessage('Invalid status'),
  query('type').optional().isIn(['sent', 'received']).withMessage('Invalid type')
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
      SELECT to.*, 
             offerer.username as offerer_username, offerer.first_name as offerer_first_name, offerer.last_name as offerer_last_name,
             receiver.username as receiver_username, receiver.first_name as receiver_first_name, receiver.last_name as receiver_last_name
      FROM trade_offers to
      JOIN users offerer ON to.offerer_id = offerer.id
      JOIN users receiver ON to.receiver_id = receiver.id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 0;

    if (type === 'sent') {
      paramCount++;
      query += ` AND to.offerer_id = $${paramCount}`;
      params.push(userId);
    } else if (type === 'received') {
      paramCount++;
      query += ` AND to.receiver_id = $${paramCount}`;
      params.push(userId);
    } else {
      paramCount++;
      query += ` AND (to.offerer_id = $${paramCount} OR to.receiver_id = $${paramCount})`;
      params.push(userId);
    }

    if (status) {
      paramCount++;
      query += ` AND to.status = $${paramCount}`;
      params.push(status);
    }

    query += ` ORDER BY to.created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    params.push(parseInt(limit), offset);

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Get trade offers error:', error);
    res.status(500).json({ message: 'Failed to fetch trade offers' });
  }
});

// Get single trade offer
router.get('/offers/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const result = await pool.query(`
      SELECT to.*, 
             offerer.username as offerer_username, offerer.first_name as offerer_first_name, offerer.last_name as offerer_last_name,
             receiver.username as receiver_username, receiver.first_name as receiver_first_name, receiver.last_name as receiver_last_name
      FROM trade_offers to
      JOIN users offerer ON to.offerer_id = offerer.id
      JOIN users receiver ON to.receiver_id = receiver.id
      WHERE to.id = $1 AND (to.offerer_id = $2 OR to.receiver_id = $2)
    `, [id, userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Trade offer not found' });
    }

    const tradeOffer = result.rows[0];

    // Get offered cards details
    const offeredCardsResult = await pool.query(`
      SELECT uc.*, c.name, c.player_name, c.image_url, c.year, c.rarity,
             s.name as sport_name, b.name as brand_name
      FROM user_cards uc
      JOIN cards c ON uc.card_id = c.id
      LEFT JOIN sports s ON c.sport_id = s.id
      LEFT JOIN brands b ON c.brand_id = b.id
      WHERE uc.id = ANY($1)
    `, [tradeOffer.offered_cards]);

    // Get requested cards details
    const requestedCardsResult = await pool.query(`
      SELECT l.*, c.name, c.player_name, c.image_url, c.year, c.rarity,
             s.name as sport_name, b.name as brand_name,
             u.username as seller_username
      FROM listings l
      JOIN user_cards uc ON l.user_card_id = uc.id
      JOIN cards c ON uc.card_id = c.id
      LEFT JOIN sports s ON c.sport_id = s.id
      LEFT JOIN brands b ON c.brand_id = b.id
      JOIN users u ON l.user_id = u.id
      WHERE l.id = ANY($1)
    `, [tradeOffer.requested_cards]);

    res.json({
      ...tradeOffer,
      offered_cards_details: offeredCardsResult.rows,
      requested_cards_details: requestedCardsResult.rows
    });
  } catch (error) {
    console.error('Get trade offer error:', error);
    res.status(500).json({ message: 'Failed to fetch trade offer' });
  }
});

// Create trade offer
router.post('/offers', authenticateToken, requireVerification, [
  body('receiverId').isInt().withMessage('Receiver ID must be an integer'),
  body('offeredCards').isArray({ min: 1 }).withMessage('At least one offered card is required'),
  body('requestedCards').isArray({ min: 1 }).withMessage('At least one requested card is required'),
  body('message').optional().isLength({ max: 500 }).withMessage('Message too long'),
  body('expiresInDays').optional().isInt({ min: 1, max: 30 }).withMessage('Expiration must be 1-30 days')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { receiverId, offeredCards, requestedCards, message, expiresInDays = 7 } = req.body;
    const offererId = req.user.id;

    // Check if receiver exists
    const receiverResult = await pool.query('SELECT id FROM users WHERE id = $1', [receiverId]);
    if (receiverResult.rows.length === 0) {
      return res.status(404).json({ message: 'Receiver not found' });
    }

    // Check if user owns all offered cards
    const offeredCardsResult = await pool.query(
      'SELECT id FROM user_cards WHERE id = ANY($1) AND user_id = $2',
      [offeredCards, offererId]
    );

    if (offeredCardsResult.rows.length !== offeredCards.length) {
      return res.status(400).json({ message: 'You do not own all the offered cards' });
    }

    // Check if requested cards are available for trade
    const requestedCardsResult = await pool.query(
      'SELECT id FROM listings WHERE id = ANY($1) AND is_active = true AND (listing_type = \'trade\' OR listing_type = \'both\')',
      [requestedCards]
    );

    if (requestedCardsResult.rows.length !== requestedCards.length) {
      return res.status(400).json({ message: 'Some requested cards are not available for trade' });
    }

    // Check if any offered cards are already listed
    const listedCardsResult = await pool.query(
      'SELECT id FROM listings WHERE user_card_id = ANY($1) AND is_active = true',
      [offeredCards]
    );

    if (listedCardsResult.rows.length > 0) {
      return res.status(400).json({ message: 'Some of your offered cards are currently listed for sale' });
    }

    // Calculate expiration date
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expiresInDays);

    // Create trade offer
    const result = await pool.query(
      `INSERT INTO trade_offers (offerer_id, receiver_id, offered_cards, requested_cards, message, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [offererId, receiverId, JSON.stringify(offeredCards), JSON.stringify(requestedCards), message, expiresAt]
    );

    res.status(201).json({
      message: 'Trade offer created successfully',
      tradeOffer: result.rows[0]
    });
  } catch (error) {
    console.error('Create trade offer error:', error);
    res.status(500).json({ message: 'Failed to create trade offer' });
  }
});

// Respond to trade offer
router.put('/offers/:id/respond', authenticateToken, [
  body('status').isIn(['accepted', 'rejected']).withMessage('Invalid status'),
  body('message').optional().isLength({ max: 500 }).withMessage('Message too long')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { status, message } = req.body;
    const userId = req.user.id;

    // Check if user is the receiver of this trade offer
    const tradeOfferResult = await pool.query(
      'SELECT * FROM trade_offers WHERE id = $1 AND receiver_id = $2 AND status = \'pending\'',
      [id, userId]
    );

    if (tradeOfferResult.rows.length === 0) {
      return res.status(404).json({ message: 'Trade offer not found or already responded to' });
    }

    const tradeOffer = tradeOfferResult.rows[0];

    // Check if offer has expired
    if (new Date() > new Date(tradeOffer.expires_at)) {
      await pool.query(
        'UPDATE trade_offers SET status = \'expired\' WHERE id = $1',
        [id]
      );
      return res.status(400).json({ message: 'Trade offer has expired' });
    }

    // Update trade offer status
    const result = await pool.query(
      'UPDATE trade_offers SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
      [status, id]
    );

    // If accepted, create transaction and transfer cards
    if (status === 'accepted') {
      // Create transaction record
      await pool.query(
        `INSERT INTO transactions (buyer_id, seller_id, transaction_type, status, digital_delivery)
         VALUES ($1, $2, 'trade', 'completed', true)`,
        [tradeOffer.offerer_id, tradeOffer.receiver_id]
      );

      // Transfer offered cards to receiver
      await pool.query(
        'UPDATE user_cards SET user_id = $1 WHERE id = ANY($2)',
        [tradeOffer.receiver_id, tradeOffer.offered_cards]
      );

      // Transfer requested cards to offerer
      const requestedListingsResult = await pool.query(
        'SELECT user_card_id FROM listings WHERE id = ANY($1)',
        [tradeOffer.requested_cards]
      );

      if (requestedListingsResult.rows.length > 0) {
        const requestedUserCardIds = requestedListingsResult.rows.map(row => row.user_card_id);
        await pool.query(
          'UPDATE user_cards SET user_id = $1 WHERE id = ANY($2)',
          [tradeOffer.offerer_id, requestedUserCardIds]
        );
      }

      // Deactivate the requested listings
      await pool.query(
        'UPDATE listings SET is_active = false WHERE id = ANY($1)',
        [tradeOffer.requested_cards]
      );
    }

    res.json({
      message: `Trade offer ${status} successfully`,
      tradeOffer: result.rows[0]
    });
  } catch (error) {
    console.error('Respond to trade offer error:', error);
    res.status(500).json({ message: 'Failed to respond to trade offer' });
  }
});

// Cancel trade offer
router.put('/offers/:id/cancel', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Check if user is the offerer of this trade offer
    const tradeOfferResult = await pool.query(
      'SELECT id FROM trade_offers WHERE id = $1 AND offerer_id = $2 AND status = \'pending\'',
      [id, userId]
    );

    if (tradeOfferResult.rows.length === 0) {
      return res.status(404).json({ message: 'Trade offer not found or cannot be cancelled' });
    }

    // Update trade offer status
    await pool.query(
      'UPDATE trade_offers SET status = \'cancelled\', updated_at = CURRENT_TIMESTAMP WHERE id = $1',
      [id]
    );

    res.json({ message: 'Trade offer cancelled successfully' });
  } catch (error) {
    console.error('Cancel trade offer error:', error);
    res.status(500).json({ message: 'Failed to cancel trade offer' });
  }
});

module.exports = router;
