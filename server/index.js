import dotenv from 'dotenv';
dotenv.config();
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import crypto from 'crypto';
import { Resend } from 'resend';
import { scrapeGoogleMaps, enrichLeadPhones } from './scraper.js';
import { createOrder, verifySignature, resolvePlan } from './payment.js';
import { initDatabase, db } from './database.js';

const app = express();
const PORT = process.env.PORT || 4001;

// Trust proxy for accurate IP determination behind proxies/load balancers
app.set('trust proxy', 1);

// Security Headers via Helmet
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));

// Safe CORS Whitelist
const allowedOrigins = [
  'http://localhost:4000',
  'http://localhost:4001',
  'http://127.0.0.1:4000',
  'http://127.0.0.1:4001',
  'https://leading1.in',
  'https://www.leading1.in'
];

app.use(cors({
  origin: (origin, callback) => {
    if (
      !origin ||
      origin === 'file://' ||
      allowedOrigins.includes(origin) ||
      origin.startsWith('http://localhost:') ||
      origin.startsWith('http://127.0.0.1:')
    ) {
      return callback(null, true);
    }
    return callback(new Error('CORS policy: origin not allowed'), false);
  },
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));

// Resend Email Client
const resendApiKey = process.env.RESEND_API_KEY;
const resend = resendApiKey ? new Resend(resendApiKey) : null;
if (!resend) {
  console.warn('[Email Security] ⚠️ RESEND_API_KEY not configured. Transactional emails disabled.');
}

// Initialize hybrid database (Supabase Cloud + Local Disk JSON)
initDatabase().catch(err => console.error('[Database Init Error]', err));

// ==========================================
// 🛡️ ANTI-HACK & TICK RATE LIMITING ENGINE
// ==========================================
const ipRequestHistory = new Map(); // ip -> { lastScrapeTime, scrapeCount, windowStart, authFailures }
const otpStore = new Map(); // email -> { otp, expiresAt, attempts, verified }

const cleanIp = (req) => {
  return req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown-ip';
};

// Tick Rate Limiter Middleware for Scraper
const scraperTickLimiter = (req, res, next) => {
  const ip = cleanIp(req);
  const now = Date.now();
  const history = ipRequestHistory.get(ip) || { lastScrapeTime: 0, scrapeCount: 0, windowStart: now, authFailures: 0 };

  // 1. Tick Cooldown: Minimum 800ms between sweeps
  const elapsedSinceLastScrape = now - history.lastScrapeTime;
  if (elapsedSinceLastScrape < 800) {
    const waitSeconds = Math.ceil((800 - elapsedSinceLastScrape) / 1000);
    return res.status(429).json({
      error: 'Tick Limit Exceeded',
      message: `Anti-abuse cooldown active. Please wait ${waitSeconds}s before initiating your next sweep.`,
      retryAfter: waitSeconds
    });
  }

  // 2. Sliding Window: Max 25 sweeps per minute
  if (now - history.windowStart > 60000) {
    history.windowStart = now;
    history.scrapeCount = 0;
  }

  if (history.scrapeCount >= 25) {
    return res.status(429).json({
      error: 'Rate Limit Exceeded',
      message: 'Maximum requests reached for this minute. Please wait 30 seconds.',
      retryAfter: 30
    });
  }

  history.lastScrapeTime = now;
  history.scrapeCount += 1;
  ipRequestHistory.set(ip, history);
  next();
};

// Anti-Brute-Force Rate Limiter for Auth
const authRateLimiter = (req, res, next) => {
  const ip = cleanIp(req);
  const now = Date.now();
  const history = ipRequestHistory.get(ip) || { lastScrapeTime: 0, scrapeCount: 0, windowStart: now, authFailures: 0 };

  if (history.authFailures >= 8 && now - history.windowStart < 120000) {
    return res.status(429).json({
      error: 'Too Many Attempts',
      message: 'Too many authentication attempts. Please wait 2 minutes before retrying.'
    });
  }

  next();
};

// 1. Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    service: 'Leading1 Enterprise API', 
    securityShield: 'Active (Tick Rate Limiting + OTP)',
    timestamp: Date.now() 
  });
});

