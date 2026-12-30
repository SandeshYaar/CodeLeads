import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI;
let client;
let clientPromise;

if (!process.env.MONGODB_URI) {
  throw new Error('Please add your Mongo URI to .env.local');
}

if (process.env.NODE_ENV === 'development') {
  if (!global._mongoClientPromise) {
    client = new MongoClient(uri);
    global._mongoClientPromise = client.connect();
  }
  clientPromise = global._mongoClientPromise;
} else {
  client = new MongoClient(uri);
  clientPromise = client.connect();
}

export default async function handler(request, response) {
  // CORS — restrict to configured origin or same-origin
  const allowedOrigin = process.env.ALLOWED_ORIGIN || '';
  if (allowedOrigin && request.headers.origin === allowedOrigin) {
    response.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    response.setHeader('Access-Control-Allow-Credentials', true);
  }
  response.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  response.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (request.method === 'OPTIONS') {
    response.status(200).end();
    return;
  }

  try {
    const client = await clientPromise;
    const db = client.db('codehtml_crm');
    const collection = db.collection('leads');

    const { email } = request.query;
    
    // REQUIRE EMAIL FOR ALL OPERATIONS
    if (!email) {
      return response.status(400).json({ error: 'User email identifier required' });
    }

    if (request.method === 'GET') {
      // Fetch all leads for this user
      const leads = await collection.find({ userEmail: email }).toArray();
      // Remove Mongo _id field to keep frontend types clean if needed, or map it
      const cleanLeads = leads.map(l => ({ ...l, _id: undefined })); 
      return response.status(200).json(cleanLeads);
    }

    if (request.method === 'POST') {
      // Sync/Save leads
      // We receive an array of leads. We perform a bulk write (upsert).
      const { leads } = request.body;
      
      if (!Array.isArray(leads)) {
        return response.status(400).json({ error: 'Invalid data format' });
      }

      if (leads.length === 0) {
        // If user deleted everything locally, we might want to reflect that, 
        // but for safety, let's just return success.
        return response.status(200).json({ success: true });
      }

      const operations = leads.map(lead => ({
        updateOne: {
          filter: { id: lead.id, userEmail: email },
          update: { $set: { ...lead, userEmail: email } },
          upsert: true
        }
      }));

      await collection.bulkWrite(operations);
      return response.status(200).json({ success: true, count: leads.length });
    }
    
    if (request.method === 'DELETE') {
       const { id } = request.query;
       if (id) {
         // Delete specific lead
         await collection.deleteOne({ id: id, userEmail: email });
       } else {
         // Clear all for user
         await collection.deleteMany({ userEmail: email });
       }
       return response.status(200).json({ success: true });
    }

  } catch (e) {
    console.error(e);
    return response.status(500).json({ error: 'Database connection failed' });
  }
}