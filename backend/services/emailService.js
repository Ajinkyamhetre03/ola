// services/emailService.js
import nodemailer from 'nodemailer';

export class EmailService {
  static transporter = null;
  
  static initialize() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }
  
  static async sendEmail(to, subject, html, text = '') {
    try {
      const mailOptions = {
        from: `"RideShare App" <${process.env.SMTP_USER}>`,
        to,
        subject,
        text,
        html
      };
      
      await this.transporter.sendMail(mailOptions);
      return { success: true };
      
    } catch (error) {
      console.error('Email send error:', error);
      throw new Error(`Failed to send email: ${error.message}`);
    }
  }
  
  // Send payment confirmation email
  static async sendPaymentConfirmation(email, name, tripId, amount) {
    const subject = 'Payment Confirmation - RideShare';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2c5aa0;">Payment Confirmation</h2>
        <p>Dear ${name},</p>
        <p>Your payment for trip <strong>${tripId}</strong> has been successfully processed.</p>
        <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin: 0 0 10px 0; color: #495057;">Payment Details</h3>
          <p style="margin: 5px 0;"><strong>Trip ID:</strong> ${tripId}</p>
          <p style="margin: 5px 0;"><strong>Amount:</strong> $${amount.toFixed(2)}</p>
          <p style="margin: 5px 0;"><strong>Status:</strong> Completed</p>
          <p style="margin: 5px 0;"><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
        </div>
        <p>Thank you for using RideShare!</p>
        <p>Best regards,<br>The RideShare Team</p>
      </div>
    `;
    
    return await this.sendEmail(email, subject, html);
  }
  
  // Send refund notification email
  static async sendRefundNotification(email, name, tripId, amount, reason) {
    const subject = 'Refund Processed - RideShare';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #28a745;">Refund Processed</h2>
        <p>Dear ${name},</p>
        <p>Your refund for trip <strong>${tripId}</strong> has been processed successfully.</p>
        <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin: 0 0 10px 0; color: #495057;">Refund Details</h3>
          <p style="margin: 5px 0;"><strong>Trip ID:</strong> ${tripId}</p>
          <p style="margin: 5px 0;"><strong>Refund Amount:</strong> $${amount.toFixed(2)}</p>
          <p style="margin: 5px 0;"><strong>Reason:</strong> ${reason || 'Trip cancellation'}</p>
          <p style="margin: 5px 0;"><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
        </div>
        <p>The refund will appear in your account within 3-5 business days.</p>
        <p>Best regards,<br>The RideShare Team</p>
      </div>
    `;
    
    return await this.sendEmail(email, subject, html);
  }
  
  // Send trip confirmation email
  static async sendTripConfirmation(email, name, tripDetails) {
    const subject = 'Trip Booked Successfully - RideShare';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2c5aa0;">Trip Booked Successfully</h2>
        <p>Dear ${name},</p>
        <p>Your trip has been booked successfully. Here are the details:</p>
        <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin: 0 0 10px 0; color: #495057;">Trip Details</h3>
          <p style="margin: 5px 0;"><strong>Trip ID:</strong> ${tripDetails.tripId}</p>
          <p style="margin: 5px 0;"><strong>Pickup:</strong> ${tripDetails.pickup}</p>
          <p style="margin: 5px 0;"><strong>Destination:</strong> ${tripDetails.destination}</p>
          <p style="margin: 5px 0;"><strong>Vehicle Type:</strong> ${tripDetails.vehicleType}</p>
          <p style="margin: 5px 0;"><strong>Estimated Fare:</strong> $${tripDetails.estimatedFare}</p>
        </div>
        <p>We're finding a driver for you. You'll receive updates via the app.</p>
        <p>Best regards,<br>The RideShare Team</p>
      </div>
    `;
    
    return await this.sendEmail(email, subject, html);
  }
}
