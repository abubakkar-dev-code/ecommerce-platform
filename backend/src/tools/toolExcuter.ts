import { toolRegistry } from "./toolRegistry";
import ApiError from "../utils/api-error";

export const excutionTool = async (toolName: string, args: string) => {
  if (!Object.hasOwn(toolRegistry, toolName)) {
    throw new ApiError(404, `Tool ${toolName} not found`);
  }
  const tool = toolRegistry[toolName as keyof typeof toolRegistry];
  const parsedArgs = JSON.parse(args);
  const validationResult = tool.schema.safeParse(parsedArgs);
  if (!validationResult.success) {
    throw new Error("Invalid tool arguments");
  }
  const result = await tool.handler(validationResult.data);
  return result
};
