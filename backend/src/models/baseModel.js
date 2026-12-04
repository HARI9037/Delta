import mongoose from "mongoose";
import { getModel } from "../config/db.js";

/**
 * Base model factory - creates Mongoose models with per-request connections
 * Usage:
 *   const UserSchema = new mongoose.Schema({ ... });
 *   export const User = createModel("User", UserSchema);
 *   // In controllers: const userModel = await User(); const user = await userModel.findOne(...);
 */
export function createModel(name, schema) {
  const modelGetter = getModel(name, schema);

  // Return a proxy that forwards all calls to the actual model
  return new Proxy(async function() {
    return modelGetter();
  }, {
    get(target, prop) {
      if (prop === "then" || prop === "catch" || prop === "finally") {
        // Allow await on the function directly
        return target[prop];
      }
      // Forward to the model getter
      return async (...args) => {
        const model = await modelGetter();
        return model[prop](...args);
      };
    },
  });
}

/**
 * Mixin to add common methods to schemas
 */
export function addCommonMethods(schema) {
  // Add timestamps if not present
  if (!schema.path("createdAt") && !schema.path("updatedAt")) {
    schema.set("timestamps", true);
  }

  return schema;
}