import { retriveKnowledge } from "../services/retrivalService";
import { searchProducts } from "./handlers/productHandlers";
import { knowledgeSearchSchema } from "./schemas/knowledgeSchema";
import { productSearchSchema } from "./schemas/productSchemas";

export const toolRegistry = {
  searchProducts: {
    execute: async (args: unknown) => {
      const validatedArgs = productSearchSchema.parse(args);
      return searchProducts(validatedArgs);
    },
  },
  retrieveKnowledge: {
    execute: async (args: unknown) => {
      const validatedArgs = knowledgeSearchSchema.parse(args);
      return retriveKnowledge(validatedArgs.query);
    },
  },
};