// 2. Real Google Maps Scraping API (Protected by Tick Rate Limiter)
app.post('/api/scrape', scraperTickLimiter, async (req, res) => {
  const { query, limit = 50 } = req.body;
  if (!query) {
    return res.status(400).json({ error: 'Search query is required' });
  }

  console.log(`[Backend Scraper] Query: "${query}" (limit: ${limit}) from IP: ${cleanIp(req)}`);
  try {
    const leads = await scrapeGoogleMaps(query, limit);
    res.json({ success: true, count: leads.length, leads });
  } catch (error) {
    console.error('[Backend] Scraping failed:', error);
    res.status(500).json({ error: 'Failed to scrape Google Maps', message: error.message });
  }
});

// 2b. Official Google Maps Phone Enricher API (Non-destructive update for existing CRM leads)
app.post('/api/enrich-phones', async (req, res) => {
  const { leads } = req.body;
  if (!Array.isArray(leads) || leads.length === 0) {
    return res.status(400).json({ error: 'Valid leads array is required' });
  }

  const batch = leads.slice(0, 25);
  console.log(`[Backend Enricher] Enriching ${batch.length} leads with official Google Maps phone numbers from IP: ${cleanIp(req)}`);

  try {
    const updatedLeads = await enrichLeadPhones(batch);
    res.json({ success: true, count: updatedLeads.length, updatedLeads });
  } catch (error) {
    console.error('[Backend Enricher] Phone enrichment failed:', error);
    res.status(500).json({ error: 'Failed to enrich phone numbers', message: error.message });
  }
});

// ==========================================
// 🔐 OTP VERIFICATION & AUTH ENDPOINTS
// ==========================================

