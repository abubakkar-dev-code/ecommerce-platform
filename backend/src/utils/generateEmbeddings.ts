import { env } from "../config/env";
import ApiError from "./api-error";

export const KNOWLEDGE_EMBEDDING_DIMENSIONS = 768;

export const generateEmbeddings = async (text: string): Promise<number[]> => {
  const baseUrl = env.OLLAMA_BASE_URL.replace(/\/+$/, "");
  let data: { embeddings?: unknown } | null;
  try {
    const response = await fetch(`${baseUrl}/api/embed`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: env.EMBEDDING_MODEL,
        input: text,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      throw new Error(`Ollama returned HTTP ${response.status}`);
    }
    data = await response.json();
  } catch (error) {
    console.error("Knowledge embedding request failed", error);
    throw new ApiError(502, "Knowledge embedding service unavailable");
  }

  const vector = Array.isArray(data?.embeddings) ? data.embeddings[0] : undefined;
  if (
    !Array.isArray(vector) ||
    vector.length !== KNOWLEDGE_EMBEDDING_DIMENSIONS ||
    !vector.every(Number.isFinite)
  ) {
    throw new ApiError(502, "Knowledge embedding service returned an invalid vector");
  }

  return vector;
};
