import { NextFunction, Request, Response } from "express";
import ApiError from "../utils/api-error";
import { generateEmbeddings } from "../utils/generateEmbeddings";
import KnowledgeBase, { KNOWLEDGE_CATEGORIES } from "../models/knowledgeBase.model";
import ApiResponse from "../utils/api-response";
import { retriveKnowledge } from "../services/retrivalService";
import { knowledgeSearchSchema } from "../tools/schemas/knowledgeSchema";

export const createKnowledge = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { title, content, category } = req.body ?? {};
    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof content !== "string" ||
      !content.trim() ||
      !KNOWLEDGE_CATEGORIES.includes(category)
    ) {
      throw new ApiError(400, "Please provide the proper values");
    }
    const searchDocument = `${title.trim()}\n${content.trim()}`;
    const embeddings = await generateEmbeddings(searchDocument);
    await KnowledgeBase.create({
      title,
      content,
      category,
      embedding: embeddings,
    });
    res.status(201).json(new ApiResponse("Knowledge created successfully"));
  } catch (error) {
    next(error);
  }
};

export const getRetrivedKnowledge = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const search = knowledgeSearchSchema.safeParse({ query: req.body?.searchQuery });
    if (!search.success) {
      throw new ApiError(400, "Search query must contain 1 to 1000 characters");
    }
    const response = await retriveKnowledge(search.data.query);
    res
      .status(200)
      .json(new ApiResponse("knowledge retrved successfully", response));
  } catch (error) {
    next(error);
  }
};
