import { NextFunction, Request, Response } from "express";
import AIConversation from "../models/aiConversation.model";
import ApiResponse from "../utils/api-response";
import ApiError from "../utils/api-error";
import AIMessage from "../models/aiMessages";
import mongoose from "mongoose";

export const createConversation = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user?.userId;
    const { title } = req.body;
    const conversation = await AIConversation.create({
      userId,
      title,
    });
    res
      .status(201)
      .json(new ApiResponse("conversation created successfully", conversation));
  } catch (error) {
    next(error);
  }
};
export const getConversations = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user?.userId;
    const conversations = await AIConversation.find({userId});
    console.log(userId);
    if (!conversations) {
      return next(
        new ApiError(400, "Can't find the conversation related to the user"),
      );
    }
    res
      .status(200)
      .json(
        new ApiResponse("Conversations fetched successfully", conversations),
      );
  } catch (error) {
    next(error);
  }
};
export const getConversationMessages = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user?.userId;

    if (!userId) {
      throw new ApiError(401, "Unauthorized");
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
    const conversationMessages = await AIMessage.find({
      conversationId,
    })
      .sort({
        createdAt: 1,
        _id: 1,
      })
      .lean();

    res.status(200).json({
      success: true,
      message: "Conversation messages fetched successfully",
      data: conversationMessages,
    });
  } catch (error) {
    next(error);
  }
};
export const renameConversaton = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user?.userId;
    const { title } = req.body;
    if (!userId) {
      next(new ApiError(401, "Unauthorized"));
    }
    if (
      typeof conversationId !== "string" ||
      !mongoose.isValidObjectId(conversationId)
    ) {
      next(new ApiError(400, "Invalid convrsation Id"));
    }
    if (typeof title !== "string" || !title.trim()) {
      next(new ApiError(40, "please provide the title in proper format"));
    }
    const conversation = await AIConversation.findOneAndUpdate(
      { _id: conversationId, userId },
      {
        $set: { title: title.trim() },
      },
      {
        new: true,
        runValidators: true,
      },
    );
    res
      .status(200)
      .json(new ApiResponse("conversation renamed successfully", conversation));
  } catch (error) {
    next(error);
  }
};
export const deleteConversation = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  let session: mongoose.ClientSession | null = null;

  try {
    const { conversationId } = req.params;
    const userId = req.user?.userId;

    if (!userId) {
      throw new ApiError(401, "Unauthorized");
    }
    if (
      typeof conversationId !== "string" ||
      !mongoose.isValidObjectId(conversationId)
    ) {
      throw new ApiError(400, "Invalid conversation ID");
    }
    session = await mongoose.startSession();
    session.startTransaction();
    const conversation = await AIConversation.findOne({
      _id: conversationId,
      userId,
    }).session(session);

    if (!conversation) {
      throw new ApiError(404, "Conversation not found");
    }
    await AIMessage.deleteMany({ conversationId }, { session });
    await AIConversation.deleteOne(
      { _id: conversationId, userId },
      { session },
    );
    await session.commitTransaction();

    res.status(200).json({
      success: true,
      message: "Conversation deleted successfully",
    });
  } catch (error) {
    if (session?.inTransaction()) {
      await session.abortTransaction();
    }

    next(error);
  } finally {
    await session?.endSession();
  }
};
