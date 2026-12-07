import mongoose, { Schema } from "mongoose";

const aiConversationSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: {
      type: String,
      trim: true,
      default: "New Conversation",
    },
  },
  {
    timestamps: true,
  },
);

aiConversationSchema.index({
  userId: 1,
  updatedAt: -1,
});

const AIConversation = mongoose.model(
  "AIConversation",
  aiConversationSchema,
);

export default AIConversation;