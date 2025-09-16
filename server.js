require('dotenv').config();

const express = require('express');
const cors = require('cors');
const Stripe = require('stripe');
const nodemailer = require('nodemailer');

const app = express();

// ====== CONFIG ======
const {
  PORT = 3000,
  HOST = '0.0.0.0',
  STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY,
  GMAIL_USER = process.env.GMAIL_USER,
  GMAIL_APP_PASSWORD = process.env.GMAIL_APP_PASSWORD,
  ALLOW_ORIGIN = '*',
} = process.env;

const stripe = Stripe(STRIPE_SECRET_KEY);

// ====== MIDDLEWARE ======
app.use(cors({
  origin: ALLOW_ORIGIN,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));

// ====== NODEMAILER TRANSPORT ======
const transporter = nodemailer.createTransport ({
  service: 'gmail',
  auth: {
    user: GMAIL_USER,
    pass: GMAIL_APP_PASSWORD,
  },
});

// Kiểm tra transporter khi khởi động
transporter.verify((err, success) => {
  if (err) {
    console.error('❌ Nodemailer verify failed:', err);
  } else {
    console.log('✅ Nodemailer ready:', success);
  }
});

// ====== HELPER FUNCTIONS ======
// Function to format number with Vietnamese thousand separator
function formatVNDAmount(amountInCents) {
  const amount = Number(amountInCents) / 100;
  return amount.toLocaleString('vi-VN');
}

// ====== EMAIL HELPERS ======
async function sendPaymentConfirmationEmail(userEmail, amountInCents, transactionId) {
  const formattedAmount = formatVNDAmount(amountInCents);

  console.log('📧 Preparing deposit confirmation email for:', userEmail);
  console.log('💰 Amount:', formattedAmount, 'VND');
  console.log('🔢 Transaction ID:', transactionId);

  const mailOptions = {
    from: `"Payment Server" <${GMAIL_USER}>`,
    to: userEmail,
    subject: 'Xác nhận nạp tiền thành công - Nạp tiền thẻ',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background-color: #4CAF50; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="margin: 0;">✅ Nạp tiền thành công!</h1>
        </div>
        <div style="background-color: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; border: 1px solid #ddd;">
          <h2 style="color: #333; margin-top: 0;">Chi tiết giao dịch</h2>
          <div style="background-color: white; padding: 20px; border-radius: 5px; margin: 20px 0;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee;"><strong>💰 Số tiền nạp:</strong></td>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee; text-align: right; color: #4CAF50; font-weight: bold; font-size: 18px;">${formattedAmount} VND</td>
              </tr>
              <tr>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee;"><strong>🔢 Mã giao dịch:</strong></td>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee; text-align: right; font-family: monospace;">${transactionId}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee;"><strong>⏰ Thời gian:</strong></td>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee; text-align: right;">${new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0;"><strong>📊 Trạng thái:</strong></td>
                <td style="padding: 10px 0; text-align: right; color: #4CAF50; font-weight: bold;">✅ Thành công</td>
              </tr>
            </table>
          </div>
          <div style="background-color: #e8f5e8; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #4CAF50;">
            <p style="margin: 0; color: #2e7d32; font-size: 16px;">
              <strong>🎉 Số tiền đã được nạp thành công vào thẻ của bạn!</strong>
            </p>
            <p style="margin: 10px 0 0 0; color: #2e7d32; font-size: 14px;">
              Bạn có thể sử dụng ngay bây giờ.
            </p>
          </div>
          <div style="background-color: #fff3cd; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #ffc107;">
            <p style="margin: 0; color: #856404; font-size: 14px;">
              <strong>💡 Lưu ý:</strong> Vui lòng lưu lại email này để đối chiếu giao dịch khi cần thiết.
            </p>
          </div>
          <p style="color: #666; font-size: 14px; line-height: 1.6; text-align: center; margin-top: 30px;">
            Cảm ơn bạn đã sử dụng dịch vụ của chúng tôi! 🙏<br>
            Nếu có bất kỳ thắc mắc nào, vui lòng liên hệ qua email này.
          </p>
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
            <p style="color: #999; font-size: 12px;">
              📧 Email này được gửi tự động, vui lòng không trả lời.<br>
              🕐 Gửi lúc: ${new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}
            </p>
          </div>
        </div>
      </div>
    `,
  };

  try {
    console.log('🚀 Sending deposit email...');
    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Deposit email sent successfully!');
    console.log('📧 Message ID:', info.messageId);
    console.log('📮 Sent to:', userEmail);
    console.log('📬 Response:', info.response);
    return { success: true, messageId: info.messageId, email: userEmail };
  } catch (error) {
    console.error('❌ Error sending deposit email:');
    console.error('   Error type:', error.name);
    console.error('   Error message:', error.message);
    console.error('   Error code:', error.code);
    if (error.response) {
      console.error('   SMTP Response:', error.response);
    }
    return { success: false, error: error.message };
  }
}

async function sendDeductionConfirmationEmail(userEmail, amountInCents, transactionId) {
  const formattedAmount = formatVNDAmount(amountInCents);

  console.log('📧 Preparing deduction confirmation email for:', userEmail);
  console.log('💰 Amount:', formattedAmount, 'VND');
  console.log('🔢 Transaction ID:', transactionId);

  const mailOptions = {
    from: `"Payment Server" <${GMAIL_USER}>`,
    to: userEmail,
    subject: 'Xác nhận thanh toán thành công - Trừ tiền thẻ',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background-color: #2196F3; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="margin: 0;">✅ Thanh toán thành công!</h1>
        </div>
        <div style="background-color: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; border: 1px solid #ddd;">
          <h2 style="color: #333; margin-top: 0;">Chi tiết giao dịch</h2>
          <div style="background-color: white; padding: 20px; border-radius: 5px; margin: 20px 0;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee;"><strong>💰 Số tiền thanh toán:</strong></td>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee; text-align: right; color: #2196F3; font-weight: bold; font-size: 18px;">${formattedAmount} VND</td>
              </tr>
              <tr>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee;"><strong>🔢 Mã giao dịch:</strong></td>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee; text-align: right; font-family: monospace;">${transactionId}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee;"><strong>⏰ Thời gian:</strong></td>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee; text-align: right;">${new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0;"><strong>📊 Trạng thái:</strong></td>
                <td style="padding: 10px 0; text-align: right; color: #2196F3; font-weight: bold;">✅ Thành công</td>
              </tr>
            </table>
          </div>
          <div style="background-color: #e3f2fd; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #2196F3;">
            <p style="margin: 0; color: #1565c0; font-size: 16px;">
              <strong>🎉 Thanh toán của bạn đã được xử lý thành công!</strong>
            </p>
            <p style="margin: 10px 0 0 0; color: #1565c0; font-size: 14px;">
              Số dư thẻ đã được cập nhật.
            </p>
          </div>
          <div style="background-color: #fff3cd; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #ffc107;">
            <p style="margin: 0; color: #856404; font-size: 14px;">
              <strong>💡 Lưu ý:</strong> Vui lòng lưu lại email này để đối chiếu giao dịch khi cần thiết.
            </p>
          </div>
          <p style="color: #666; font-size: 14px; line-height: 1.6; text-align: center; margin-top: 30px;">
            Cảm ơn bạn đã sử dụng dịch vụ của chúng tôi! 🙏<br>
            Nếu có bất kỳ thắc mắc nào, vui lòng liên hệ qua email này.
          </p>
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
            <p style="color: #999; font-size: 12px;">
              📧 Email này được gửi tự động, vui lòng không trả lời.<br>
              🕐 Gửi lúc: ${new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}
            </p>
          </div>
        </div>
      </div>
    `,
  };

  try {
    console.log('🚀 Sending deduction email...');
    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Deduction email sent successfully!');
    console.log('📧 Message ID:', info.messageId);
    console.log('📮 Sent to:', userEmail);
    console.log('📬 Response:', info.response);
    return { success: true, messageId: info.messageId, email: userEmail };
  } catch (error) {
    console.error('❌ Error sending deduction email:');
    console.error('   Error type:', error.name);
    console.error('   Error message:', error.message);
    console.error('   Error code:', error.code);
    if (error.response) {
      console.error('   SMTP Response:', error.response);
    }
    return { success: false, error: error.message };
  }
}

// ====== ROUTES ======

// Health check endpoint
app.get('/', (req, res) => {
  res.json({ 
    ok: true, 
    service: 'Payment & Email Server', 
    version: '2.1.1',
    time: new Date().toISOString(),
    timezone: 'Asia/Ho_Chi_Minh'
  });
});

// Handle favicon requests to avoid 404 logs
app.get('/favicon.ico', (req, res) => {
  res.status(204).send();
});

// List all available endpoints
app.get('/endpoints', (req, res) => {
  const routes = [];
  app._router.stack.forEach((middleware) => {
    if (middleware.route) {
      const methods = Object.keys(middleware.route.methods).join(', ').toUpperCase();
      routes.push({
        method: methods,
        path: middleware.route.path,
        description: getRouteDescription(middleware.route.path)
      });
    }
  });
  res.json({
    message: 'Available API endpoints',
    server: 'Payment & Email Server v2.1.1',
    routes: routes,
    note: 'POST endpoints require JSON body with appropriate parameters'
  });
});

function getRouteDescription(path) {
  const descriptions = {
    '/': 'Health check',
    '/favicon.ico': 'Browser icon request',
    '/endpoints': 'List all API endpoints',
    '/create-payment-intent': 'Create Stripe PaymentIntent',
    '/test-create-payment': 'Test payment intent creation (GET)',
    '/check-payment-status': 'Check PaymentIntent status',
    '/send-confirmation-email': 'Send deposit confirmation email',
    '/send-deduction-confirmation': 'Send deduction confirmation email',
    '/send-payment-confirmation': 'Send deposit confirmation email (alias)',
    '/test-email': 'Test email functionality',
    '/test-email-get': 'Test email via browser (GET)'
  };
  return descriptions[path] || 'API endpoint';
}

// Create Payment Intent (MAIN ENDPOINT)
app.post('/create-payment-intent', async (req, res) => {
  try {
    const { amount, currency  } = req.body;
    
    console.log('💳 Creating PaymentIntent:', { amount, currency });
    
    // Enhanced validation
    if (!amount || Number(amount) < 50) {
      return res.status(400).json({ 
        error: 'Amount must be at least 50 cents',
        received: amount,
        minimum: 50
      });
    }

    const amountInt = Number.parseInt(amount, 10);
    if (Number.isNaN(amountInt)) {
      return res.status(400).json({ 
        error: 'Amount must be a valid integer',
        received: amount
      });
    }

    // Create PaymentIntent with better configuration
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountInt,
      currency: currency.toLowerCase(),
      payment_method_types: ['card'],
      confirmation_method: 'automatic',
      capture_method: 'automatic',
      metadata: {
        created_at: new Date().toISOString(),
        source: 'mobile_app',
        server_version: '2.1.1'
      },
    });

    console.log('✅ PaymentIntent created:', {
      id: paymentIntent.id,
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
      status: paymentIntent.status
    });

    // Return ALL required fields including paymentIntentId
    res.json({ 
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
      status: paymentIntent.status
    });
    
  } catch (error) {
    console.error('❌ /create-payment-intent error:', error);
    
    // Handle different Stripe error types
    if (error.type === 'StripeCardError') {
      return res.status(400).json({ 
        error: 'Card error: ' + error.message,
        code: error.code,
        type: error.type
      });
    } else if (error.type === 'StripeInvalidRequestError') {
      return res.status(400).json({ 
        error: 'Invalid request: ' + error.message,
        code: error.code,
        type: error.type
      });
    }
    
    res.status(500).json({ 
      error: error.message,
      type: 'server_error'
    });
  }
});

