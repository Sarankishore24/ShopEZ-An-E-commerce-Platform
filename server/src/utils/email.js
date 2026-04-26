const nodemailer = require('nodemailer');

const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

const sendEmail = async ({ to, subject, html, text }) => {
  try {
    const transporter = createTransporter();
    const info = await transporter.sendMail({
      from: `"ShopEZ" <${process.env.SMTP_USER}>`,
      to,
      subject,
      html,
      text,
    });
    console.log(`📧 Email sent: ${info.messageId}`);
    return info;
  } catch (error) {
    console.error('Email send error:', error.message);
    throw error;
  }
};

const emailTemplates = {
  verifyEmail: (name, otp) => ({
    subject: 'Verify Your ShopEZ Account',
    html: `
      <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; background: #f9fafb; padding: 40px 20px;">
        <div style="background: white; border-radius: 12px; padding: 40px; box-shadow: 0 4px 20px rgba(0,0,0,0.08);">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #0F172A; font-size: 28px; margin: 0;">ShopEZ</h1>
            <p style="color: #64748b; margin-top: 4px;">The Future of Shopping</p>
          </div>
          <h2 style="color: #0F172A; font-size: 20px;">Hello, ${name}! 👋</h2>
          <p style="color: #475569; line-height: 1.6;">Welcome to ShopEZ! Please verify your email address using the OTP below:</p>
          <div style="background: linear-gradient(135deg, #F97316, #fb923c); border-radius: 10px; padding: 24px; text-align: center; margin: 24px 0;">
            <p style="color: white; margin: 0; font-size: 14px; letter-spacing: 1px;">YOUR VERIFICATION CODE</p>
            <h1 style="color: white; margin: 8px 0 0; font-size: 40px; letter-spacing: 8px;">${otp}</h1>
          </div>
          <p style="color: #64748b; font-size: 14px;">This OTP expires in <strong>10 minutes</strong>. If you didn't create an account, please ignore this email.</p>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;">
          <p style="color: #94a3b8; font-size: 12px; text-align: center;">© 2024 ShopEZ. All rights reserved.</p>
        </div>
      </div>
    `,
  }),

  passwordReset: (name, otp) => ({
    subject: 'Reset Your ShopEZ Password',
    html: `
      <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; background: #f9fafb; padding: 40px 20px;">
        <div style="background: white; border-radius: 12px; padding: 40px; box-shadow: 0 4px 20px rgba(0,0,0,0.08);">
          <h1 style="color: #0F172A; text-align: center;">ShopEZ</h1>
          <h2 style="color: #0F172A;">Password Reset Request</h2>
          <p style="color: #475569;">Hi ${name}, use this OTP to reset your password:</p>
          <div style="background: linear-gradient(135deg, #F97316, #fb923c); border-radius: 10px; padding: 24px; text-align: center; margin: 24px 0;">
            <p style="color: white; margin: 0; font-size: 14px;">RESET OTP</p>
            <h1 style="color: white; margin: 8px 0 0; font-size: 40px; letter-spacing: 8px;">${otp}</h1>
          </div>
          <p style="color: #64748b; font-size: 14px;">Expires in <strong>10 minutes</strong>. If you didn't request this, ignore this email.</p>
        </div>
      </div>
    `,
  }),

  orderConfirmation: (name, order) => ({
    subject: `Order Confirmed! #${order.orderNumber}`,
    html: `
      <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; background: #f9fafb; padding: 40px 20px;">
        <div style="background: white; border-radius: 12px; padding: 40px;">
          <h1 style="color: #0F172A; text-align: center;">ShopEZ</h1>
          <div style="background: #dcfce7; border-radius: 8px; padding: 16px; text-align: center; margin: 20px 0;">
            <h2 style="color: #16a34a; margin: 0;">✅ Order Confirmed!</h2>
          </div>
          <p style="color: #475569;">Hi ${name}, your order <strong>#${order.orderNumber}</strong> has been confirmed.</p>
          <p style="color: #475569;">Total: <strong>₹${order.total}</strong></p>
          <p style="color: #64748b; font-size: 14px;">You'll receive updates as your order progresses.</p>
        </div>
      </div>
    `,
  }),

  orderStatusUpdate: (name, order, newStatus) => ({
    subject: `Order #${order.orderNumber} - Status Updated`,
    html: `
      <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; background: #f9fafb; padding: 40px 20px;">
        <div style="background: white; border-radius: 12px; padding: 40px;">
          <h1 style="color: #0F172A; text-align: center;">ShopEZ</h1>
          <p style="color: #475569;">Hi ${name}, your order <strong>#${order.orderNumber}</strong> status has been updated to <strong>${newStatus.toUpperCase()}</strong>.</p>
        </div>
      </div>
    `,
  }),
};

module.exports = { sendEmail, emailTemplates };
