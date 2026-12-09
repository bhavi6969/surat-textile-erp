const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    fabricName: { type: String, required: true, trim: true }, // e.g., "60gm Georgette"
    designCode: { type: String, required: true, unique: true, uppercase: true, trim: true }, // e.g., "SRT-104"
    metersAvailable: { type: Number, required: true, min: 0 },
    pricePerMeter: { type: Number, required: true, min: 0 },
    lowStockLimit: { type: Number, default: 100 }, // Alert threshold in meters
    supplierName: { type: String, trim: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Product', productSchema);