// Test create payment intent via browser (GET)
app.get('/test-create-payment', async (req, res) => {
  try {
    console.log('🧪 Browser test payment intent creation');
    
    const testAmount = 1000; // $10.00 in cents
    const testCurrency = 'usd';
    
    console.log('💳 Creating test PaymentIntent:', { amount: testAmount, currency: testCurrency });
    
    const paymentIntent = await stripe.paymentIntents.create({
      amount: testAmount,
      currency: testCurrency,
      payment_method_types: ['card'],
      confirmation_method: 'automatic',
      capture_method: 'automatic',
      metadata: {
        created_at: new Date().toISOString(),
        source: 'browser_test',
        server_version: '2.1.1'
      },
    });

    console.log('✅ Test PaymentIntent created:', {
      id: paymentIntent.id,
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
      status: paymentIntent.status
    });

    res.json({
      message: 'Test payment intent created successfully',
      testMode: true,
      method: 'GET',
      paymentIntent: {
        id: paymentIntent.id,
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
        amount: paymentIntent.amount,
        currency: paymentIntent.currency,
        status: paymentIntent.status
      },
      timestamp: new Date().toISOString(),
      note: 'This is a test payment intent - you can use the clientSecret to test payments'
    });
    
  } catch (error) {
    console.error('❌ /test-create-payment error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message,
      testMode: true,
      method: 'GET'
    });
  }
});

