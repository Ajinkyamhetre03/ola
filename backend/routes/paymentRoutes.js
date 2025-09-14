// routes/paymentRoutes.js
import express from 'express';
import { Payment } from '../models/Payment.js';
import { PaymentService } from '../services/paymentService.js';

const router = express.Router();

// Initialize payment
router.post('/initialize', async (req, res) => {
  try {
    const { tripId, paymentMethod, metadata } = req.body;
    
    if (!tripId || !paymentMethod) {
      return res.status(400).json({
        success: false,
        message: 'Trip ID and payment method are required'
      });
    }
    
    const result = await PaymentService.initializePayment(
      tripId, 
      paymentMethod, 
      metadata
    );
    
    res.json(result);
    
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// Complete PayPal payment
router.post('/paypal/complete', async (req, res) => {
  try {
    const { orderId, payerId } = req.body;
    
    if (!orderId || !payerId) {
      return res.status(400).json({
        success: false,
        message: 'Order ID and Payer ID are required'
      });
    }
    
    const result = await PaymentService.completePayPalPayment(orderId, payerId);
    res.json(result);
    
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// Process refund
router.post('/refund', async (req, res) => {
  try {
    const { paymentId, amount, reason } = req.body;
    
    if (!paymentId || !amount) {
      return res.status(400).json({
        success: false,
        message: 'Payment ID and amount are required'
      });
    }
    
    const result = await PaymentService.processRefund(paymentId, amount, reason);
    res.json(result);
    
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// Get payment history
router.get('/history', async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    
    const result = await PaymentService.getPaymentHistory(
      req.user._id,
      req.user.userType,
      parseInt(page),
      parseInt(limit)
    );
    
    res.json(result);
    
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// Get specific payment details
router.get('/:paymentId', async (req, res) => {
  try {
    const { paymentId } = req.params;
    
    const payment = await Payment.findOne({ paymentId })
      .populate('trip', 'tripId pickup.address destination.address')
      .populate('customer', 'name email phone')
      .populate('driver', 'name email phone');
    
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }
    
    res.json({
      success: true,
      payment
    });
    
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// PayPal webhook endpoint (for production)
router.post('/webhook/paypal', async (req, res) => {
  try {
    // Verify webhook signature (implement in production)
    const eventType = req.body.event_type;
    const resource = req.body.resource;
    
    switch (eventType) {
      case 'PAYMENT.CAPTURE.COMPLETED':
        // Handle successful payment
        console.log('PayPal payment completed:', resource);
        break;
        
      case 'PAYMENT.CAPTURE.DENIED':
        // Handle failed payment
        console.log('PayPal payment denied:', resource);
        break;
        
      default:
        console.log('Unhandled PayPal webhook event:', eventType);
    }
    
    res.status(200).json({ success: true });
    
  } catch (error) {
    console.error('PayPal webhook error:', error);
    res.status(400).json({ success: false });
  }
});

export default router;
