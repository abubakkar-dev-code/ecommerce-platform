import express from "express";
import {
  createKnowledge,
  getRetrivedKnowledge,
} from "../controllers/knowledgeCOntroller";
import { authenticate } from "../middleware/auth.middleware";
import { authorize } from "../middleware/authorize.middleware";

const router = express.Router();
router.post("/create", authenticate, authorize("admin"), createKnowledge);
router.post("/search", getRetrivedKnowledge);

export default router;
