const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  fabricName: { type: String, required: true },
  designCode: { type: String, required: true },
  metersOrdered: { type: Number, required: true, min: 1 },
  pricePerMeter: { type: Number, required: true },
  subtotal: { type: Number, required: true },
});

const orderSchema = new mongoose.Schema(
  {
    challanNumber: { type: String, required: true, unique: true },
    partyName: { type: String, required: true, trim: true }, // e.g., "Mahavir Silk Mills"
    gstNo: { type: String, uppercase: true, trim: true },
    items: [orderItemSchema],
    totalAmount: { type: Number, required: true },
    paymentStatus: { type: String, enum: ['Pending', 'Paid'], default: 'Pending' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);