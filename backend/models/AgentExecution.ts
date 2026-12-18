import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IAgentExecution extends Document {
  userId?: Types.ObjectId;
  conversationId?: Types.ObjectId;
  intent: string;
  agentName: string;
  inputSummary: string;
  executionStatus: 'success' | 'fallback' | 'error' | 'timeout';
  executionDuration: number;
  outputSummary: string;
  errorMessage?: string;
  createdAt: Date;
}

const AgentExecutionSchema = new Schema<IAgentExecution>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation', index: true },
    intent: { type: String, required: true },
    agentName: { type: String, required: true, index: true },
    inputSummary: { type: String, required: true, maxlength: 500 },
    executionStatus: {
      type: String,
      enum: ['success', 'fallback', 'error', 'timeout'],
      required: true,
      index: true,
    },
    executionDuration: { type: Number, required: true, min: 0 },
    outputSummary: { type: String, required: true, maxlength: 800 },
    errorMessage: { type: String, maxlength: 500 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

AgentExecutionSchema.index({ userId: 1, createdAt: -1 });
AgentExecutionSchema.index({ conversationId: 1, createdAt: 1 });

export const AgentExecution =
  mongoose.models.AgentExecution || mongoose.model<IAgentExecution>('AgentExecution', AgentExecutionSchema);
