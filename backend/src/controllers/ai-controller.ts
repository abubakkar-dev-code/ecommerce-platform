import { NextFunction, Request, Response } from "express";
import ApiError from "../utils/api-error";
import ApiResponse from "../utils/api-response";
import mongoose from "mongoose";
import AIConversation from "../models/aiConversation.model";
import AIMessage from "../models/aiMessages";
import {
  extractProductRequirements,
  generateAiResponse,
} from "../services/ai-service";
import { generateEmbeddings } from "../utils/generateEmbeddings";

export const chatWithAi = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { message, conversationId } = req.body;
    const userId = req.user?.userId;

    if (!userId) {
      throw new ApiError(401, "Unauthorized");
    }

    if (typeof message !== "string" || !message.trim()) {
      throw new ApiError(400, "Message is required");
    }

    if (
      typeof conversationId !== "string" ||
      !mongoose.isValidObjectId(conversationId)
    ) {
      throw new ApiError(400, "Invalid conversation ID");
    }
    const conversation = await AIConversation.findOne({
      _id: conversationId,
      userId,
    });

    if (!conversation) {
      throw new ApiError(404, "Conversation not found");
    }
    const history = await AIMessage.find({
      conversationId,
    })
      .sort({ createdAt: -1, _id: -1 })
      .limit(10)
      .lean();

    const previousMessages = history.reverse().map((item) => ({
      role: item.role as "user" | "assistant",
      content: item.content,
    }));
    const { content, toolCalls, finishReason, usage } =
      await generateAiResponse(message.trim(), previousMessages);
    console.log("Content:", content);
    console.log("Tool Calls:", JSON.stringify(toolCalls, null, 2));
    console.log("Finish Reason:", finishReason);
    const aiMessage = content;
    if (!aiMessage?.trim()) {
      throw new ApiError(502, "AI response is empty");
    }
    const session = await mongoose.startSession();

    try {
      await session.withTransaction(async () => {
        const result = await AIConversation.updateOne(
          { _id: conversationId, userId },
          { $set: { updatedAt: new Date() } },
          { session },
        );

        if (!result.matchedCount) {
          throw new ApiError(404, "Conversation not found");
        }

        await AIMessage.create(
          [
            {
              conversationId,
              role: "user",
              content: message.trim(),
            },
            {
              conversationId,
              role: "assistant",
              content: aiMessage,
            },
          ],
          { session, ordered: true },
        );
      });
    } finally {
      await session.endSession();
    }

    res.status(200).json(
      new ApiResponse("Response generated successfully", {
        conversationId,
        message: aiMessage,
        usage: usage,
        finishReason: finishReason,
      }),
    );
  } catch (error) {
    next(error);
  }
};
export const extractAiResponse = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { message } = req.body;
    const response = await extractProductRequirements(message);
    res
      .status(200)
      .json(new ApiResponse("Product extraction completed", response));
  } catch (error) {
    next(error);
  }
};
export const testEmbedding = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { text } = req.body;

    if (typeof text !== "string" || !text.trim()) {
      res.status(400).json({
        message: "Text is required",
      });
      return
    }

    const embedding = await generateEmbeddings(text);

    res.status(200).json({
      text,
      dimensions: embedding.length,
      embedding,
    });
  } catch (error) {
    next(error);
  }
};
