export const productSearchTool = {
  type: "function",
  function: {
    name: "searchProducts",
    description:
      "Search the store's product catalog based on customer requirements",
    parameters: {
      type: "object",
      properties: {
        category: {
          type: "string",
          description: "Product category requested by the customer",
        },
        brand: {
          type: "string",
          description: "Preferred product brand",
        },
        keyword: {
          type: "string",
          description: "Product name or search keyword",
        },
        minBudget: {
          type: "number",
          description: "Minimum product price in INR",
          minimum: 0,
        },
        maxBudget: {
          type: "number",
          description: "Maximum product price in INR",
          minimum: 0,
        },
        inStock: {
          type: "boolean",
          description: "Whether to return only in-stock products",
        },
        limit: {
          type: "integer",
          description: "Maximum number of products to return",
          minimum: 1,
          maximum: 10,
        },
      },
      additionalProperties: false,
    },
  },
};
