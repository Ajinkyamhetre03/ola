// services/paypalService.js
import paypal from '@paypal/checkout-server-sdk';
import { v4 as uuidv4 } from 'uuid';

export class PayPalService {
  static client = null;
  static isMockMode = false;
  
  static initialize() {
    // Check if we have valid PayPal credentials
    const clientId = process.env.PAYPAL_CLIENT_ID;
    const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
    
    if (!clientId || !clientSecret || clientId === clientSecret) {
      console.warn('PayPal credentials not properly configured. Running in mock mode.');
      this.isMockMode = true;
      return;
    }
    
    try {
      const environment = process.env.NODE_ENV === 'production' 
        ? new paypal.core.LiveEnvironment(clientId, clientSecret)
        : new paypal.core.SandboxEnvironment(clientId, clientSecret);
      
      this.client = new paypal.core.PayPalHttpClient(environment);
      this.isMockMode = false;
      console.log('PayPal client initialized successfully');
    } catch (error) {
      console.error('Failed to initialize PayPal client:', error.message);
      this.isMockMode = true;
    }
  }
  
  // Create PayPal order
  static async createOrder(amount, currency = 'USD', tripId, description = 'Ride Payment') {
    try {
      // Mock mode for testing
      if (this.isMockMode) {
        return this.createMockOrder(amount, currency, tripId, description);
      }

      if (!this.client) {
        throw new Error('PayPal client not initialized');
      }

      const request = new paypal.orders.OrdersCreateRequest();
      request.requestBody({
        intent: 'CAPTURE',
        purchase_units: [{
          reference_id: tripId,
          amount: {
            currency_code: currency,
            value: amount.toFixed(2)
          },
          description: description
        }],
        application_context: {
          brand_name: 'RideShare App',
          landing_page: 'NO_PREFERENCE',
          user_action: 'PAY_NOW',
          return_url: `${process.env.FRONTEND_URL}/payment/success`,
          cancel_url: `${process.env.FRONTEND_URL}/payment/cancel`
        }
      });

      const response = await this.client.execute(request);
      
      const approvalUrl = response.result.links.find(link => link.rel === 'approve');
      
      return {
        success: true,
        orderId: response.result.id,
        approvalUrl: approvalUrl ? approvalUrl.href : null,
        order: response.result
      };
      
    } catch (error) {
      console.error('PayPal create order error:', error);
      throw new Error(`Failed to create PayPal order: ${error.message}`);
    }
  }
  
  // Mock order creation for testing
  static createMockOrder(amount, currency, tripId, description) {
    const mockOrderId = `MOCK_${uuidv4().replace(/-/g, '').toUpperCase()}`;
    
    return {
      success: true,
      orderId: mockOrderId,
      approvalUrl: `${process.env.FRONTEND_URL}/payment/mock-approval?orderId=${mockOrderId}&amount=${amount}`,
      order: {
        id: mockOrderId,
        status: 'CREATED',
        intent: 'CAPTURE',
        purchase_units: [{
          reference_id: tripId,
          amount: {
            currency_code: currency,
            value: amount.toFixed(2)
          },
          description: description
        }]
      }
    };
  }
  
  // Capture PayPal order
  static async captureOrder(orderId) {
    try {
      // Mock mode for testing
      if (this.isMockMode || orderId.startsWith('MOCK_')) {
        return this.captureMockOrder(orderId);
      }

      if (!this.client) {
        throw new Error('PayPal client not initialized');
      }

      const request = new paypal.orders.OrdersCaptureRequest(orderId);
      request.requestBody({});
      
      const response = await this.client.execute(request);
      
      const capture = response.result.purchase_units[0].payments.captures[0];
      
      return {
        success: true,
        captureId: capture.id,
        status: response.result.status,
        amount: capture.amount,
        capture: response.result
      };
      
    } catch (error) {
      console.error('PayPal capture order error:', error);
      throw new Error(`Failed to capture PayPal order: ${error.message}`);
    }
  }
  
  // Mock order capture for testing
  static captureMockOrder(orderId) {
    const mockCaptureId = `MOCK_CAPTURE_${uuidv4().replace(/-/g, '').toUpperCase()}`;
    
    return {
      success: true,
      captureId: mockCaptureId,
      status: 'COMPLETED',
      amount: {
        currency_code: 'USD',
        value: '50.00'
      },
      capture: {
        id: mockCaptureId,
        status: 'COMPLETED',
        amount: {
          currency_code: 'USD',
          value: '50.00'
        }
      }
    };
  }
  
  // Refund payment
  static async refundPayment(captureId, amount, currency = 'USD', reason = '') {
    try {
      // Mock mode for testing
      if (this.isMockMode || captureId.startsWith('MOCK_')) {
        return this.refundMockPayment(captureId, amount, currency, reason);
      }

      if (!this.client) {
        throw new Error('PayPal client not initialized');
      }

      const request = new paypal.payments.CapturesRefundRequest(captureId);
      request.requestBody({
        amount: {
          value: amount.toFixed(2),
          currency_code: currency
        },
        note_to_payer: reason || 'Ride cancellation refund'
      });
      
      const response = await this.client.execute(request);
      
      return {
        success: true,
        refundId: response.result.id,
        status: response.result.status,
        amount: response.result.amount,
        refund: response.result
      };
      
    } catch (error) {
      console.error('PayPal refund error:', error);
      throw new Error(`Failed to process PayPal refund: ${error.message}`);
    }
  }
  
  // Mock refund for testing
  static refundMockPayment(captureId, amount, currency, reason) {
    const mockRefundId = `MOCK_REFUND_${uuidv4().replace(/-/g, '').toUpperCase()}`;
    
    return {
      success: true,
      refundId: mockRefundId,
      status: 'COMPLETED',
      amount: {
        currency_code: currency,
        value: amount.toFixed(2)
      },
      refund: {
        id: mockRefundId,
        status: 'COMPLETED',
        amount: {
          currency_code: currency,
          value: amount.toFixed(2)
        }
      }
    };
  }
}