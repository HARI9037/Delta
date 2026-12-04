import { env } from "cloudflare:workers";
import { httpServerHandler } from "cloudflare:node";
import app from "../backend/src/app.js";
import { MongoDO } from "./mongo-do.js";

// Export the Durable Object for MongoDB connection pooling
export { MongoDO };

// Export the Express app wrapped in the Workers HTTP handler
// This replaces app.listen() - Workers handles the server lifecycle
export default httpServerHandler({
  port: 3000,
  fetch: app,
});