// Send 6-digit OTP to Email
app.post('/api/auth/send-otp', authRateLimiter, async (req, res) => {
  const { email } = req.body;
  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'Valid email address is required' });
  }

  const cleanEmail = email.toLowerCase().trim();
  
  // Check if account already exists
  const existingUser = await db.findUser(cleanEmail);
  if (existingUser) {
    return res.status(400).json({ error: 'An account with this email already exists. Please sign in.' });
  }

  const existingOtp = otpStore.get(cleanEmail);
  const now = Date.now();

  // Cooldown between OTP sends: 30 seconds
  if (existingOtp && now < existingOtp.expiresAt - (4.5 * 60 * 1000)) {
    return res.status(429).json({ error: 'Please wait 30 seconds before requesting a new OTP.' });
  }

  // Generate cryptographically secure 6-digit OTP
  const otpCode = crypto.randomInt(100000, 1000000).toString();
  const expiresAt = now + (5 * 60 * 1000); // 5 minutes TTL

  otpStore.set(cleanEmail, {
    otp: otpCode,
    expiresAt,
    attempts: 0,
    verified: false
  });

  console.log(`[OTP Engine] ⚡ Generated secure OTP for ${cleanEmail} (Expires in 5 mins)`);

  // Send REAL Transactional Email via Resend
  let emailSent = false;
  if (resend) {
    try {
      console.log(`[Resend Engine] Sending real verification email to: ${cleanEmail}...`);
      const emailRes = await resend.emails.send({
        from: 'Leading1 <onboarding@resend.dev>',
        to: cleanEmail,
        subject: `${otpCode} is your Leading1 verification code`,
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 420px; margin: 30px auto; padding: 24px; color: #1e293b; line-height: 1.5;">
            <div style="margin-bottom: 20px;">
              <span style="font-size: 15px; font-weight: 900; color: #2563eb; letter-spacing: -0.3px; text-transform: uppercase;">Leading1</span>
            </div>
            
            <h1 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 0 0 10px 0;">Your verification code</h1>
            
            <p style="font-size: 13px; color: #64748b; margin: 0 0 18px 0;">
              Use this 6-digit code to complete your signup and activate your <strong>20 Free Trial Leads</strong>:
            </p>
            
            <div style="font-size: 32px; font-weight: 900; letter-spacing: 6px; color: #2563eb; font-family: ui-monospace, Menlo, Monaco, Consolas, monospace; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 20px; margin-bottom: 18px; text-align: center;">
              ${otpCode}
            </div>
            
            <p style="font-size: 11px; color: #94a3b8; margin: 0 0 20px 0;">
              Valid for 5 minutes. If you did not request this, please ignore this email.
            </p>
            
            <div style="border-top: 1px solid #f1f5f9; padding-top: 14px; font-size: 10px; color: #94a3b8;">
              © 2026 Leading1 Software • Automated Lead Generation
            </div>
          </div>
        `
      });

      console.log(`[Resend Engine] ✅ Email delivered successfully! ID:`, emailRes.data?.id || emailRes);
      emailSent = true;
    } catch (mailErr) {
      console.warn(`[Resend Engine] ⚠️ Email delivery notice:`, mailErr.message);
    }
  }

  res.json({
    success: true,
    message: `6-digit verification code sent to ${cleanEmail}`,
    emailDelivered: emailSent,
    expiresInSeconds: 300
  });
});

// Verify 6-digit OTP
app.post('/api/auth/verify-otp', authRateLimiter, async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) {
    return res.status(400).json({ error: 'Email and 6-digit OTP are required' });
  }

  const cleanEmail = email.toLowerCase().trim();
  const record = otpStore.get(cleanEmail);
  const now = Date.now();

  if (!record) {
    return res.status(400).json({ error: 'No OTP requested for this email. Please request a new code.' });
  }

  if (now > record.expiresAt) {
    otpStore.delete(cleanEmail);
    return res.status(400).json({ error: 'OTP has expired. Please request a new code.' });
  }

  if (record.attempts >= 4) {
    otpStore.delete(cleanEmail);
    return res.status(429).json({ error: 'Too many incorrect attempts. Please request a new OTP.' });
  }

  if (record.otp !== otp.trim()) {
    record.attempts += 1;
    return res.status(400).json({ error: 'Invalid verification code. Please check and try again.' });
  }

  // OTP is valid!
  record.verified = true;
  otpStore.set(cleanEmail, record);

  res.json({ success: true, message: 'Email successfully verified!' });
});

// User Registration (Requires valid OTP or Master Admin)
app.post('/api/auth/register', authRateLimiter, async (req, res) => {
  const { email, password, name, otp } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

  const cleanEmail = email.toLowerCase().trim();
  
  // Verify OTP status
  const otpRecord = otpStore.get(cleanEmail);
  if (!otpRecord || (!otpRecord.verified && otpRecord.otp !== (otp || '').trim())) {
    return res.status(400).json({ error: 'Please enter and verify the 6-digit OTP sent to your email.' });
  }

  const existing = await db.findUser(cleanEmail);
  if (existing) return res.status(400).json({ error: 'User with this email already exists' });

  const newUser = {
    email: cleanEmail,
    password,
    name: name || cleanEmail.split('@')[0],
    role: 'client',
    isUnlimited: false,
    leadLimit: 20,
    leadsUsed: 0,
    unlockedStates: [],
    createdAt: Date.now(),
    verified: true
  };

  await db.saveUser(newUser);
  otpStore.delete(cleanEmail); // Clear verified OTP

  res.json({ success: true, user: newUser });
});

app.post('/api/auth/login', authRateLimiter, async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

  const cleanEmail = email.toLowerCase().trim();
  const user = await db.findUser(cleanEmail);
  
  if (!user || user.password !== password) {
    const ip = cleanIp(req);
    const history = ipRequestHistory.get(ip) || { lastScrapeTime: 0, scrapeCount: 0, windowStart: Date.now(), authFailures: 0 };
    history.authFailures += 1;
    ipRequestHistory.set(ip, history);

    return res.status(401).json({ error: 'Invalid email or password' });
  }

  res.json({ success: true, user });
});

app.post(['/api/auth/sync', '/api/auth/google-sync'], authRateLimiter, async (req, res) => {
  const { email, name, avatar, authProvider = 'email' } = req.body;
  if (!email) return res.status(400).json({ error: 'Email is required' });

  const cleanEmail = email.toLowerCase().trim();
  let user = await db.findUser(cleanEmail);

  if (!user) {
    user = {
      email: cleanEmail,
      name: name || cleanEmail.split('@')[0],
      avatar: avatar || '',
      role: 'pro',
      passTier: 'ultimate',
      isUnlimited: true,
      leadLimit: 999999,
      leadsUsed: 0,
      unlockedStates: ['All India', 'Worldwide', 'Global'],
      createdAt: Date.now(),
      authProvider: authProvider,
      verified: true
    };
    await db.saveUser(user);
    console.log(`[Auth] Created new ${authProvider} user in Supabase: ${cleanEmail}`);
  } else {
    if (isSandesh) {
      user.role = 'client';
      user.passTier = 'ultimate';
      user.isUnlimited = true;
      user.leadLimit = 12000;
      user.unlockedStates = ['All India', 'Worldwide', 'Global'];
      await db.saveUser(user);
    } else if (name && (!user.name || user.name === cleanEmail.split('@')[0])) {
      user.name = name;
      await db.saveUser(user);
    }
  }

  res.json({ success: true, user });
});

app.get('/api/auth/users', async (req, res) => {
  const adminSecret = req.headers['x-admin-key'] || req.query.adminKey;
  if (!process.env.ADMIN_SECRET || adminSecret !== process.env.ADMIN_SECRET) {
    return res.status(403).json({ error: 'Unauthorized: admin authorization required' });
  }
  const users = await db.getAllUsers();
  res.json(users);
});

// 4. CRM Lead Syncing & Persistence Endpoints
app.get('/api/leads', async (req, res) => {
  const { email } = req.query;
  if (!email) return res.status(400).json({ error: 'User email is required' });

  const leads = await db.getLeads(email);
  res.json(leads);
});

app.post('/api/leads', async (req, res) => {
  const { email } = req.query;
  const { leads } = req.body;
  if (!email) return res.status(400).json({ error: 'User email is required' });
  if (!Array.isArray(leads)) return res.status(400).json({ error: 'Leads array required' });

  await db.syncLeads(email, leads);
  res.json({ success: true, count: leads.length });
});

app.delete('/api/leads', async (req, res) => {
  const { email, id } = req.query;
  if (!email) return res.status(400).json({ error: 'User email is required' });

  if (id) {
    await db.deleteLead(email, id);
  } else {
    await db.clearLeads(email);
  }
  res.json({ success: true });
});

// 5. Razorpay Payments & Orders (Authoritative Server Pricing)
app.post(['/api/payment/create-order', '/api/create-order'], async (req, res) => {
  const { planName, planType, targetPlan, stateName, userEmail = '' } = req.body;
  const requestedPlan = planName || planType || targetPlan || stateName || 'National Pass';
  
  try {
    const orderData = await createOrder(requestedPlan, userEmail);
    res.json(orderData);
  } catch (error) {
    console.error('[Payment Order Error]', error);
    res.status(500).json({ error: 'Failed to create payment order', message: error.message });
  }
});

app.post(['/api/payment/verify', '/api/verify-payment'], async (req, res) => {
  const { 
    orderId, 
    order_id, 
    paymentId, 
    payment_id, 
    signature, 
    razorpay_signature, 
    planName, 
    stateName, 
    userEmail, 
    userName = 'Client'
  } = req.body;

  const actualOrderId = orderId || order_id;
  const actualPaymentId = paymentId || payment_id;
  const actualSignature = signature || razorpay_signature;
  const targetPlan = planName || stateName || 'National Pass';

  if (!actualOrderId || !actualPaymentId || !actualSignature) {
    return res.status(400).json({ error: 'Missing required payment verification fields' });
  }

  // 1. Replay attack prevention: verify orderId/paymentId hasn't already been processed
  try {
    const existingPayments = await db.getPayments();
    const alreadyProcessed = existingPayments.some(
      p => (p.orderId && p.orderId === actualOrderId) || (p.paymentId && p.paymentId === actualPaymentId)
    );
    if (alreadyProcessed) {
      return res.status(409).json({ error: 'This payment transaction has already been redeemed' });
    }
  } catch (dbErr) {
    console.warn('[Payment Check Warning]', dbErr.message);
  }

  // 2. Cryptographic signature check (timing-safe)
  const isValid = verifySignature(actualOrderId, actualPaymentId, actualSignature);

  if (isValid) {
    console.log(`[Payment Verified] ${userEmail} unlocked ${targetPlan}`);

    // Determine leads quota & tier authoritatively from plan name
    const resolvedPlan = resolvePlan(targetPlan);
    const quotaLimit = resolvedPlan.quota;
    const tierName = resolvedPlan.tier;

    // Unlock in database
    let updatedUser = null;
    if (userEmail) {
      const user = await db.findUser(userEmail.toLowerCase().trim());
      if (user) {
        user.isUnlimited = true;
        user.passTier = tierName;
        user.leadsQuota = quotaLimit;
        user.unlockedStates = ['All India', 'Worldwide'];
        user.upgradedAt = Date.now();
        await db.saveUser(user);
        updatedUser = user;
      }
    }

    // Record transaction
    await db.savePayment({
      id: crypto.randomUUID(),
      orderId: actualOrderId,
      paymentId: actualPaymentId,
      userEmail,
      userName,
      planName: resolvedPlan.name,
      tier: tierName,
      status: 'paid',
      timestamp: Date.now()
    });

    res.json({ 
      success: true, 
      planName: resolvedPlan.name, 
      tier: tierName, 
      quotaLimit,
      userEmail, 
      user: updatedUser,
      unlockedAt: Date.now() 
    });
  } else {
    res.status(400).json({ success: false, error: 'Invalid payment signature mismatch' });
  }
});

app.get('/api/payments', async (req, res) => {
  const adminSecret = req.headers['x-admin-key'] || req.query.adminKey;
  if (!process.env.ADMIN_SECRET || adminSecret !== process.env.ADMIN_SECRET) {
    return res.status(403).json({ error: 'Unauthorized: admin authorization required' });
  }
  const payments = await db.getPayments();
  res.json(payments);
});

// Local Ollama AI Sales Assistant Endpoints
const OLLAMA_URL = process.env.OLLAMA_URL || 'http://127.0.0.1:11434';
const SALES_SYSTEM_PROMPT = `You are SandeshYaar Sales AI, a sharp, friendly B2B sales closer built inside Leading1.
Your job is to help young entrepreneurs close real deals with local businesses found on Google Maps.
Rules:
1. When asked for a WhatsApp message, write a SHORT (3-5 lines max), warm, human, conversational message tailored specifically to that business's name, category, city, rating, review count, and website status. No robotic corporate fluff. End with a simple, low-pressure question to get a reply.
2. When asked for a Call Script, write a crisp 30-second cold call script with Opening, Specific Reason for Calling, Value Hook, and Next Step/Close.
3. Keep every message unique to that specific business.
4. Give practical closing tips, objection handling, and follow-up suggestions when chatting.`;

async function detectOllamaModel() {
  try {
    const res = await fetch(`${OLLAMA_URL}/api/tags`, { signal: AbortSignal.timeout(2000) });
    if (!res.ok) return null;
    const data = await res.json();
    const names = (data.models || []).map((m) => m.name);
    if (names.length === 0) return null;
    return (
      names.find((n) => n.startsWith('leading1-sales')) ||
      names.find((n) => n.startsWith('qwen2.5:0.5b')) ||
      names.find((n) => n.startsWith('qwen2.5')) ||
      names[0]
    );
  } catch {
    return null;
  }
}

app.get('/api/ai/status', async (req, res) => {
  const model = await detectOllamaModel();
  res.json({ running: Boolean(model), model: model || null, url: OLLAMA_URL });
});

app.post('/api/ai/chat', async (req, res) => {
  try {
    const { messages = [], prompt = '', lead = null } = req.body || {};
    const model = await detectOllamaModel();
    if (!model) {
      return res.status(503).json({
        error: 'Ollama is not running yet. Run "npm run setup:ai" or start Ollama.',
        running: false
      });
    }

    const leadContext = lead
      ? `\nTarget Business Context:\n- Name: ${lead.name || 'Unknown'}\n- Category: ${lead.category || 'Local Business'}\n- Address: ${lead.address || 'N/A'}\n- Rating: ${lead.rating || 'N/A'} (${lead.reviewCount || 0} reviews)\n- Website: ${lead.website || 'NO WEBSITE'}\n- Phone: ${lead.phone || 'N/A'}`
      : '';

    const chatMessages = [
      { role: 'system', content: SALES_SYSTEM_PROMPT + leadContext },
      ...messages.slice(-8),
      ...(prompt ? [{ role: 'user', content: prompt }] : [])
    ];

    const ollamaRes = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: chatMessages,
        stream: false,
        options: { temperature: 0.7 }
      })
    });

    if (!ollamaRes.ok) {
      return res.status(502).json({ error: 'Ollama returned an error', running: true });
    }

    const data = await ollamaRes.json();
    const reply = data?.message?.content?.trim() || '';
    res.json({ reply, model, running: true });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to reach Ollama', running: false });
  }
});

app.listen(PORT, () => {
  console.log(`⚡ Leading1 Scraper, AI Sales & Local Server running on http://localhost:${PORT}`);
});
