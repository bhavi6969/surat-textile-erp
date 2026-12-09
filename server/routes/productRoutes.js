const express = require('express');
const router = express.Router();
const { addProduct, getProducts, updateStock, deleteProduct } = require('../controllers/productController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

router.route('/').get(protect, getProducts).post(protect, adminOnly, addProduct);
router.route('/:id').put(protect, updateStock).delete(protect, adminOnly, deleteProduct);

module.exports = router;