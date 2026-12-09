const assert = require("node:assert/strict");
const { test } = require("node:test");

for (const key of [
  "MONGODB_URI", "JWT_SECRET", "JWT_EXPIRES_IN", "CLIENT_ID", "CLIENT_SECRET",
  "CLIENT_CALLBACK_URI", "MAIL_HOST", "MAIL_PORT", "MAIL_USER", "MAIL_PASSWORD",
  "MAIL_FROM", "CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET", "RAZOR_PAY_KEY", "RAZOR_PAY_SECRET", "GROQ_API",
  "GROQ_MODEL", "EMBEDDING_MODEL",
]) {
  process.env[key] = "knowledge-test-only";
}
process.env.OLLAMA_BASE_URL = "http://127.0.0.1:11434/";

const groq = require("../dist/config/groq-client.js").default;
const KnowledgeBase = require("../dist/models/knowledgeBase.model.js").default;
const { generateAiResponse } = require("../dist/services/ai-service.js");
const { generateEmbeddings } = require("../dist/utils/generateEmbeddings.js");

test("policy questions send vector search results to the first completion", async (t) => {
  const vector = Array(768).fill(0.1);
  const policy = { title: "Returns", content: "Returns accepted within 7 days.", category: "return" };
  const question = "What is your return policy?";

  const embed = t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "http://127.0.0.1:11434/api/embed");
    assert.equal(JSON.parse(options.body).input, question);
    return Response.json({ embeddings: [vector] });
  });
  const aggregate = t.mock.method(KnowledgeBase, "aggregate", async (pipeline) => {
    assert.equal(pipeline[0].$vectorSearch.index, "knowledge_vector_index");
    assert.deepEqual(pipeline[0].$vectorSearch.filter, { isActive: true });
    assert.deepEqual(pipeline[0].$vectorSearch.queryVector, vector);
    assert.deepEqual(pipeline[1].$project, { embedding: 0 });
    return [policy];
  });
  const complete = t.mock.method(groq.chat.completions, "create", async ({ messages, tools }) => {
    assert.deepEqual(tools.map((tool) => tool.function.name), ["searchProducts", "retrieveKnowledge"]);
    const [callMessage, resultMessage] = messages.slice(-2);
    const [call] = callMessage.tool_calls;
    assert.equal(call.function.name, "retrieveKnowledge");
    assert.equal(resultMessage.role, "tool");
    assert.equal(resultMessage.tool_call_id, call.id);
    assert.deepEqual(JSON.parse(resultMessage.content), [policy]);
    return { choices: [{ message: { content: policy.content }, finish_reason: "stop" }] };
  });

  const result = await generateAiResponse(question, []);
  assert.equal(result.content, policy.content);
  assert.equal(result.toolCalls.length, 1);
  assert.equal(embed.mock.callCount(), 1);
  assert.equal(aggregate.mock.callCount(), 1);
  assert.equal(complete.mock.callCount(), 1);
});

test("greetings can be answered without a knowledge lookup", async (t) => {
  const embed = t.mock.method(globalThis, "fetch", async () => {
    throw new Error("Unexpected embedding request");
  });
  t.mock.method(groq.chat.completions, "create", async ({ messages }) => {
    assert.equal(messages.at(-1).role, "user");
    return { choices: [{ message: { content: "Hello!" }, finish_reason: "stop" }] };
  });

  const result = await generateAiResponse("Hi!", []);
  assert.equal(result.content, "Hello!");
  assert.deepEqual(result.toolCalls, []);
  assert.equal(embed.mock.callCount(), 0);
});

test("invalid Ollama vectors fail before vector search", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ embeddings: [[1]] }));
  await assert.rejects(generateEmbeddings("return policy"), {
    statusCode: 502,
    message: "Knowledge embedding service returned an invalid vector",
  });
});
