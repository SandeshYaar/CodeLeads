import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 
  process.env.SUPABASE_URL || 
  process.env.VITE_SUPABASE_URL || 
  process.env.NEXT_PUBLIC_SUPABASE_URL;

const supabaseKey = 
  process.env.SUPABASE_SERVICE_ROLE_KEY || 
  process.env.SUPABASE_ANON_KEY || 
  process.env.VITE_SUPABASE_ANON_KEY || 
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || 
  process.env.SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured = !!(
  supabaseUrl && 
  supabaseKey && 
  !supabaseUrl.includes('YOUR_') && 
  !supabaseKey.includes('YOUR_')
);

let supabase = null;

if (isSupabaseConfigured) {
  try {
    supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false }
    });
    console.log('✅ [Database] Supabase Client Initialized for:', supabaseUrl);
  } catch (e) {
    console.warn('⚠️ [Database] Supabase initialization failed:', e.message);
  }
}

export { supabase };

export const supabaseDb = {
  // USERS
  async getAllUsers() {
    if (!supabase) return null;
    const { data, error } = await supabase.from('users').select('*');
    if (error) {
      console.warn('[Supabase] getAllUsers error:', error.message);
      return null;
    }
    return (data || []).map(u => ({
      email: u.email,
      name: u.name,
      password: u.password,
      role: u.role || 'client',
      isUnlimited: !!u.is_unlimited,
      leadLimit: u.lead_limit || 20,
      leadsUsed: u.leads_used || 0,
      createdAt: u.created_at || Date.now(),
      unlockedStates: Array.isArray(u.unlocked_states) ? u.unlocked_states : []
    }));
  },

  async findUser(email) {
    if (!supabase) return null;
    const { data, error } = await supabase.from('users').select('*').eq('email', email.toLowerCase()).maybeSingle();
    if (error || !data) return null;
    return {
      email: data.email,
      name: data.name,
      password: data.password,
      role: data.role || 'client',
      isUnlimited: !!data.is_unlimited,
      leadLimit: data.lead_limit || 20,
      leadsUsed: data.leads_used || 0,
      createdAt: data.created_at || Date.now(),
      unlockedStates: Array.isArray(data.unlocked_states) ? data.unlocked_states : []
    };
  },

  async saveUser(user) {
    if (!supabase) return null;
    const payload = {
      email: user.email.toLowerCase(),
      name: user.name,
      password: user.password || '',
      role: user.role || 'client',
      is_unlimited: !!user.isUnlimited,
      lead_limit: user.leadLimit || 20,
      leads_used: user.leadsUsed || 0,
      unlocked_states: user.unlockedStates || [],
      created_at: user.createdAt || Date.now()
    };
    const { data, error } = await supabase.from('users').upsert(payload, { onConflict: 'email' }).select();
    if (error) console.warn('[Supabase] saveUser error:', error.message);
    return data;
  },

  async deleteUser(email) {
    if (!supabase) return null;
    await supabase.from('leads').delete().eq('user_email', email.toLowerCase());
    const { error } = await supabase.from('users').delete().eq('email', email.toLowerCase());
    return !error;
  },

  // LEADS
  async getLeads(email) {
    if (!supabase) return null;
    const { data, error } = await supabase.from('leads').select('*').eq('user_email', email.toLowerCase());
    if (error) {
      console.warn('[Supabase] getLeads error:', error.message);
      return null;
    }
    return (data || []).map(l => ({
      id: l.id,
      userEmail: l.user_email,
      name: l.name,
      rating: l.rating || 'N/A',
      reviewCount: l.review_count || '0',
      price: l.price || 'N/A',
      address: l.address || 'N/A',
      phone: l.phone || '',
      website: l.website || '',
      email: l.email || '',
      category: l.category || 'Local Business',
      mapUrl: l.map_url || '',
      status: l.status || 'new',
      isFavorite: !!l.is_favorite,
      notes: l.notes || '',
      leadScore: l.lead_score || 75,
      createdAt: l.created_at || Date.now()
    }));
  },

  async syncLeads(email, leads) {
    if (!supabase || !leads || leads.length === 0) return null;
    const rows = leads.map(l => ({
      id: l.id,
      user_email: email.toLowerCase(),
      name: l.name,
      rating: l.rating || 'N/A',
      review_count: String(l.reviewCount || '0'),
      price: l.price || 'N/A',
      address: l.address || 'N/A',
      phone: l.phone || '',
      website: l.website || '',
      email: l.email || '',
      category: l.category || 'Local Business',
      map_url: l.mapUrl || '',
      status: l.status || 'new',
      is_favorite: !!l.isFavorite,
      notes: l.notes || '',
      lead_score: l.leadScore || 75,
      created_at: l.createdAt || Date.now()
    }));

    const { error } = await supabase.from('leads').upsert(rows, { onConflict: 'id' });
    if (error) console.warn('[Supabase] syncLeads error:', error.message);
    return !error;
  },

  async deleteLead(email, leadId) {
    if (!supabase) return null;
    const { error } = await supabase.from('leads').delete().eq('id', leadId).eq('user_email', email.toLowerCase());
    return !error;
  },

  async clearLeads(email) {
    if (!supabase) return null;
    const { error } = await supabase.from('leads').delete().eq('user_email', email.toLowerCase());
    return !error;
  },

  // PAYMENTS
  async getPayments() {
    if (!supabase) return null;
    const { data, error } = await supabase.from('payments').select('*').order('timestamp', { ascending: false });
    if (error) return null;
    return (data || []).map(p => ({
      id: p.id,
      orderId: p.order_id,
      paymentId: p.payment_id,
      userEmail: p.user_email,
      userName: p.user_name,
      stateName: p.state_name,
      amount: p.amount,
      status: p.status,
      timestamp: p.timestamp
    }));
  },

  async savePayment(payment) {
    if (!supabase) return null;
    const row = {
      id: payment.id,
      order_id: payment.orderId,
      payment_id: payment.paymentId,
      user_email: payment.userEmail,
      user_name: payment.userName,
      state_name: payment.stateName,
      amount: payment.amount,
      status: payment.status,
      timestamp: payment.timestamp
    };
    const { error } = await supabase.from('payments').insert(row);
    if (error) console.warn('[Supabase] savePayment error:', error.message);
    return !error;
  }
};
