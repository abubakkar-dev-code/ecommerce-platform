import Groq, { APIError, GroqError } from "groq-sdk";
import type { ChatCompletionMessageParam } from "groq-sdk/resources/chat/completions";

import { env } from "../config/env";
import groq from "../config/groq-client";
import ApiError from "../utils/api-error";

import { SHOPPING_ASSISTANT_PROMPT } from "../prompts/shoppingAssistantPrompt";
import { PRODUCT_EXTRACTION_PROMPT } from "../prompts/productExtractionPrompt";

import { productSearchTool } from "../tools/definitions/product.tools";
import { excutionTool } from "../tools/toolExcuter";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

const mapGroqError = (error: unknown): ApiError => {
  if (error instanceof APIError) {
    if (error.status === 429) {
      return new ApiError(429, "AI service rate limit exceeded");
    }

    if (error.status === 400 || error.status === 422) {
      return new ApiError(502, "Invalid AI service request");
    }

    if (error.status === 401 || error.status === 403) {
      return new ApiError(502, "AI service authentication failed");
    }

    if (error.status === 404) {
      return new ApiError(
        502,
        "Configured AI model was not found or is not accessible",
      );
    }

    return new ApiError(502, "AI service unavailable");
  }

  return new ApiError(502, "AI service error");
};

export const generateAiResponse = async (
  message: string,
  previousMessages: ChatMessage[],
) => {
  const model = env.GROQ_MODEL;
  const MAX_TOOL_ROUNDS = 5;

  try {
    const messages: ChatCompletionMessageParam[] = [
      {
        role: "system",
        content: SHOPPING_ASSISTANT_PROMPT,
      },
      ...previousMessages,
      {
        role: "user",
        content: message,
      },
    ];

    const usage = {
      prompt_tokens: 0,
      completion_tokens: 0,
      total_tokens: 0,
    };

    const allToolCalls = [];

    for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
      const response = await groq.chat.completions.create({
        model,
        messages,
        tools: [productSearchTool],
        tool_choice: "auto",
        temperature: 0.1,
        max_completion_tokens: 1024,
        stream: false,
      });

      usage.prompt_tokens += response.usage?.prompt_tokens ?? 0;
      usage.completion_tokens += response.usage?.completion_tokens ?? 0;
      usage.total_tokens += response.usage?.total_tokens ?? 0;

      const choice = response.choices[0];

      if (!choice) {
        throw new ApiError(502, "Empty AI response");
      }

      const toolCalls = choice.message.tool_calls ?? [];

      console.log("API call:", round + 1);
      console.log("Tool calls:", toolCalls.length);

      if (toolCalls.length === 0) {
        if (!choice.message.content?.trim()) {
          throw new ApiError(502, "Empty final AI response");
        }

        return {
          content: choice.message.content,
          toolCalls: allToolCalls,
          finishReason: choice.finish_reason,
          usage,
        };
      }

      if (round === MAX_TOOL_ROUNDS) {
        throw new ApiError(502, "Maximum tool rounds exceeded");
      }

      allToolCalls.push(...toolCalls);

      messages.push({
        role: "assistant",
        content: choice.message.content ?? null,
        tool_calls: toolCalls,
      });

      const toolResults = await Promise.all(
        toolCalls.map(async (toolCall): Promise<ChatCompletionMessageParam> => {
          const result = await excutionTool(
            toolCall.function.name,
            toolCall.function.arguments,
          );

          return {
            role: "tool",
            tool_call_id: toolCall.id,
            content: JSON.stringify(result),
          };
        }),
      );

      messages.push(...toolResults);
    }

    throw new ApiError(502, "AI execution limit exceeded");
  } catch (error) {
    if (error instanceof Groq.APIConnectionTimeoutError) {
      throw new ApiError(
        504,
        "AI assistant took too long to respond. Please try again.",
      );
    }

    if (error instanceof GroqError) {
      console.error("Groq AI request failed", {
        name: error.name,
        status: error instanceof APIError ? error.status : undefined,
        message: error.message,
      });

      throw mapGroqError(error);
    }

    throw error;
  }
};

export const extractProductRequirements = async (message: string) => {
  const model = env.GROQ_MODEL;

  const response = await groq.chat.completions.create({
    model,
    messages: [
      {
        role: "system",
        content: PRODUCT_EXTRACTION_PROMPT,
      },
      {
        role: "user",
        content: message,
      },
    ],
    temperature: 0.1,
    max_completion_tokens: 1024,
    response_format: {
      type: "json_object",
    },
    stream: false,
  });

  const content = response.choices[0]?.message?.content;

  if (!content) {
    throw new ApiError(502, "Empty AI response");
  }

  return JSON.parse(content);
};
