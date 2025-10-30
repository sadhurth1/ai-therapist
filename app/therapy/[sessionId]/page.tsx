'use client';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bot,
  Loader2,
  MessagesSquare,
  PlusCircle,
  Send,
  Sparkles,
  User,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import ReactMarkDown from 'react-markdown';
import { useParams, useRouter } from 'next/navigation';
import {
  createChatSession,
  sendChatMessage,
  getChatHistory,
  ChatMessage,
  getAllChatSessions,
  ChatSession,
} from '@/lib/api/chat';
import { formatDistanceToNow } from 'date-fns';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useSession } from '@/lib/contexts/session-context';

interface StressPrompt {
  trigger: string;
  activity: {
    type: 'breathing' | 'garden' | 'forest' | 'waves';
    title: string;
    description: string;
  };
}

const glowAnimation = {
  initial: { opacity: 0.5, scale: 1 },
  animate: {
    opacity: [0.5, 1, 0.5],
    scale: [1, 1.05, 1],
    transition: { duration: 3, repeat: Infinity, ease: 'easeInOut' },
  },
};

export default function TherapyPage() {
  const params = useParams();
  const router = useRouter();
  const { user, loading: sessionLoading, isAuthenticated } = useSession();
const [mounted, setMounted] = useState(false);
  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isChatPaused] = useState(false);
  const [stressPrompt, setStressPrompt] = useState<StressPrompt | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(
    params.sessionId as string
  );
  const [sessions, setSessions] = useState<ChatSession[]>([]);

  // Redirect if not authenticated
  useEffect(() => {
    if (!sessionLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [sessionLoading, isAuthenticated, router]);

  const handleNewSession = async () => {
    try {
      setIsLoading(true);
      const newSessionId = await createChatSession();

      const newSession: ChatSession = {
        sessionId: newSessionId,
        messages: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      setSessions((prev) => [newSession, ...prev]);
      setSessionId(newSessionId);
      setMessages([]);

      window.history.pushState({}, '', `/therapy/${newSessionId}`);
    } catch (error) {
      console.error('Failed to create new session:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Load chat history
  useEffect(() => {
    if (!isAuthenticated || sessionLoading) return;

    const initChat = async () => {
      try {
        setIsLoading(true);
        if (!sessionId || sessionId === 'new') {
          
          const newSessionId = await createChatSession();
          setSessionId(newSessionId);
          window.history.pushState({}, '', `/therapy/${newSessionId}`);
        } else {
          const history = await getChatHistory(sessionId);
          if (Array.isArray(history)) {
            setMessages(
              history.map((msg) => ({
                ...msg,
                timestamp: new Date(msg.timestamp),
              }))
            );
          } else {
            setMessages([]);
          }
        }
      } catch (err) {
        console.error('Failed to initialise chat:', err);
        setMessages([
          {
            role: 'assistant',
            content:
              'I’m having trouble loading your session. Please refresh the page.',
            timestamp: new Date(),
          },
        ]);
      } finally {
        setIsLoading(false);
      }
    };

    initChat();
  }, [sessionId, isAuthenticated, sessionLoading]);

  // Load all sessions
 useEffect(() => {
    if (!isAuthenticated || sessionLoading) return;

    const loadSessions = async () => {
      try {
        const allSessions = await getAllChatSessions();
        setSessions(allSessions);
      } catch (err) {
        console.log('Failed to load sessions:', err);
      }
    };

    loadSessions();
  }, [messages, isAuthenticated, sessionLoading]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  useEffect(() => {
    if (!isTyping) scrollToBottom();
  }, [messages, isTyping]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Form submitted');

    const currentMessage = message.trim();
    if (!currentMessage || isTyping || isChatPaused || !sessionId) {
      console.log("Submission blocked:", {
        noMessage: !currentMessage,
        isTyping,
        isChatPaused,
        noSessionId: !sessionId,
      });
      return;
    }
    console.log('Current message:', currentMessage);
    console.log('Session ID:', sessionId);
    console.log('Is typing:', isTyping);
    console.log('Is chat paused:', isChatPaused);
    setMessage('');
    setIsTyping(true);

    try {
    //add user message
    const userMessage: ChatMessage = {
      role: 'user',
      content: currentMessage,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);

    //check for stress signals
    const stressCheck = detectStressSignals(currentMessage);
    if (stressCheck) {
      setStressPrompt(stressCheck);
      setIsTyping(false);
      return;
    }
  console.log("Sending message to API...");
    
      const response = await sendChatMessage(sessionId, currentMessage);
      console.log('sendChatMessage response:', response);

      const aiResponse =
        typeof response === 'string' ? JSON.parse(response) : response;
         console.log("Parsed AI response:", aiResponse);


      const assistantMessage: ChatMessage = {
        role: 'assistant',
        content:
          aiResponse?.response ||
          aiResponse?.message ||
          "I'm here to support you. Tell me more about what's on your mind.",
        timestamp: new Date(),
        //metadata: aiResponse?.metadata || {},
        metadata: {
          analysis: aiResponse.analysis || {
            emotionalState: "neutral",
            riskLevel: 0,
            themes: [],
            recommendedApproach: "supportive",
            progressIndicators: [],
          },
          technique: aiResponse.metadata?.technique || "supportive",
          goal: aiResponse.metadata?.currentGoal || "Provide support",
          progress: aiResponse.metadata?.progress || {
            emotionalState: "neutral",
            riskLevel: 0,
          },
        },
      };
 console.log("Created assistant message:", assistantMessage);
      setMessages((prev) => [...prev, assistantMessage]);
      setIsTyping(false);
      scrollToBottom();
    } catch (err) {
      //error ------------------------------
      console.error('Error sending message(here?):', err);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            'I’m having trouble connecting right now. Please try again later.',
          timestamp: new Date(),
        },
      ]);
      setIsTyping(false);
    } /*finally {
      setIsTyping(false);
      scrollToBottom();
    }*/
  };
  useEffect(()=>{
    setMounted(true);
  },[]);

  if (!mounted || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  const handleSessionSelect = async (selectedSessionId: string) => {
    if (selectedSessionId === sessionId) return;
    try {
      setIsLoading(true);
      const history = await getChatHistory(selectedSessionId);
      if (Array.isArray(history)) {
        setMessages(
          history.map((msg) => ({
            ...msg,
            timestamp: new Date(msg.timestamp),
          }))
        );
        setSessionId(selectedSessionId);
        window.history.pushState({}, '', `/therapy/${selectedSessionId}`);
      }
    } catch (err) {
      console.log('Failed to load session:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const detectStressSignals = (message: string): StressPrompt | null => {
    const stressKeywords = [
      'stress',
      'anxiety',
      'worried',
      'panic',
      'overwhelmed',
      'nervous',
      'tense',
      'pressure',
      "can't cope",
      'exhausted',
    ];

    const lowercaseMsg = message.toLowerCase();
    const foundKeyword = stressKeywords.find((kw) => lowercaseMsg.includes(kw));

    if (foundKeyword) {
      const activities = [
        {
          type: 'breathing' as const,
          title: 'Breathing Exercise',
          description: 'Follow calming breathing exercises with guidance.',
        },
        {
          type: 'garden' as const,
          title: 'Zen Garden',
          description: 'Create your peaceful digital space.',
        },
        {
          type: 'forest' as const,
          title: 'Mindful Forest',
          description: 'Take a mindful walk through a virtual forest.',
        },
        {
          type: 'waves' as const,
          title: 'Ocean Waves',
          description: 'Match your breath with gentle ocean waves.',
        },
      ];

      return {
        trigger: foundKeyword,
        activity: activities[Math.floor(Math.random() * activities.length)],
      };
    }
    return null;
  };

  if (sessionLoading)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin" />
        <p className="ml-2 text-muted-foreground">Loading session...</p>
      </div>
    );

  if (!isAuthenticated)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin" />
        <p className="ml-2 text-muted-foreground">Redirecting to login...</p>
      </div>
    );

  return (
    <div className="relative max-w-7xl mx-auto px-4">
      <div className="flex h-[calc(100vh-4rem)] mt-20 gap-6">
        {/* Sidebar */}
        <div className="w-80 flex flex-col border-r bg-muted/30">
          <div className="p-4 border-b">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Chat Sessions</h2>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleNewSession}
                disabled={isLoading}
              >
                {isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <PlusCircle className="w-5 h-5" />
                )}
              </Button>
            </div>
            <Button
              variant="outline"
              className="w-full justify-start gap-2"
              onClick={handleNewSession}
              disabled={isLoading}
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <MessagesSquare className="w-4 h-4" />
              )}
              New Session
            </Button>
          </div>

          <ScrollArea className="flex-1 p-4">
            <div className="space-y-4">
              {sessions.map((session) => (
                <div
                  key={session.sessionId}
                  className={cn(
                    'p-3 rounded-lg text-sm cursor-pointer hover:bg-primary/5 transition-colors',
                    session.sessionId === sessionId
                      ? 'bg-primary/10 text-primary'
                      : 'bg-secondary/10'
                  )}
                  onClick={() => handleSessionSelect(session.sessionId)}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <MessagesSquare className="w-4 h-4" />
                    <span className="font-medium">
                      {session.messages[0]?.content.slice(0, 30) || 'New Chat'}
                    </span>
                  </div>
                  <p className="line-clamp-2 text-muted-foreground">
                    {session.messages[session.messages.length - 1]?.content ||
                      'No messages yet'}
                  </p>
                  <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
                    <span>{session.messages.length} messages</span>
                    <span>
                      {(() => {
                        try {
                          const date = new Date(session.updatedAt);
                          return isNaN(date.getTime())
                            ? 'Just now'
                            : formatDistanceToNow(date, { addSuffix: true });
                        } catch {
                          return 'Just now';
                        }
                      })()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>

        {/* Chat Area */}
        <div className="flex-1 flex flex-col overflow-hidden bg-white dark:bg-background rounded-lg border">
          {/* Header */}
          <div className="p-4 border-b flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-semibold">AI Therapist</h2>
                <p className="text-sm text-muted-foreground">
                  {messages.length} messages
                </p>
              </div>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto scroll-smooth">
            <div className="max-w-3xl mx-auto">
              <AnimatePresence initial={false}>
                {messages.map((msg) => (
                  <motion.div
                    key={msg.timestamp.toISOString()}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className={cn(
                      'px-6 py-8',
                      msg.role === 'assistant' ? 'bg-muted/30' : 'bg-background'
                    )}
                  >
                    <div className="flex gap-4">
                      <div className="w-8 h-8 shrink-0 mt-1">
                        {msg.role === 'assistant' ? (
                          <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center ring-1 ring-primary/20">
                            <Bot className="w-5 h-5" />
                          </div>
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center">
                            <User className="w-5 h-5" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 space-y-2 overflow-hidden min-h-[2rem]">
                        <p className="font-medium text-sm">
                          {msg.role === 'assistant' ? 'AI Therapist' : 'You'}
                        </p>
                        <div className="prose prose-sm dark:prose-invert leading-relaxed">
                          <ReactMarkDown>{msg.content}</ReactMarkDown>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

              {isTyping && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="px-6 py-8 gap-4 bg-muted/30"
                >
                  <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center ring-1 ring-primary/20">
                    <Loader2 className="w-4 h-4 animate-spin" />
                  </div>
                  <p className="text-sm text-muted-foreground">Typing...</p>
                </motion.div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* ✅ Fixed form  before the div=border-t bg-background/50 backdrop-blur p-4 */}
          <div className="border-t bg-background/50 backdrop-blur p-4">
            <form
              onSubmit={handleSubmit}
              className="max-w-3xl mx-auto flex gap-4 items-end relative"
            >
              <div className="flex-1 relative group">
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={
                    isChatPaused
                      ? 'Complete the activity to continue'
                      : 'Ask me anything...'
                  }
                  className={cn(
                    'w-full resize-none rounded-2xl border bg-background p-3 pr-12 min-h-[48px] max-h-[200px]',
                    'focus:outline-none focus:ring-2 focus:ring-primary/50',
                    'placeholder:text-muted-foreground/70',
                    (isTyping || isChatPaused) &&
                      'opacity-50 cursor-not-allowed'
                  )}
                  rows={1}
                  disabled={isTyping || isChatPaused}
                />
                <Button
                  type="submit"
                  size="icon"
                  className={cn(
                    'absolute right-1.5 bottom-3.5 h-[36px] w-[36px] rounded-xl',
                    'bg-primary hover:bg-primary/90 shadow-sm shadow-primary/20',
                    (isTyping || isChatPaused || !message.trim()) &&
                      'opacity-50 cursor-not-allowed',
                    'group-hover:scale-105 group-focus-within:scale-105'
                  )}
                  disabled={isTyping || isChatPaused || !message.trim()}
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
