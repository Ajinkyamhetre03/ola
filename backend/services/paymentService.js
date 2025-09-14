// services/paymentService.js
import { Payment } from '../models/Payment.js';
import { Trip } from '../models/Trip.js';
import { Customer } from '../models/Customer.js';
import { Driver } from '../models/Driver.js';
import { PayPalService } from './paypalService.js';
import { EmailService } from './emailService.js';
import { SocketService } from './socketService.js';
import { v4 as uuidv4 } from 'uuid';

export class PaymentService {
  
  // Initialize payment for a trip
  static async initializePayment(tripId, paymentMethod, metadata = {}) {
    try {
      const trip = await Trip.findOne({ tripId }).populate('customer driver');
      if (!trip) throw new Error('Trip not found');
      
      if (trip.status !== 'completed') {
        throw new Error('Trip must be completed before payment');
      }
      
      // Check if payment already exists
      const existingPayment = await Payment.findOne({ trip: trip._id });
      if (existingPayment && existingPayment.status !== 'failed') {
        throw new Error('Payment already processed for this trip');
      }
      
      const paymentId = `PAY_${uuidv4().toUpperCase()}`;
      const amount = trip.fare.totalFare;
      
      let paymentData = {
        paymentId,
        trip: trip._id,
        customer: trip.customer._id,
        driver: trip.driver._id,
        amount,
        paymentMethod,
        metadata
      };
      
      if (paymentMethod === 'paypal') {
        // Create PayPal order
        const paypalOrder = await PayPalService.createOrder(
          amount,
          'USD',
          tripId,
          `Payment for trip ${tripId}`
        );
        
        paymentData.paypalOrderId = paypalOrder.orderId;
        paymentData.status = 'pending';
        
        const payment = new Payment(paymentData);
        await payment.save();
        
        return {
          success: true,
          paymentId,
          paypalOrderId: paypalOrder.orderId,
          approvalUrl: paypalOrder.approvalUrl,
          amount
        };
        
      } else if (paymentMethod === 'cash') {
        paymentData.status = 'completed';
        paymentData.completedAt = new Date();
        
        const payment = new Payment(paymentData);
        await payment.save();
        
        // Update trip payment status
        trip.paymentStatus = 'completed';
        await trip.save();
        
        return {
          success: true,
          paymentId,
          message: 'Cash payment recorded successfully'
        };
        
      } else if (paymentMethod === 'wallet') {
        return await this.processWalletPayment(trip, paymentData);
      }
      
    } catch (error) {
      throw new Error(`Payment initialization failed: ${error.message}`);
    }
  }
  
  // Process wallet payment
  static async processWalletPayment(trip, paymentData) {
    try {
      const customer = await Customer.findById(trip.customer._id);
      const amount = paymentData.amount;
      
      if (customer.walletBalance < amount) {
        throw new Error('Insufficient wallet balance');
      }
      
      // Deduct from customer wallet
      customer.walletBalance -= amount;
      await customer.save();
      
      // Create payment record
      paymentData.status = 'completed';
      paymentData.completedAt = new Date();
      
      const payment = new Payment(paymentData);
      await payment.save();
      
      // Update trip payment status
      await Trip.findByIdAndUpdate(trip._id, {
        paymentStatus: 'completed'
      });
      
      // Add to driver earnings (if applicable)
      if (trip.driver) {
        const driver = await Driver.findById(trip.driver._id);
        driver.walletBalance += trip.fare.driverEarning;
        await driver.save();
      }
      
      return {
        success: true,
        paymentId: paymentData.paymentId,
        message: 'Wallet payment processed successfully',
        remainingBalance: customer.walletBalance
      };
      
    } catch (error) {
      throw new Error(`Wallet payment failed: ${error.message}`);
    }
  }
  
