import Razorpay from 'razorpay';
import crypto from 'crypto';
import dotenv from 'dotenv';
dotenv.config();

// Razorpay Credentials
const KEY_ID = process.env.RAZORPAY_KEY_ID || '';
const KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || '';

if (!KEY_ID || !KEY_SECRET) {
  console.warn('[Security Warning] ⚠️ RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET is not configured in environment variables.');
}

export const razorpay = (KEY_ID && KEY_SECRET)
  ? new Razorpay({
      key_id: KEY_ID,
      key_secret: KEY_SECRET,
    })
  : null;

/**
 * Authoritative Server-Side Plan Catalog
 * Client cannot manipulate the charge amount.
 */
export const AUTHORIZED_PLANS = {
  national: {
    key: 'national',
    name: 'National Pass',
    amount: 2999, // INR
    quota: 3000,
    tier: 'national'
  },
  international: {
    key: 'international',
    name: 'International Pass',
    amount: 6999, // INR
    quota: 3000,
    tier: 'international'
  },
  ultimate: {
    key: 'ultimate',
    name: 'Ultimate Pass',
    amount: 9999, // INR
    quota: 12000,
    tier: 'ultimate'
  }
};

/**
 * Resolves a plan from any input string (name, tier, or key)
 */
export function resolvePlan(planIdentifier) {
  if (!planIdentifier) return AUTHORIZED_PLANS.national;
  const str = String(planIdentifier).toLowerCase().trim();
  if (str.includes('ultimate')) return AUTHORIZED_PLANS.ultimate;
  if (str.includes('international') || str.includes('global') || str.includes('world')) return AUTHORIZED_PLANS.international;
  return AUTHORIZED_PLANS.national;
}

/**
 * Creates a standard Razorpay order with strict server-side price enforcement.
 * Ignores any client-supplied amount to prevent price tampering.
 */
export async function createOrder(planIdentifier = 'National Pass', userEmail = '') {
  const plan = resolvePlan(planIdentifier);
  const amountInRupees = plan.amount;
  const amountInPaise = Math.round(amountInRupees * 100);

  const receiptId = `rcpt_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;

  const options = {
    amount: amountInPaise,
    currency: 'INR',
    receipt: receiptId,
    notes: {
      project: 'Leading1',
      plan_key: plan.key,
      plan_name: plan.name,
      user_email: userEmail
    }
  };

  if (!razorpay) {
    throw new Error('Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env.');
  }

  try {
    const order = await razorpay.orders.create(options);
    console.log(`[Razorpay] Created order ${order.id} for ${plan.name} (₹${amountInRupees}) for ${userEmail}`);
    return {
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: KEY_ID,
      receipt: order.receipt,
      plan: plan.name,
      tier: plan.tier
    };
  } catch (error) {
    console.error('[Razorpay Order Creation Failed]', error);
    throw error;
  }
}

/**
 * Verifies Razorpay payment signature using timing-safe HMAC SHA-256 comparison.
 * Protects against timing side-channel attacks.
 */
export function verifySignature(orderId, paymentId, signature) {
  if (!orderId || !paymentId || !signature) {
    return false;
  }

  if (!KEY_SECRET) {
    console.error('[Razorpay Signature Verification] Cannot verify: RAZORPAY_KEY_SECRET is missing');
    return false;
  }

  try {
    const body = `${orderId}|${paymentId}`;
    const expectedSignature = crypto
      .createHmac('sha256', KEY_SECRET)
      .update(body)
      .digest('hex');

    const expectedBuffer = Buffer.from(expectedSignature, 'utf8');
    const signatureBuffer = Buffer.from(signature, 'utf8');

    if (expectedBuffer.length !== signatureBuffer.length) {
      return false;
    }

    const isValid = crypto.timingSafeEqual(expectedBuffer, signatureBuffer);
    console.log(`[Razorpay Signature Verification] Order: ${orderId}, Payment: ${paymentId}, Result: ${isValid ? 'VALID' : 'INVALID'}`);
    return isValid;
  } catch (err) {
    console.error('[Signature Verification Error]', err);
    return false;
  }
}
