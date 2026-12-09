import { z } from "zod";

export const knowledgeSearchSchema = z
  .object({
    query: z.string().trim().min(1).max(1000),
  })
  .strict();

export type KnowledgeSearchArgs = z.infer<typeof knowledgeSearchSchema>;
