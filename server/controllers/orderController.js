const Order = require('../models/Order');
const Product = require('../models/Product');
const { sendLowStockEmail } = require('../utils/emailService');
const { generateChallanPDF } = require('../utils/pdfGenerator');

const createOrder = async (req, res) => {
  try {
    const { partyName, gstNo, items, paymentStatus } = req.body;
    if (!partyName || !items || items.length === 0) {
      return res.status(400).json({ message: 'Party name and at least one fabric item are required' });
    }

    let totalAmount = 0;
    const processedItems = [];
    const lowStockAlerts = [];

    // Step 1: Validate all items & stock BEFORE deducting anything
    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return res.status(404).json({ message: `Product not found: ${item.productId}` });
      }
      if (product.metersAvailable < item.metersOrdered) {
        return res.status(400).json({
          message: `Insufficient stock for ${product.fabricName} (${product.designCode}). Available: ${product.metersAvailable}m`,
        });
      }

      const subtotal = item.metersOrdered * product.pricePerMeter;
      totalAmount += subtotal;

      processedItems.push({
        product: product._id,
        fabricName: product.fabricName,
        designCode: product.designCode,
        metersOrdered: item.metersOrdered,
        pricePerMeter: product.pricePerMeter,
        subtotal,
      });
    }

    // Step 2: Deduct stock & track low-stock threshold
    for (const item of processedItems) {
      const updatedProduct = await Product.findByIdAndUpdate(
        item.product,
        { $inc: { metersAvailable: -item.metersOrdered } },
        { new: true }
      );
      if (updatedProduct.metersAvailable <= updatedProduct.lowStockLimit) {
        lowStockAlerts.push({
          fabricName: updatedProduct.fabricName,
          designCode: updatedProduct.designCode,
          remainingMeters: updatedProduct.metersAvailable,
        });
      }
    }

    // Step 3: Generate Challan & Save Order
    const challanNumber = `CHN-${Date.now().toString().slice(-6)}`;
    const order = await Order.create({
      challanNumber,
      partyName,
      gstNo,
      items: processedItems,
      totalAmount,
      paymentStatus: paymentStatus || 'Pending',
      createdBy: req.user._id,
    });

    // Trigger email alert BEFORE sending HTTP response
    if (lowStockAlerts.length > 0 && process.env.EMAIL_USER) {
      sendLowStockEmail(req.user.email, req.user.companyName, lowStockAlerts).catch((err) =>
        console.error('Email failed:', err.message)
      );
    }

    res.status(201).json({ order, lowStockAlerts });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getOrders = async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updatePaymentStatus = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    order.paymentStatus = req.body.paymentStatus || 'Paid';
    await order.save();
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const downloadChallan = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    generateChallanPDF(order, req.user.companyName, res);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createOrder, getOrders, updatePaymentStatus, downloadChallan };