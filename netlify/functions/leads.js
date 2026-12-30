import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI;
let client;
let clientPromise;

if (!uri) {
  // We don't throw immediately inside the function to avoid crashing the build, 
  // but the function will fail if called without env vars.
  console.error("Missing MONGODB_URI");
}

// Global connection caching for Serverless (Netlify style)
if (!global._mongoClientPromise) {
  client = new MongoClient(uri);
  global._mongoClientPromise = client.connect();
}
clientPromise = global._mongoClientPromise;

export const handler = async (event, context) => {
  // CORS Headers
  const allowedOrigin = process.env.ALLOWED_ORIGIN || '';
  const requestOrigin = event.headers?.origin || '';
  const headers = {
    ...(allowedOrigin && requestOrigin === allowedOrigin ? { 'Access-Control-Allow-Origin': allowedOrigin } : {}),
    'Access-Control-Allow-Headers': 'Content-Type, X-Api-Version',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Content-Type': 'application/json'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    const dbClient = await clientPromise;
    const db = dbClient.db('codehtml_crm');
    const collection = db.collection('leads');

    // Parse Query Parameters
    const email = event.queryStringParameters.email;
    const id = event.queryStringParameters.id;

    if (!email) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'User email identifier required' })
      };
    }

    // GET: Fetch Leads
    if (event.httpMethod === 'GET') {
      const leads = await collection.find({ userEmail: email }).toArray();
      const cleanLeads = leads.map(l => ({ ...l, _id: undefined }));
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify(cleanLeads)
      };
    }

    // POST: Sync/Save Leads
    if (event.httpMethod === 'POST') {
      if (!event.body) {
         return { statusCode: 400, headers, body: JSON.stringify({ error: 'No body provided' }) };
      }
      const parsedBody = JSON.parse(event.body);
      const { leads } = parsedBody;

      if (!Array.isArray(leads)) {
        return { statusCode: 400, headers, body: JSON.stringify({ error: 'Invalid format' }) };
      }

      if (leads.length === 0) {
        return { statusCode: 200, headers, body: JSON.stringify({ success: true }) };
      }

      const operations = leads.map(lead => ({
        updateOne: {
          filter: { id: lead.id, userEmail: email },
          update: { $set: { ...lead, userEmail: email } },
          upsert: true
        }
      }));

      await collection.bulkWrite(operations);
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ success: true, count: leads.length })
      };
    }

    // DELETE: Delete Lead(s)
    if (event.httpMethod === 'DELETE') {
      if (id) {
        await collection.deleteOne({ id: id, userEmail: email });
      } else {
        await collection.deleteMany({ userEmail: email });
      }
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ success: true })
      };
    }

    return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method Not Allowed' }) };

  } catch (error) {
    console.error("Database Error:", error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Database connection failed', details: error.message })
    };
  }
};