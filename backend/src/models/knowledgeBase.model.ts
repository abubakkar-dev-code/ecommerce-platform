import mongoose from "mongoose";
import { KNOWLEDGE_EMBEDDING_DIMENSIONS } from "../utils/generateEmbeddings";

export const KNOWLEDGE_CATEGORIES = ["return", "refund", "shipping", "warranty", "faq"];

const knowledgeBaseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: KNOWLEDGE_CATEGORIES,
      required: true,
    },
    embedding: {
      type: [Number],
      required: true,
      select: false,
      validate: {
        validator: (value: number[]) =>
          value.length === KNOWLEDGE_EMBEDDING_DIMENSIONS &&
          value.every(Number.isFinite),
        message: "Invalid embedding vector",
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

const KnowledgeBase = mongoose.model("KnowledgeBase", knowledgeBaseSchema);

export default KnowledgeBase;
