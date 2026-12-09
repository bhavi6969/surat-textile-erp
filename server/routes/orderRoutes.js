const express = require('express');
const router = express.Router();
const { createOrder, getOrders, updatePaymentStatus } = require('../controllers/orderController');
const { protect } = require('../middleware/authMiddleware');

router.route('/').get(protect, getOrders).post(protect, createOrder);
router.patch('/:id/pay', protect, updatePaymentStatus);

module.exports = router;