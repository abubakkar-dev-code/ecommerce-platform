import mongoose, { Schema } from "mongoose";

const aiMessageSchema = new Schema(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: "AIConversation",
      required: true,
    },
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  },
);

aiMessageSchema.index({
  conversationId: 1,
  createdAt: -1,
  _id: -1,
});

const AIMessage = mongoose.model(
  "AIMessage",
  aiMessageSchema,
);

export default AIMessage;