const PDFDocument = require('pdfkit');

const generateChallanPDF = (order, companyName, res) => {
  const doc = new PDFDocument({ margin: 50 });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=${order.challanNumber}.pdf`);
  doc.pipe(res);

  // Header
  doc.fontSize(20).text(companyName.toUpperCase(), { align: 'center' });
  doc.fontSize(10).text('Textile B2B Delivery Challan & Tax Invoice | Ring Road, Surat', { align: 'center' });
  doc.moveDown(1.5);

  // Challan & Party Info
  doc.fontSize(11).text(`Challan No: ${order.challanNumber}`);
  doc.text(`Date: ${new Date(order.createdAt).toLocaleDateString('en-IN')}`);
  doc.text(`Party Name: ${order.partyName}`);
  if (order.gstNo) doc.text(`Party GSTIN: ${order.gstNo}`);
  doc.text(`Payment Status: ${order.paymentStatus}`);
  doc.moveDown(1.5);

  // Table Header
  doc.fontSize(11).font('Helvetica-Bold');
  doc.text('Fabric Name (Code)', 50, doc.y, { continued: true });
  doc.text('Meters', 280, doc.y, { continued: true });
  doc.text('Rate', 360, doc.y, { continued: true });
  doc.text('Subtotal', 440, doc.y);
  doc.moveTo(50, doc.y + 5).lineTo(550, doc.y + 5).stroke();
  doc.moveDown(0.8);

  // Items
  doc.font('Helvetica');
  order.items.forEach((item) => {
    const y = doc.y;
    doc.text(`${item.fabricName} (${item.designCode})`, 50, y);
    doc.text(`${item.metersOrdered} m`, 280, y);
    doc.text(`Rs. ${item.pricePerMeter}`, 360, y);
    doc.text(`Rs. ${item.subtotal.toLocaleString('en-IN')}`, 440, y);
    doc.moveDown(0.6);
  });

  doc.moveTo(50, doc.y + 5).lineTo(550, doc.y + 5).stroke();
  doc.moveDown(1);
  doc.fontSize(13).font('Helvetica-Bold').text(`Grand Total: Rs. ${order.totalAmount.toLocaleString('en-IN')}`, { align: 'right' });

  doc.end();
};

module.exports = { generateChallanPDF };