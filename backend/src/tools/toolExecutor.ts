import { toolRegistry } from "./toolRegistry";
import ApiError from "../utils/api-error";
import { ZodError } from "zod";

export const excutionTool = async (toolName: string, args: string) => {
  if (!Object.hasOwn(toolRegistry, toolName)) {
    throw new ApiError(502, "Unknown AI tool requested");
  }

  const tool = toolRegistry[toolName as keyof typeof toolRegistry];

  let parsedArgs: unknown;

  try {
    parsedArgs = JSON.parse(args);
  } catch {
    throw new ApiError(502, "Invalid tool arguments JSON");
  }

  try {
    return await tool.execute(parsedArgs);
  } catch (error) {
    if (error instanceof ZodError) {
      throw new ApiError(502, "Invalid tool arguments");
    }

    throw error;
  }
};
