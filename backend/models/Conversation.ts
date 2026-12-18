import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IConversation extends Document {
  userId: Types.ObjectId;
  conversationTitle: string;
  activeContext: {
    destination?: string;
    originCity?: string;
    durationDays?: number;
    travelers?: number;
    budgetLimit?: number;
    travelStyle?: 'budget' | 'balanced' | 'comfort';
    tripId?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const ConversationSchema = new Schema<IConversation>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    conversationTitle: { type: String, required: true, trim: true, maxlength: 140 },
    activeContext: {
      destination: String,
      originCity: String,
      durationDays: Number,
      travelers: Number,
      budgetLimit: Number,
      travelStyle: { type: String, enum: ['budget', 'balanced', 'comfort'] },
      tripId: String,
    },
  },
  { timestamps: true }
);

ConversationSchema.index({ userId: 1, updatedAt: -1 });

export const Conversation =
  mongoose.models.Conversation || mongoose.model<IConversation>('Conversation', ConversationSchema);
