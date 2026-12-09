import ApiError from "./api-error";

export const createChunks = (
  text: string,
  chunkSize: number,
  overlap: number,
) => {
  if (
    !Number.isInteger(chunkSize) ||
    !Number.isInteger(overlap) ||
    chunkSize <= 0 ||
    overlap < 0 ||
    overlap >= chunkSize
  ) {
    throw new ApiError(400, "Invalid chunk size and overlap");
  }
  const normalizedText = text.replace(/\s+/g, " ").trim();

  let step = chunkSize - overlap;
  const chunks = [];
  for (let i = 0; i <= normalizedText.length; i += step) {
    const chunk = normalizedText.slice(i, i + step);
    chunks.push(chunk);
    if (i + chunkSize >= normalizedText.length) {
      break;
    }
  }
  return chunks;
};
