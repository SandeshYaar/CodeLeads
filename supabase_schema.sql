-- ==============================================================================
-- LEADING1 SUPABASE DATABASE SCHEMA (1-CLICK SETUP)
-- Run this in your Supabase Dashboard -> SQL Editor -> Run
-- ==============================================================================

-- 1. USERS & CLIENTS TABLE
CREATE TABLE IF NOT EXISTS public.users (
  email TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  password TEXT NOT NULL,
  role TEXT DEFAULT 'client',
  is_unlimited BOOLEAN DEFAULT TRUE,
  lead_limit INTEGER DEFAULT 999999,
  leads_used INTEGER DEFAULT 0,
  unlocked_states JSONB DEFAULT '[]'::jsonb,
  created_at BIGINT DEFAULT (EXTRACT(epoch FROM NOW()) * 1000)
);

-- 2. LEADS DATABASE TABLE
CREATE TABLE IF NOT EXISTS public.leads (
  id TEXT PRIMARY KEY,
  user_email TEXT NOT NULL REFERENCES public.users(email) ON DELETE CASCADE,
  name TEXT NOT NULL,
  rating TEXT DEFAULT 'N/A',
  review_count TEXT DEFAULT '0',
  price TEXT DEFAULT 'N/A',
  address TEXT DEFAULT 'N/A',
  phone TEXT DEFAULT '',
  website TEXT DEFAULT '',
  email TEXT DEFAULT '',
  category TEXT DEFAULT 'Local Business',
  map_url TEXT DEFAULT '',
  status TEXT DEFAULT 'new',
  is_favorite BOOLEAN DEFAULT FALSE,
  notes TEXT DEFAULT '',
  lead_score INTEGER DEFAULT 75,
  created_at BIGINT DEFAULT (EXTRACT(epoch FROM NOW()) * 1000)
);

-- Index on user_email for high-speed CRM queries
CREATE INDEX IF NOT EXISTS idx_leads_user_email ON public.leads(user_email);
CREATE INDEX IF NOT EXISTS idx_leads_created_at ON public.leads(created_at DESC);

-- 3. PAYMENTS & REVENUE LOGS TABLE
CREATE TABLE IF NOT EXISTS public.payments (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  payment_id TEXT,
  user_email TEXT NOT NULL,
  user_name TEXT,
  state_name TEXT NOT NULL,
  amount INTEGER NOT NULL DEFAULT 1000,
  status TEXT DEFAULT 'paid',
  timestamp BIGINT DEFAULT (EXTRACT(epoch FROM NOW()) * 1000)
);

CREATE INDEX IF NOT EXISTS idx_payments_user_email ON public.payments(user_email);
CREATE INDEX IF NOT EXISTS idx_payments_timestamp ON public.payments(timestamp DESC);

-- Disable Row Level Security (RLS) for API direct backend sync, or enable with permissive policy:
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- Allow read/write with anon / service key
CREATE POLICY "Allow public access for API sync" ON public.users FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public access for leads sync" ON public.leads FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public access for payments sync" ON public.payments FOR ALL USING (true) WITH CHECK (true);

-- Done!