  // Complete PayPal payment
  static async completePayPalPayment(orderId, payerId) {
    try {
      // Find payment by PayPal order ID
      const payment = await Payment.findOne({ paypalOrderId: orderId })
        .populate('trip customer driver');
        
      if (!payment) throw new Error('Payment not found');
      
      if (payment.status !== 'pending') {
        throw new Error('Payment is not in pending state');
      }
      
      // Capture the PayPal order
      const captureResult = await PayPalService.captureOrder(orderId);
      
      if (!captureResult.success) {
        throw new Error('Failed to capture PayPal payment');
      }
      
      // Update payment record
      payment.status = 'completed';
      payment.paypalPaymentId = captureResult.captureId;
      payment.paypalPayerId = payerId;
      payment.completedAt = new Date();
      payment.transactionFee = parseFloat(captureResult.amount.value) * 0.029 + 0.30; // PayPal fees
      payment.netAmount = parseFloat(captureResult.amount.value) - payment.transactionFee;
      
      await payment.save();
      
      // Update trip payment status
      await Trip.findByIdAndUpdate(payment.trip._id, {
        paymentStatus: 'completed'
      });
      
      // Add to driver earnings
      if (payment.driver) {
        const driver = await Driver.findById(payment.driver._id);
        driver.walletBalance += payment.trip.fare.driverEarning;
        await driver.save();
      }
      
      // Send confirmation emails
      await EmailService.sendPaymentConfirmation(
        payment.customer.email,
        payment.customer.name,
        payment.trip.tripId,
        payment.amount
      );
      
      // Notify via socket
      SocketService.emitToUser(payment.customer._id, 'payment_completed', {
        tripId: payment.trip.tripId,
        paymentId: payment.paymentId,
        amount: payment.amount,
        method: 'paypal'
      });
      
      return {
        success: true,
        paymentId: payment.paymentId,
        amount: payment.amount,
        message: 'Payment completed successfully'
      };
      
    } catch (error) {
      // Update payment status to failed
      await Payment.findOneAndUpdate(
        { paypalOrderId: orderId },
        { 
          status: 'failed', 
          failedAt: new Date() 
        }
      );
      
      throw new Error(`Payment completion failed: ${error.message}`);
    }
  }
  
  // Process refund
  static async processRefund(paymentId, refundAmount, reason = '') {
    try {
      const payment = await Payment.findOne({ paymentId })
        .populate('trip customer');
        
      if (!payment) throw new Error('Payment not found');
      
      if (payment.status !== 'completed') {
        throw new Error('Can only refund completed payments');
      }
      
      if (payment.refund && payment.refund.refundId) {
        throw new Error('Payment already refunded');
      }
      
      let refundResult;
      
      if (payment.paymentMethod === 'paypal') {
        refundResult = await PayPalService.refundPayment(
          payment.paypalPaymentId,
          refundAmount,
          'USD',
          reason
        );
        
        if (!refundResult.success) {
          throw new Error('PayPal refund failed');
        }
        
        payment.refund = {
          refundId: refundResult.refundId,
          amount: refundAmount,
          reason,
          refundedAt: new Date()
        };
        
      } else if (payment.paymentMethod === 'wallet') {
        // Add refund back to customer wallet
        const customer = await Customer.findById(payment.customer._id);
        customer.walletBalance += refundAmount;
        await customer.save();
        
        payment.refund = {
          refundId: `REF_${uuidv4().toUpperCase()}`,
          amount: refundAmount,
          reason,
          refundedAt: new Date()
        };
      }
      
      payment.status = 'refunded';
      await payment.save();
      
      // Send refund notification email
      await EmailService.sendRefundNotification(
        payment.customer.email,
        payment.customer.name,
        payment.trip.tripId,
        refundAmount,
        reason
      );
      
      return {
        success: true,
        refundId: payment.refund.refundId,
        amount: refundAmount,
        message: 'Refund processed successfully'
      };
      
    } catch (error) {
      throw new Error(`Refund processing failed: ${error.message}`);
    }
  }
  
  // Get payment history for user
  static async getPaymentHistory(userId, userType, page = 1, limit = 10) {
    try {
      const query = userType === 'customer' 
        ? { customer: userId }
        : { driver: userId };
      
      const payments = await Payment.find(query)
        .populate('trip', 'tripId pickup.address destination.address')
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);
      
      const total = await Payment.countDocuments(query);
      
      return {
        success: true,
        payments,
        totalPages: Math.ceil(total / limit),
        currentPage: page
      };
      
    } catch (error) {
      throw new Error(`Failed to get payment history: ${error.message}`);
    }
  }
}
