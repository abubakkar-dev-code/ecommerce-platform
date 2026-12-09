export const knowledgeSearchTool = {
  type: "function",
  function: {
    name: "retrieveKnowledge",
    description:
      "Retrieve official store policies and frequently asked questions, including returns, refunds, shipping, warranty, order cancellation and payment information.",
    parameters: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description:
            "A clear search query representing the customer's question about store policies or frequently asked questions.",
        },
      },
      required: ["query"],
      additionalProperties: false,
    },
  },
} as const;
