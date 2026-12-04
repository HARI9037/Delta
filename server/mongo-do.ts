import { MongoClient, Db, MongoClientOptions } from "mongodb";

interface Env {
  MONGO: DurableObjectNamespace<MongoDO>;
  MONGODB_URI: string;
}

export class MongoDO {
  private client: MongoClient | null = null;
  private db: Db | null = null;
  private readonly uri: string;

  constructor(
    private readonly state: DurableObjectState,
    private readonly env: Env
  ) {
    this.uri = env.MONGODB_URI;
  }

  private async getClient(): Promise<MongoClient> {
    if (this.client) {
      try {
        // Verify connection is still alive
        await this.client.db().admin().ping();
        return this.client;
      } catch {
        // Connection stale, create new one
        this.client = null;
        this.db = null;
      }
    }

    // Create new client with connection pooling
    this.client = new MongoClient(this.uri, {
      maxPoolSize: 10,
      minPoolSize: 2,
      maxIdleTimeMS: 30000,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    } as MongoClientOptions);

    await this.client.connect();
    this.db = this.client.db(); // Uses database from URI
    return this.client;
  }

  async getDb(): Promise<Db> {
    const client = await this.getClient();
    return client.db();
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === "/health") {
      try {
        const db = await this.getDb();
        await db.admin().ping();
        return new Response(JSON.stringify({ status: "healthy", connected: true }), {
          headers: { "Content-Type": "application/json" },
        });
      } catch (error) {
        return new Response(
          JSON.stringify({ status: "unhealthy", error: String(error) }),
          { status: 500, headers: { "Content-Type": "application/json" } }
        );
      }
    }

    return new Response("Not Found", { status: 404 });
  }
}

export default MongoDO;