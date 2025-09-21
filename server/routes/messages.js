const express = require('express');
const { body, query, validationResult } = require('express-validator');
const pool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get conversations
router.get('/conversations', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const result = await pool.query(`
      SELECT DISTINCT
        CASE 
          WHEN m.sender_id = $1 THEN m.receiver_id
          ELSE m.sender_id
        END as other_user_id,
        u.username as other_username,
        u.first_name as other_first_name,
        u.last_name as other_last_name,
        u.profile_image_url as other_profile_image,
        MAX(m.created_at) as last_message_time,
        COUNT(CASE WHEN m.receiver_id = $1 AND m.is_read = false THEN 1 END) as unread_count,
        (
          SELECT content 
          FROM messages m2 
          WHERE (m2.sender_id = $1 AND m2.receiver_id = other_user_id) 
             OR (m2.receiver_id = $1 AND m2.sender_id = other_user_id)
          ORDER BY m2.created_at DESC 
          LIMIT 1
        ) as last_message
      FROM messages m
      JOIN users u ON (
        CASE 
          WHEN m.sender_id = $1 THEN m.receiver_id
          ELSE m.sender_id
        END
      ) = u.id
      WHERE m.sender_id = $1 OR m.receiver_id = $1
      GROUP BY other_user_id, u.username, u.first_name, u.last_name, u.profile_image_url
      ORDER BY last_message_time DESC
      LIMIT $2 OFFSET $3
    `, [userId, parseInt(limit), offset]);

    res.json(result.rows);
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ message: 'Failed to fetch conversations' });
  }
});

// Get messages with specific user
router.get('/conversations/:userId', authenticateToken, [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { userId: otherUserId } = req.params;
    const currentUserId = req.user.id;
    const { page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    // Mark messages as read
    await pool.query(
      'UPDATE messages SET is_read = true WHERE sender_id = $1 AND receiver_id = $2 AND is_read = false',
      [otherUserId, currentUserId]
    );

    const result = await pool.query(`
      SELECT m.*, 
             sender.username as sender_username, sender.first_name as sender_first_name, sender.last_name as sender_last_name,
             receiver.username as receiver_username, receiver.first_name as receiver_first_name, receiver.last_name as receiver_last_name
      FROM messages m
      JOIN users sender ON m.sender_id = sender.id
      JOIN users receiver ON m.receiver_id = receiver.id
      WHERE (m.sender_id = $1 AND m.receiver_id = $2) OR (m.sender_id = $2 AND m.receiver_id = $1)
      ORDER BY m.created_at DESC
      LIMIT $3 OFFSET $4
    `, [currentUserId, otherUserId, parseInt(limit), offset]);

    res.json(result.rows.reverse()); // Reverse to show oldest first
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ message: 'Failed to fetch messages' });
  }
});

// Send message
router.post('/', authenticateToken, [
  body('receiverId').isInt().withMessage('Receiver ID must be an integer'),
  body('content').isLength({ min: 1, max: 1000 }).withMessage('Message content must be 1-1000 characters'),
  body('transactionId').optional().isInt().withMessage('Transaction ID must be an integer'),
  body('tradeOfferId').optional().isInt().withMessage('Trade offer ID must be an integer')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { receiverId, content, transactionId, tradeOfferId } = req.body;
    const senderId = req.user.id;

    // Check if receiver exists
    const receiverResult = await pool.query('SELECT id FROM users WHERE id = $1', [receiverId]);
    if (receiverResult.rows.length === 0) {
      return res.status(404).json({ message: 'Receiver not found' });
    }

    // Validate transaction/trade offer access if provided
    if (transactionId) {
      const transactionResult = await pool.query(
        'SELECT id FROM transactions WHERE id = $1 AND (buyer_id = $2 OR seller_id = $2)',
        [transactionId, senderId]
      );
      if (transactionResult.rows.length === 0) {
        return res.status(403).json({ message: 'Access denied to this transaction' });
      }
    }

    if (tradeOfferId) {
      const tradeOfferResult = await pool.query(
        'SELECT id FROM trade_offers WHERE id = $1 AND (offerer_id = $2 OR receiver_id = $2)',
        [tradeOfferId, senderId]
      );
      if (tradeOfferResult.rows.length === 0) {
        return res.status(403).json({ message: 'Access denied to this trade offer' });
      }
    }

    // Create message
    const result = await pool.query(
      `INSERT INTO messages (sender_id, receiver_id, content, transaction_id, trade_offer_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [senderId, receiverId, content, transactionId, tradeOfferId]
    );

    res.status(201).json({
      message: 'Message sent successfully',
      messageData: result.rows[0]
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ message: 'Failed to send message' });
  }
});

// Mark messages as read
router.put('/mark-read', authenticateToken, [
  body('senderId').isInt().withMessage('Sender ID must be an integer')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { senderId } = req.body;
    const receiverId = req.user.id;

    await pool.query(
      'UPDATE messages SET is_read = true WHERE sender_id = $1 AND receiver_id = $2 AND is_read = false',
      [senderId, receiverId]
    );

    res.json({ message: 'Messages marked as read' });
  } catch (error) {
    console.error('Mark messages as read error:', error);
    res.status(500).json({ message: 'Failed to mark messages as read' });
  }
});

// Get unread message count
router.get('/unread-count', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      'SELECT COUNT(*) as unread_count FROM messages WHERE receiver_id = $1 AND is_read = false',
      [userId]
    );

    res.json({ unreadCount: parseInt(result.rows[0].unread_count) });
  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({ message: 'Failed to get unread count' });
  }
});

// Delete conversation
router.delete('/conversations/:userId', authenticateToken, async (req, res) => {
  try {
    const { userId: otherUserId } = req.params;
    const currentUserId = req.user.id;

    await pool.query(
      'DELETE FROM messages WHERE (sender_id = $1 AND receiver_id = $2) OR (sender_id = $2 AND receiver_id = $1)',
      [currentUserId, otherUserId]
    );

    res.json({ message: 'Conversation deleted successfully' });
  } catch (error) {
    console.error('Delete conversation error:', error);
    res.status(500).json({ message: 'Failed to delete conversation' });
  }
});

module.exports = router;
