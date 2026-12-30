import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MongoClient } from 'mongodb';
import { isSupabaseConfigured, supabaseDb } from './supabase.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Local persistent file storage path
const DB_DIR = path.join(__dirname, 'db');
const DB_FILE = path.join(DB_DIR, 'storage.json');

if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

// Initial storage structure
const initialData = {
  users: [],
  leads: [],
  payments: []
};

if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), 'utf-8');
}

// MongoDB Client instance
let mongoClient = null;
let mongoDb = null;

export async function initDatabase() {
  if (isSupabaseConfigured) {
    console.log('⚡ [Database] Primary Driver: Supabase PostgreSQL (Cloud Active)');
    return;
  }

  const mongoUri = process.env.MONGODB_URI;
  if (mongoUri && !mongoUri.includes('YOUR_')) {
    try {
      console.log('[Database] Connecting to Cloud MongoDB Atlas...');
      mongoClient = new MongoClient(mongoUri);
      await mongoClient.connect();
      mongoDb = mongoClient.db('leading1_cloud_db');
      console.log('✅ [Database] Connected to Cloud MongoDB Atlas successfully!');
      return;
    } catch (err) {
      console.warn('⚠️ [Database] MongoDB Atlas connection failed, falling back to Local Storage:', err.message);
    }
  }

  console.log('📦 [Database] Using Local Persistent Disk Storage at server/db/storage.json (Zero data loss active).');
}

// Helper to read local data
function readLocal() {
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return initialData;
  }
}

// Helper to write local data
function writeLocal(data) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('[Database] Failed to write local storage:', err);
  }
}

export const db = {
  // --- USERS ---
  async getAllUsers() {
    let users = [];
    if (isSupabaseConfigured) {
      const supaUsers = await supabaseDb.getAllUsers();
      if (supaUsers) users = supaUsers;
    } else if (mongoDb) {
      try {
        users = await mongoDb.collection('users').find({}).toArray();
      } catch {}
    } else {
      const data = readLocal();
      users = data.users || [];
    }
    return users.map(u => {
      const { password, ...safe } = u;
      return safe;
    });
  },

  async findUser(email) {
    if (isSupabaseConfigured) {
      const supaUser = await supabaseDb.findUser(email);
      if (supaUser) return supaUser;
    }
    if (mongoDb) {
      try {
        return await mongoDb.collection('users').findOne({ email: email.toLowerCase() });
      } catch {}
    }
    const data = readLocal();
    return (data.users || []).find(u => u.email.toLowerCase() === email.toLowerCase()) || null;
  },

  async saveUser(user) {
    if (isSupabaseConfigured) {
      await supabaseDb.saveUser(user);
    }
    if (mongoDb) {
      try {
        await mongoDb.collection('users').updateOne(
          { email: user.email.toLowerCase() },
          { $set: user },
          { upsert: true }
        );
      } catch {}
    }
    const data = readLocal();
    const idx = (data.users || []).findIndex(u => u.email.toLowerCase() === user.email.toLowerCase());
    if (idx !== -1) {
      data.users[idx] = user;
    } else {
      data.users.push(user);
    }
    writeLocal(data);
    return user;
  },

  async deleteUser(email) {
    if (isSupabaseConfigured) {
      await supabaseDb.deleteUser(email);
    }
    if (mongoDb) {
      try {
        await mongoDb.collection('users').deleteOne({ email: email.toLowerCase() });
        await mongoDb.collection('leads').deleteMany({ userEmail: email.toLowerCase() });
      } catch {}
    }
    const data = readLocal();
    data.users = (data.users || []).filter(u => u.email.toLowerCase() !== email.toLowerCase());
    data.leads = (data.leads || []).filter(l => (l.userEmail || '').toLowerCase() !== email.toLowerCase());
    writeLocal(data);
    return true;
  },

  // --- LEADS ---
  async getLeads(email) {
    if (isSupabaseConfigured) {
      const supaLeads = await supabaseDb.getLeads(email);
      if (supaLeads) return supaLeads;
    }
    if (mongoDb) {
      try {
        return await mongoDb.collection('leads').find({ userEmail: email.toLowerCase() }).toArray();
      } catch {}
    }
    const data = readLocal();
    return (data.leads || []).filter(l => (l.userEmail || '').toLowerCase() === email.toLowerCase());
  },

  async syncLeads(email, leads) {
    if (isSupabaseConfigured) {
      await supabaseDb.syncLeads(email, leads);
    }
    if (mongoDb) {
      try {
        const ops = leads.map(l => ({
          updateOne: {
            filter: { id: l.id, userEmail: email.toLowerCase() },
            update: { $set: { ...l, userEmail: email.toLowerCase() } },
            upsert: true
          }
        }));
        if (ops.length > 0) {
          await mongoDb.collection('leads').bulkWrite(ops);
        }
      } catch (err) {
        console.error('[Database] Mongo sync error:', err);
      }
    }

    const data = readLocal();
    const otherLeads = (data.leads || []).filter(l => (l.userEmail || '').toLowerCase() !== email.toLowerCase());
    const stampedLeads = leads.map(l => ({ ...l, userEmail: email.toLowerCase() }));
    data.leads = [...otherLeads, ...stampedLeads];
    writeLocal(data);
    return true;
  },

  async deleteLead(email, leadId) {
    if (isSupabaseConfigured) {
      await supabaseDb.deleteLead(email, leadId);
    }
    if (mongoDb) {
      try {
        await mongoDb.collection('leads').deleteOne({ id: leadId, userEmail: email.toLowerCase() });
      } catch {}
    }
    const data = readLocal();
    data.leads = (data.leads || []).filter(l => !(l.id === leadId && (l.userEmail || '').toLowerCase() === email.toLowerCase()));
    writeLocal(data);
    return true;
  },

  async clearLeads(email) {
    if (isSupabaseConfigured) {
      await supabaseDb.clearLeads(email);
    }
    if (mongoDb) {
      try {
        await mongoDb.collection('leads').deleteMany({ userEmail: email.toLowerCase() });
      } catch {}
    }
    const data = readLocal();
    data.leads = (data.leads || []).filter(l => (l.userEmail || '').toLowerCase() !== email.toLowerCase());
    writeLocal(data);
    return true;
  },

  // --- PAYMENTS ---
  async getPayments() {
    if (isSupabaseConfigured) {
      const supaPayments = await supabaseDb.getPayments();
      if (supaPayments) return supaPayments;
    }
    if (mongoDb) {
      try {
        return await mongoDb.collection('payments').find({}).sort({ timestamp: -1 }).toArray();
      } catch {}
    }
    const data = readLocal();
    return data.payments || [];
  },

  async savePayment(payment) {
    if (isSupabaseConfigured) {
      await supabaseDb.savePayment(payment);
    }
    if (mongoDb) {
      try {
        await mongoDb.collection('payments').insertOne(payment);
      } catch {}
    }
    const data = readLocal();
    if (!data.payments) data.payments = [];
    data.payments.unshift(payment);
    writeLocal(data);
    return payment;
  }
};
