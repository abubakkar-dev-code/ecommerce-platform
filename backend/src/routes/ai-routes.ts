import { Router } from "express";
import {
  createConversation,
  deleteConversation,
  getConversationMessages,
  getConversations,
  renameConversaton,
} from "../controllers/conversation.controller";

import {
  chatWithAi,
  extractAiResponse,
  testEmbedding,
} from "../controllers/ai-controller";
import { authenticate } from "../middleware/auth.middleware";
import { aiRateLimiter } from "../middleware/rateLimitMiddleware";

const router = Router();

router.post("/conversations", authenticate, createConversation);

router.get("/conversations", authenticate, getConversations);

router.get(
  "/conversations/:conversationId",
  authenticate,
  getConversationMessages,
);

router.patch("/conversations/:conversationId", authenticate, renameConversaton);

router.delete(
  "/conversations/:conversationId",
  authenticate,
  deleteConversation,
);

router.post("/chat", authenticate, aiRateLimiter, chatWithAi);
router.post("/generate-vector", testEmbedding);
router.post("/extract", extractAiResponse);

export default router;
