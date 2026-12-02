const {
  transporter,
  mailUser,
  isMailConfigured,
  ALERT_EMAIL,
  MOISTURE_ALERT_THRESHOLD,
  EMAIL_ALERT_COOLDOWN_MS,
} = require('../config/mailConfig');
const { isDbConnected } = require('../config/dbConfig');
const userModel = require('../models/userModel');

let lastAlertSentAt = 0;

async function resolveRecipientEmail(overrideEmail) {
  if (overrideEmail) return overrideEmail;
  if (isDbConnected()) {
    try {
      const dbEmail = await userModel.getLatestUserEmail();
      if (dbEmail) return dbEmail;
    } catch {
      // Fallback sang ALERT_EMAIL trong .env
    }
  }
  return ALERT_EMAIL && !ALERT_EMAIL.includes('recipient_email') ? ALERT_EMAIL : null;
}

/**
 * Tự động gửi email cảnh báo khi độ ẩm đất xuống thấp (< MOISTURE_ALERT_THRESHOLD)
 * Có cơ chế chống spam (cooldown) giữa các lần gửi.
 */
async function sendLowMoistureAlert(moistureValue, overrideEmail = null) {
  if (moistureValue >= MOISTURE_ALERT_THRESHOLD) {
    return { sent: false, reason: 'Độ ẩm vẫn nằm trong ngưỡng an toàn.' };
  }

  const now = Date.now();
  if (now - lastAlertSentAt < EMAIL_ALERT_COOLDOWN_MS) {
    return { sent: false, reason: 'Đang trong thời gian chờ chống spam email.' };
  }

  const recipient = await resolveRecipientEmail(overrideEmail);
  if (!recipient) {
    console.warn('[Mail Service] Chưa có địa chỉ email người nhận (hãy đăng ký tài khoản hoặc cấu hình ALERT_EMAIL trong .env).');
    return { sent: false, reason: 'Thiếu email người nhận.' };
  }

  if (!isMailConfigured) {
    console.log(`[Mail Service - Giả lập] Cảnh báo độ ẩm đất thấp (${moistureValue}%) tới: ${recipient} (chưa cấu hình SMTP thật trong .env)`);
    lastAlertSentAt = now;
    return { sent: false, simulated: true, recipient, reason: 'Chưa cấu hình MAIL_USER/MAIL_PASS thật trong .env.' };
  }

  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 14px; overflow: hidden;">
      <div style="background: #ef4444; color: #ffffff; padding: 18px 24px;">
        <h2 style="margin: 0; font-size: 20px;">⚠️ Cảnh Báo Độ Ẩm Đất Thấp - Mini Smart Plant Pot</h2>
      </div>
      <div style="padding: 24px; color: #1e293b; line-height: 1.6;">
        <p>Xin chào,</p>
        <p>Hệ thống <strong>Mini Smart Plant Pot (ESP32)</strong> ghi nhận độ ẩm đất hiện tại đang ở mức thấp:</p>
        <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 10px; padding: 14px; text-align: center; margin: 16px 0;">
          <span style="font-size: 32px; font-weight: bold; color: #dc2626;">${moistureValue}%</span>
          <div style="font-size: 13px; color: #991b1b; margin-top: 4px;">Ngưỡng an toàn: &ge; ${MOISTURE_ALERT_THRESHOLD}%</div>
        </div>
        <p>Vui lòng truy cập vào Website quản lý để bật máy bơm tưới nước cho cây kịp thời.</p>
        <p style="font-size: 12px; color: #64748b; margin-top: 20px;">Thời gian ghi nhận: ${new Date().toLocaleString('vi-VN')}</p>
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: `"Mini Smart Plant Pot" <${mailUser}>`,
      to: recipient,
      subject: `⚠️ Cảnh báo: Độ ẩm đất xuống thấp (${moistureValue}%)`,
      html: htmlContent,
    });
    lastAlertSentAt = now;
    console.log(`[Mail Service] Đã gửi email cảnh báo độ ẩm (${moistureValue}%) tới: ${recipient}`);
    return { sent: true, recipient };
  } catch (err) {
    console.error('[Mail Service] Lỗi khi gửi email:', err.message);
    return { sent: false, reason: err.message };
  }
}

module.exports = {
  sendLowMoistureAlert,
};
