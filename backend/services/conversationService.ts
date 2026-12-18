import { Types } from 'mongoose';
import { AgentExecution, IAgentExecution } from '../models/AgentExecution.js';
import { Conversation, IConversation } from '../models/Conversation.js';
import { IMessage, Message } from '../models/Message.js';

export async function getOrCreateConversation(params: {
  userId: string;
  conversationId?: string | null;
  titleSeed: string;
}): Promise<IConversation> {
  const userObjId = new Types.ObjectId(params.userId);

  if (params.conversationId && Types.ObjectId.isValid(params.conversationId)) {
    const existing = await Conversation.findOne({
      _id: new Types.ObjectId(params.conversationId),
      userId: userObjId,
    });
    if (existing) {
      return existing;
    }
  }

  const title =
    params.titleSeed.trim().slice(0, 64) + (params.titleSeed.trim().length > 64 ? '…' : '');
  return await Conversation.create({
    userId: userObjId,
    conversationTitle: title || 'New Trip Consultation',
    activeContext: {},
  });
}

export async function updateConversationContext(
  userId: string,
  conversationId: string,
  contextPatch: Record<string, unknown>
): Promise<void> {
  if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(conversationId)) return;
  const cleanedPatch: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(contextPatch)) {
    if (val !== undefined && val !== null && val !== '') {
      cleanedPatch[`activeContext.${key}`] = val;
    }
  }
  if (Object.keys(cleanedPatch).length === 0) return;

  await Conversation.updateOne(
    { _id: new Types.ObjectId(conversationId), userId: new Types.ObjectId(userId) },
    { $set: cleanedPatch }
  );
}

export async function getRecentMessages(
  userId: string,
  conversationId: string,
  limit = 8
): Promise<IMessage[]> {
  if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(conversationId)) return [];
  const rows = (await Message.find({
    userId: new Types.ObjectId(userId),
    conversationId: new Types.ObjectId(conversationId),
  })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean()) as unknown as IMessage[];
  return rows.reverse();
}

export async function saveMessage(params: {
  userId: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  agentName: string;
  agentsInvolved?: string[];
  intent?: string;
  structuredData?: Record<string, unknown>;
  fallbackUsed?: boolean;
}): Promise<IMessage> {
  const msg = await Message.create({
    userId: new Types.ObjectId(params.userId),
    conversationId: new Types.ObjectId(params.conversationId),
    role: params.role,
    content: params.content,
    agentName: params.agentName,
    agentsInvolved: params.agentsInvolved || [params.agentName],
    intent: params.intent,
    structuredData: params.structuredData,
    fallbackUsed: params.fallbackUsed ?? false,
  });

  await Conversation.updateOne(
    { _id: new Types.ObjectId(params.conversationId), userId: new Types.ObjectId(params.userId) },
    { $set: { updatedAt: new Date() } }
  );

  return msg;
}

export async function listUserConversations(userId: string): Promise<IConversation[]> {
  if (!Types.ObjectId.isValid(userId)) return [];
  return (await Conversation.find({ userId: new Types.ObjectId(userId) })
    .sort({ updatedAt: -1 })
    .limit(30)
    .lean()) as unknown as IConversation[];
}

export async function getConversationWithMessages(userId: string, conversationId: string) {
  if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(conversationId)) {
    return null;
  }
  const conversation = await Conversation.findOne({
    _id: new Types.ObjectId(conversationId),
    userId: new Types.ObjectId(userId),
  }).lean();
  if (!conversation) return null;

  const messages = await Message.find({
    conversationId: new Types.ObjectId(conversationId),
    userId: new Types.ObjectId(userId),
  })
    .sort({ createdAt: 1 })
    .lean();

  return { conversation, messages };
}

export async function deleteUserConversation(userId: string, conversationId: string): Promise<boolean> {
  if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(conversationId)) {
    return false;
  }
  const deleted = await Conversation.findOneAndDelete({
    _id: new Types.ObjectId(conversationId),
    userId: new Types.ObjectId(userId),
  });
  if (!deleted) return false;

  await Message.deleteMany({
    conversationId: new Types.ObjectId(conversationId),
    userId: new Types.ObjectId(userId),
  });
  await AgentExecution.deleteMany({
    conversationId: new Types.ObjectId(conversationId),
    userId: new Types.ObjectId(userId),
  });

  return true;
}

export interface ExecutionLogInput {
  userId?: string;
  conversationId?: string;
  intent: string;
  agentName: string;
  inputSummary: string;
  executionStatus: 'success' | 'fallback' | 'error' | 'timeout';
  executionDuration: number;
  outputSummary: string;
  errorMessage?: string;
}

export async function recordAgentExecutions(logs: ExecutionLogInput[]): Promise<void> {
  if (logs.length === 0) return;
  const docs = logs.map((l) => ({
    userId: l.userId && Types.ObjectId.isValid(l.userId) ? new Types.ObjectId(l.userId) : undefined,
    conversationId:
      l.conversationId && Types.ObjectId.isValid(l.conversationId)
        ? new Types.ObjectId(l.conversationId)
        : undefined,
    intent: l.intent,
    agentName: l.agentName,
    inputSummary: l.inputSummary.slice(0, 480),
    executionStatus: l.executionStatus,
    executionDuration: Math.max(0, Math.round(l.executionDuration)),
    outputSummary: l.outputSummary.slice(0, 780),
    errorMessage: l.errorMessage?.slice(0, 480),
  }));
  await AgentExecution.insertMany(docs);
}

export async function getUserAgentExecutions(
  userId: string,
  conversationId?: string
): Promise<IAgentExecution[]> {
  if (!Types.ObjectId.isValid(userId)) return [];
  const query: Record<string, unknown> = { userId: new Types.ObjectId(userId) };
  if (conversationId && Types.ObjectId.isValid(conversationId)) {
    query.conversationId = new Types.ObjectId(conversationId);
  }
  return (await AgentExecution.find(query)
    .sort({ createdAt: -1 })
    .limit(40)
    .lean()) as unknown as IAgentExecution[];
}
