import React, { createContext, useCallback, useContext, useState } from 'react';
import {
  ChatMessageItem,
  ConversationSummary,
  OrchestratedResponsePayload,
  PageRoute,
} from '../types/tripwise';
import { useAuth } from './AuthContext';

export interface ActivePageContext {
  page: PageRoute;
  destination?: string;
  tripId?: string;
  budgetLimit?: number;
  durationDays?: number;
}

interface AIAssistantContextValue {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  messages: ChatMessageItem[];
  isLoading: boolean;
  conversationId: string | null;
  conversations: ConversationSummary[];
  fallbackBanner: string | null;
  pageContext: ActivePageContext;
  setPageContext: (ctx: ActivePageContext) => void;
  sendMessage: (text: string, overrides?: Record<string, unknown>) => Promise<void>;
  openWithPrompt: (text: string, overrides?: Record<string, unknown>) => void;
  startNewConversation: () => void;
  clearActiveConversation: () => Promise<void>;
  loadConversations: () => Promise<void>;
  selectConversation: (id: string) => Promise<void>;
  onTripSavedCallback: (() => void) | null;
  setOnTripSavedCallback: (cb: (() => void) | null) => void;
}

const AIAssistantContext = createContext<AIAssistantContextValue | null>(null);

const WELCOME_MESSAGE: ChatMessageItem = {
  id: 'welcome-msg',
  role: 'assistant',
  content:
    'Welcome to TripWise. Ask me to plan a multi-day trip under a budget, recommend Indian destinations, optimize trip costs, customize an itinerary day, or build a packing checklist.',
  agentName: 'Travel Assistant Agent',
  agentsInvolved: ['Travel Assistant Agent'],
  structuredData: {
    message: '',
    budgetCurrency: 'INR',
    suggestions: [
      'Plan a 4-day Goa trip under ₹20,000',
      'Suggest mountain destinations under ₹12,000 for a couple',
      'Create a 3-day itinerary for Ooty',
      'I am travelling to Manali for five days. What should I pack?',
    ],
  },
  createdAt: new Date().toISOString(),
};

export function AIAssistantProvider({ children }: { children: React.ReactNode }) {
  const { authFetch, token } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessageItem[]>([WELCOME_MESSAGE]);
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [fallbackBanner, setFallbackBanner] = useState<string | null>(null);
  const [pageContext, setPageContext] = useState<ActivePageContext>({ page: 'home' });
  const [onTripSavedCallback, setOnTripSavedCallback] = useState<(() => void) | null>(null);

  const loadConversations = useCallback(async () => {
    if (!token) {
      setConversations([]);
      return;
    }
    try {
      const res = await authFetch('/api/ai/conversations');
      if (res.ok) {
        const data = await res.json();
        setConversations(data.conversations || []);
      }
    } catch {
      // Ignore transient load errors
    }
  }, [authFetch, token]);

  const selectConversation = useCallback(
    async (id: string) => {
      if (!token) return;
      setIsLoading(true);
      try {
        const res = await authFetch(`/api/ai/conversations/${id}`);
        if (res.ok) {
          const data = await res.json();
          setConversationId(id);
          const mapped: ChatMessageItem[] = (data.messages || []).map(
            (m: {
              _id: string;
              role: 'user' | 'assistant';
              content: string;
              agentName: string;
              agentsInvolved?: string[];
              intent?: string;
              fallbackUsed?: boolean;
              structuredData?: OrchestratedResponsePayload['response'];
              createdAt: string;
            }) => ({
              id: m._id,
              role: m.role,
              content: m.content,
              agentName: m.agentName,
              agentsInvolved: m.agentsInvolved,
              intent: m.intent,
              fallbackUsed: m.fallbackUsed,
              structuredData: m.structuredData,
              createdAt: m.createdAt,
            })
          );
          setMessages(mapped.length > 0 ? mapped : [WELCOME_MESSAGE]);
        }
      } finally {
        setIsLoading(false);
      }
    },
    [authFetch, token]
  );

  const sendMessage = useCallback(
    async (text: string, overrides?: Record<string, unknown>) => {
      const trimmed = text.trim();
      if (!trimmed || isLoading) return;

      const userMsg: ChatMessageItem = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: trimmed,
        agentName: 'User',
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, userMsg]);
      setIsLoading(true);

      try {
        const res = await authFetch('/api/ai/chat', {
          method: 'POST',
          body: JSON.stringify({
            message: trimmed,
            conversationId,
            contextOverrides: {
              destination: pageContext.destination,
              tripId: pageContext.tripId,
              budgetLimit: pageContext.budgetLimit,
              durationDays: pageContext.durationDays,
              pageContext: pageContext.page,
              ...(overrides || {}),
            },
          }),
        });

        const data = (await res.json()) as OrchestratedResponsePayload & { error?: string };
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'AI Assistant could not complete this request.');
        }

        if (token && data.conversationId && data.conversationId !== 'ephemeral-session') {
          setConversationId(data.conversationId);
          void loadConversations();
        }

        if (data.fallbackUsed) {
          setFallbackBanner(
            'Deterministic fallback mode active: using MongoDB destination records and verified backend calculators.'
          );
        } else {
          setFallbackBanner(null);
        }

        const aiMsg: ChatMessageItem = {
          id: `ai-${Date.now()}`,
          role: 'assistant',
          content: data.response.message,
          agentName: data.handledBy,
          agentsInvolved: data.agentsInvolved,
          intent: data.intent,
          fallbackUsed: data.fallbackUsed,
          fallbackReason: data.fallbackReason,
          requiresConfirmation: data.requiresConfirmation,
          structuredData: data.response,
          createdAt: new Date().toISOString(),
        };

        setMessages((prev) => [...prev, aiMsg]);
      } catch (err) {
        const errMsg: ChatMessageItem = {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content:
            err instanceof Error
              ? err.message
              : 'Unable to reach TripWise orchestrator right now.',
          agentName: 'Travel Assistant Agent',
          createdAt: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, errMsg]);
      } finally {
        setIsLoading(false);
      }
    },
    [authFetch, conversationId, isLoading, loadConversations, pageContext, token]
  );

  const openWithPrompt = useCallback(
    (text: string, overrides?: Record<string, unknown>) => {
      setIsOpen(true);
      void sendMessage(text, overrides);
    },
    [sendMessage]
  );

  const startNewConversation = useCallback(() => {
    setConversationId(null);
    setFallbackBanner(null);
    setMessages([WELCOME_MESSAGE]);
  }, []);

  const clearActiveConversation = useCallback(async () => {
    if (token && conversationId) {
      try {
        await authFetch(`/api/ai/conversations/${conversationId}`, {
          method: 'DELETE',
        });
        await loadConversations();
      } catch {
        // Ignore delete failure
      }
    }
    startNewConversation();
  }, [authFetch, conversationId, loadConversations, startNewConversation, token]);

  return (
    <AIAssistantContext.Provider
      value={{
        isOpen,
        setIsOpen,
        messages,
        isLoading,
        conversationId,
        conversations,
        fallbackBanner,
        pageContext,
        setPageContext,
        sendMessage,
        openWithPrompt,
        startNewConversation,
        clearActiveConversation,
        loadConversations,
        selectConversation,
        onTripSavedCallback,
        setOnTripSavedCallback,
      }}
    >
      {children}
    </AIAssistantContext.Provider>
  );
}

export function useAIAssistant() {
  const ctx = useContext(AIAssistantContext);
  if (!ctx) throw new Error('useAIAssistant must be used inside AIAssistantProvider');
  return ctx;
}
