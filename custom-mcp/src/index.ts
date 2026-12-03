import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({
  name: "custom-mcp",
  version: "1.0.0",
});

server.registerTool(
  "get_products",
  {
    description: "Get the products from the DB",
    inputSchema: {},
  },
  async () => {
    const response = await fetch("http://localhost:5000/api/products");

    if (!response.ok) {
      throw new Error("Failed to fetch products");
    }

    const data = await response.json();

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  },
);
server.registerTool(
  "add_numbers",
  {
    description: "Add two numbers and return the result",
    inputSchema: {
      a: z.number(),
      b: z.number(),
    },
  },
  async ({ a, b }) => {
    const result = a + b;

    return {
      content: [
        {
          type: "text",
          text: `The result is ${result}`,
        },
      ],
    };
  },
);

const transport = new StdioServerTransport();

await server.connect(transport);

console.error("MCP server started successfully");
