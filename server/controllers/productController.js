const Product = require('../models/Product');

const addProduct = async (req, res) => {
  try {
    const { fabricName, designCode, metersAvailable, pricePerMeter, lowStockLimit, supplierName } = req.body;
    const exists = await Product.findOne({ designCode });
    if (exists) {
      return res.status(400).json({ message: 'Design code already exists' });
    }

    const product = await Product.create({
      fabricName,
      designCode,
      metersAvailable,
      pricePerMeter,
      lowStockLimit: lowStockLimit || 100,
      supplierName,
      createdBy: req.user._id,
    });
    res.status(201).json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getProducts = async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    const formatted = products.map((p) => ({
      ...p.toObject(),
      isLowStock: p.metersAvailable <= p.lowStockLimit,
    }));
    res.json(formatted);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateStock = async (req, res) => {
  try {
    const { metersToAdd, pricePerMeter, lowStockLimit } = req.body;
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Fabric not found' });

    if (metersToAdd) product.metersAvailable += Number(metersToAdd);
    if (pricePerMeter !== undefined) product.pricePerMeter = Number(pricePerMeter);
    if (lowStockLimit !== undefined) product.lowStockLimit = Number(lowStockLimit);

    await product.save();
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: 'Fabric not found' });
    res.json({ message: 'Fabric removed from inventory' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { addProduct, getProducts, updateStock, deleteProduct };