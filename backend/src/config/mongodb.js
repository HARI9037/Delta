import { env } from "cloudflare:workers";

let mongoDO: any = null;

export async function getMongoDB() {
  if (!mongoDO) {
    // Get the Durable Object stub
    const id = env.MONGO.idFromName("main");
    mongoDO = env.MONGO.get(id);
  }

  // Call the DO to get the database
  const response = await mongoDO.fetch(new Request("http://internal/db"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "getDb" }),
  });

  if (!response.ok) {
    throw new Error(`Failed to get MongoDB: ${response.statusText}`);
  }

  // The DO returns a serialized DB reference - we'll use the DO directly for operations
  return mongoDO;
}

// Helper to execute MongoDB operations via the Durable Object
export async function mongoExecute(operation: (db: any) => Promise<any>) {
  const db = await getMongoDB();

  const response = await db.fetch(new Request("http://internal/execute"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      // We'll serialize the operation - but this is complex
      // Better approach: expose specific methods on the DO
    }),
  });

  return response.json();
}

// For now, export a simple interface that controllers can use
// We'll update the Durable Object to have specific methods
export const mongo = {
  async collection(name: string) {
    const db = await getMongoDB();
    return db.collection(name);
  },
};