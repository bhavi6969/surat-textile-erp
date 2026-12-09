const nodemailer = require('nodemailer');

const sendLowStockEmail = async (toEmail, companyName, alerts) => {
  if (!alerts || alerts.length === 0) return;

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  const rows = alerts
    .map((a) => `<li><strong>${a.fabricName} (${a.designCode})</strong> — Only <b>${a.remainingMeters}m</b> left</li>`)
    .join('');

  await transporter.sendMail({
    from: `"${companyName} ERP" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: `⚠️ Low Stock Alert: ${alerts.length} Fabric(s) Below Threshold`,
    html: `
      <h3>Low Inventory Warning — ${companyName}</h3>
      <p>The following fabrics dropped below their minimum meter limit after recent order dispatch:</p>
      <ul>${rows}</ul>
      <p>Please restock from your Pandesara/Sachin supplier immediately.</p>
    `,
  });
};

module.exports = { sendLowStockEmail };