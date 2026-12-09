import KnowledgeBase from "../models/knowledgeBase.model";
import { generateEmbeddings } from "../utils/generateEmbeddings";

export const retriveKnowledge = async (text: string) => {
  const searchQuery = await generateEmbeddings(text);
  const results = await KnowledgeBase.aggregate([
    {
      $vectorSearch: {
        index: "knowledge_vector_index",
        path: "embedding",
        queryVector: searchQuery,
        numCandidates: 100,
        limit: 5,
        filter: {
          isActive: true,
        },
      },
    },
    { $project: { embedding: 0 } },
  ]);
  return results;
};