// Check Payment Status
app.post('/check-payment-status', async (req, res) => {
  try {
    const { paymentIntentId } = req.body;
    
    if (!paymentIntentId) {
      return res.status(400).json({ error: 'Missing paymentIntentId' });
    }
    
    console.log('🔍 Checking payment status for:', paymentIntentId);
    
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    
    console.log('📊 Payment status:', {
      id: paymentIntent.id,
      status: paymentIntent.status,
      amount: paymentIntent.amount
    });
    
    res.json({
      id: paymentIntent.id,
      status: paymentIntent.status,
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
      created: paymentIntent.created,
      last_payment_error: paymentIntent.last_payment_error
    });
    
  } catch (error) {
    console.error('❌ /check-payment-status error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Send deposit confirmation email (main endpoint for deposit)
app.post('/send-confirmation-email', async (req, res) => {
  console.log('📨 /send-confirmation-email called with:', req.body);
  
  try {
    const { userEmail, amount, transactionId } = req.body;
    
    // Validation
    if (!userEmail || !amount || !transactionId) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required fields',
        required: ['userEmail', 'amount', 'transactionId'],
        received: { userEmail: !!userEmail, amount: !!amount, transactionId: !!transactionId }
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(userEmail)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid email format',
        email: userEmail
      });
    }

    // Validate amount
    const amountInt = Number.parseInt(amount, 10);
    if (Number.isNaN(amountInt) || amountInt <= 0) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid amount',
        amount: amount
      });
    }

    console.log('📧 Sending deposit confirmation email to:', userEmail, 'for formatted amount:', formatVNDAmount(amountInt), 'VND');

    const result = await sendPaymentConfirmationEmail(userEmail, amountInt, transactionId);
    
    if (result.success) {
      console.log('✅ Deposit email sent successfully');
      return res.json(result);
    } else {
      console.error('❌ Failed to send deposit email:', result.error);
      return res.status(500).json(result);
    }
    
  } catch (error) {
    console.error('❌ /send-confirmation-email error:', error);
    return res.status(500).json({ 
      success: false, 
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// New endpoint for deduction confirmation
app.post('/send-deduction-confirmation', async (req, res) => {
  console.log('📨 /send-deduction-confirmation called with:', req.body);
  
  try {
    const { userEmail, amount, transactionId } = req.body;
    
    // Validation
    if (!userEmail || !amount || !transactionId) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required fields',
        required: ['userEmail', 'amount', 'transactionId'],
        received: { userEmail: !!userEmail, amount: !!amount, transactionId: !!transactionId }
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(userEmail)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid email format',
        email: userEmail
      });
    }

    // Validate amount
    const amountInt = Number.parseInt(amount, 10);
    if (Number.isNaN(amountInt) || amountInt <= 0) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid amount',
        amount: amount
      });
    }

    console.log('📧 Sending deduction confirmation email to:', userEmail, 'for formatted amount:', formatVNDAmount(amountInt), 'VND');

    const result = await sendDeductionConfirmationEmail(userEmail, amountInt, transactionId);
    
    if (result.success) {
      console.log('✅ Deduction email sent successfully');
      return res.json(result);
    } else {
      console.error('❌ Failed to send deduction email:', result.error);
      return res.status(500).json(result);
    }
    
  } catch (error) {
    console.error('❌ /send-deduction-confirmation error:', error);
    return res.status(500).json({ 
      success: false, 
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Alias endpoint for send deposit confirmation email
app.post('/send-payment-confirmation', async (req, res) => {
  console.log('📨 /send-payment-confirmation (alias) called');
  
  try {
    const { userEmail, amount, transactionId } = req.body;
    
    if (!userEmail || !amount || !transactionId) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required fields',
        required: ['userEmail', 'amount', 'transactionId'],
        received: { userEmail: !!userEmail, amount: !!amount, transactionId: !!transactionId }
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(userEmail)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid email format',
        email: userEmail
      });
    }

    const amountInt = Number.parseInt(amount, 10);
    if (Number.isNaN(amountInt) || amountInt <= 0) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid amount',
        amount: amount
      });
    }

    console.log('📧 Sending deposit confirmation email to:', userEmail, 'for formatted amount:', formatVNDAmount(amountInt), 'VND');

    const result = await sendPaymentConfirmationEmail(userEmail, amountInt, transactionId);
    
    if (result.success) {
      console.log('✅ Deposit email sent successfully');
      return res.json(result);
    } else {
      console.error('❌ Failed to send deposit email:', result.error);
      return res.status(500).json(result);
    }
    
  } catch (error) {
    console.error('❌ /send-payment-confirmation error:', error);
    return res.status(500).json({ 
      success: false, 
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Test email (POST)
app.post('/test-email', async (req, res) => {
  try {
    const testEmail = req.body?.email || GMAIL_USER;
    console.log('🧪 Testing email to:', testEmail);
    
    const result = await sendPaymentConfirmationEmail(
      testEmail,
      50000000, // 500.000 VND
      'TEST_' + Date.now()
    );
    
    res.json({
      ...result,
      testMode: true,
      testAmount: '500.000 VND',
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('❌ /test-email error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message,
      testMode: true
    });
  }
});

// Test email via browser (GET)
app.get('/test-email-get', async (req, res) => {
  try {
    console.log('🧪 Browser test email request');
    
    const result = await sendPaymentConfirmationEmail(
      GMAIL_USER,
      100000, // 10.000 VND
      'BROWSER_TEST_' + Date.now()
    );
    
    res.json({
      message: 'Test email function executed',
      ...result,
      testMode: true,
      method: 'GET',
      testAmount: '10.000 VND',
      timestamp: new Date().toISOString(),
      note: 'Check your email inbox!'
    });
    
  } catch (error) {
    console.error('❌ /test-email-get error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message,
      testMode: true,
      method: 'GET'
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('💥 Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: err.message,
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use((req, res) => {
  console.log('❓ 404 - Route not found:', req.method, req.path);
  res.status(404).json({
    error: 'Route not found',
    method: req.method,
    path: req.path,
    message: `${req.method} ${req.path} is not a valid endpoint`,
    availableEndpoints: '/endpoints'
  });
});

// ====== START SERVER ======
app.listen(PORT, HOST, () => {
  console.log('OK!');
});