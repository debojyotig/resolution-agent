"use client";

import { useEffect, useRef, useState } from "react";
import { useChat } from "ai/react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import rehypeRaw from "rehype-raw";
import { Send, Sparkles, Code2, Database, Bot, XCircle, Trash2 } from "lucide-react";
import "highlight.js/styles/atom-one-dark.css";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { ToolCallCard } from "./ToolCallCard";
import { CodeBlock } from "./CodeBlock";
import { TypingIndicator } from "./TypingIndicator";

// Define a type for the model
type Model = {
  id: string;
  name: string;
  provider: "anthropic" | "openai";
};

interface ConversationHeaderProps {
  selectedModel: Model | null;
  showAvatar: boolean;
}

const ConversationHeader: React.FC<ConversationHeaderProps> = ({
  selectedModel,
  showAvatar,
}) => (
  <div className="p-0 flex flex-col sm:flex-row items-start sm:items-center justify-between pb-2 animate-fade-in">
    <div className="flex items-center space-x-4 mb-2 sm:mb-0">
      {showAvatar && (
        <>
          <Avatar className="w-10 h-10 border bg-primary">
            <AvatarFallback className="bg-primary text-primary-foreground">
              <Bot className="w-6 h-6" />
            </AvatarFallback>
          </Avatar>
          <div>
            <h3 className="text-sm font-medium leading-none">Resolution Agent</h3>
            <p className="text-sm text-muted-foreground">API Investigation Assistant</p>
          </div>
        </>
      )}
    </div>
    {selectedModel && (
      <div className="flex space-x-2 w-full sm:w-auto">
        <div className="px-3 py-1.5 text-xs bg-muted rounded-md text-muted-foreground">
          {selectedModel.name}
        </div>
      </div>
    )}
  </div>
);

function ChatArea() {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [showHeader, setShowHeader] = useState(false);
  const [showAvatar, setShowAvatar] = useState(false);
  const [selectedModel, setSelectedModel] = useState<Model | null>(null);
  const [isLoadingConfig, setIsLoadingConfig] = useState(true);

  // Load model configuration from API on mount
  useEffect(() => {
    const loadConfig = async () => {
      try {
        const response = await fetch('/api/config');
        const config = await response.json();

        // Determine provider - if using OpenRouter, provider is always "openai"
        const provider = config.llmProvider === 'openai' ? 'openai' : config.llmProvider;
        const modelId = provider === 'openai' ? config.openaiModel : config.anthropicModel;

        // Extract display name from model ID
        const modelName = modelId.includes('/')
          ? modelId.split('/')[1].replace(/-/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())
          : modelId.replace(/-/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase());

        setSelectedModel({
          id: modelId,
          name: modelName,
          provider: provider as "anthropic" | "openai",
        });
      } catch (error) {
        console.error('[ChatArea] Failed to load config:', error);
        // Fallback to default
        setSelectedModel({
          id: "gpt-4-turbo",
          name: "GPT-4 Turbo",
          provider: "openai",
        });
      } finally {
        setIsLoadingConfig(false);
      }
    };

    loadConfig();
  }, []);

  const { messages, input, handleInputChange, handleSubmit, isLoading, error, setMessages } =
    useChat({
      api: "/api/chat",
      streamProtocol: "data",
      body: {
        provider: selectedModel?.provider || "openai",
        modelId: selectedModel?.id || "gpt-4-turbo",
      },
      onResponse: (response) => {
        console.log("[ChatArea] Response received:", {
          status: response.status,
          statusText: response.statusText,
          headers: Object.fromEntries(response.headers.entries()),
        });
        if (!showHeader) setShowHeader(true);
        if (!showAvatar) setShowAvatar(true);
      },
      onError: (error) => {
        console.error("[ChatArea] Detailed error:", error);
        console.error("[ChatArea] Error message:", error.message);
        console.error("[ChatArea] Error name:", error.name);
        console.error("[ChatArea] Error stack:", error.stack);
        console.error("[ChatArea] Error cause:", (error as any).cause);
      },
      onFinish: (message) => {
        console.log("[ChatArea] Message finished:", {
          role: message.role,
          contentLength: message.content.length,
          toolInvocations: message.toolInvocations?.length || 0,
        });
      },
    });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(scrollToBottom, 100);
    }
  }, [messages]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (input.trim() !== "") {
        handleSubmit(e as any);
      }
    }
  };

  const handleTextareaChange = (
    event: React.ChangeEvent<HTMLTextAreaElement>
  ) => {
    const textarea = event.target;
    handleInputChange(event);

    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 300)}px`;
  };

  const handleClearConversation = () => {
    if (confirm("Are you sure you want to clear this conversation? This will reset the chat history and help prevent rate limits.")) {
      setMessages([]);
      setShowHeader(false);
      setShowAvatar(false);
      console.log("[ChatArea] Conversation cleared - React state reset");
    }
  };

  return (
    <Card className="flex-1 flex flex-col mb-4 mr-4 ml-4">
      <CardContent className="flex-1 flex flex-col overflow-hidden pt-4 px-4 pb-0">
        {showHeader && (
          <ConversationHeader
            selectedModel={selectedModel}
            showAvatar={showAvatar}
          />
        )}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full animate-fade-in-up">
              <Avatar className="w-16 h-16 mb-4 border bg-primary">
                <AvatarFallback className="bg-primary text-primary-foreground">
                  <Bot className="w-10 h-10" />
                </AvatarFallback>
              </Avatar>
              <h2 className="text-2xl font-semibold mb-8">
                Here&apos;s how I can help
              </h2>
              <div className="space-y-4 text-sm max-w-md">
                <div className="flex items-center gap-3">
                  <Database className="text-muted-foreground" />
                  <p className="text-muted-foreground">
                    Explore APIs and query multiple services to gather data across your supply chain
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Sparkles className="text-muted-foreground" />
                  <p className="text-muted-foreground">
                    Correlate data across different APIs to identify discrepancies and patterns
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Code2 className="text-muted-foreground" />
                  <p className="text-muted-foreground">
                    I can make up to 10 consecutive tool calls to investigate complex issues
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((message, index) => (
                <div key={message.id}>
                  <div
                    className={`flex items-start ${
                      message.role === "user" ? "justify-end" : ""
                    } ${
                      index === messages.length - 1 ? "animate-fade-in-up" : ""
                    }`}
                    style={{
                      animationDuration: "300ms",
                      animationFillMode: "backwards",
                    }}
                  >
                    {message.role === "assistant" && (
                      <Avatar className="w-8 h-8 mr-2 border bg-primary">
                        <AvatarFallback className="bg-primary text-primary-foreground">
                          <Bot className="w-5 h-5" />
                        </AvatarFallback>
                      </Avatar>
                    )}
                    <div
                      className={`p-4 rounded-lg text-sm max-w-[65%] ${
                        message.role === "user"
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "bg-gradient-to-br from-slate-50 to-blue-50/50 dark:from-slate-900 dark:to-blue-950/20 border border-slate-200 dark:border-slate-800 shadow-sm"
                      }`}
                    >
                      {message.role === "assistant" ? (
                        <div className="prose prose-sm dark:prose-invert max-w-none prose-headings:font-bold prose-h1:text-xl prose-h2:text-lg prose-h3:text-base prose-p:leading-relaxed prose-a:text-blue-600 dark:prose-a:text-blue-400 prose-a:no-underline hover:prose-a:underline prose-strong:text-slate-900 dark:prose-strong:text-slate-100 prose-strong:font-semibold prose-code:text-pink-600 dark:prose-code:text-pink-400 prose-code:bg-pink-50 dark:prose-code:bg-pink-950/30 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:font-mono prose-code:text-xs prose-pre:bg-slate-900 dark:prose-pre:bg-slate-950 prose-pre:shadow-lg prose-ul:list-disc prose-ol:list-decimal prose-li:marker:text-blue-500 dark:prose-li:marker:text-blue-400">
                          <ReactMarkdown
                            rehypePlugins={[rehypeRaw, rehypeHighlight]}
                            components={{
                              code: ({ node, className, children, ...props }: any) => {
                                const match = /language-(\w+)/.exec(className || "");
                                const code = String(children).replace(/\n$/, "");
                                const inline = !className;
                                return !inline && match ? (
                                  <CodeBlock code={code} language={match[1]} />
                                ) : (
                                  <CodeBlock code={code} inline={true} />
                                );
                              },
                              h1: ({ node, ...props }) => (
                                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-3 pb-2 border-b border-slate-200 dark:border-slate-700" {...props} />
                              ),
                              h2: ({ node, ...props }) => (
                                <h2 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-2 mt-4" {...props} />
                              ),
                              h3: ({ node, ...props }) => (
                                <h3 className="text-base font-semibold text-slate-700 dark:text-slate-300 mb-2 mt-3" {...props} />
                              ),
                              p: ({ node, ...props }) => (
                                <p className="mb-3 leading-relaxed text-slate-700 dark:text-slate-300" {...props} />
                              ),
                              ul: ({ node, ...props }) => (
                                <ul className="space-y-1.5 mb-3 ml-4" {...props} />
                              ),
                              ol: ({ node, ...props }) => (
                                <ol className="space-y-1.5 mb-3 ml-4" {...props} />
                              ),
                              li: ({ node, ...props }) => (
                                <li className="text-slate-700 dark:text-slate-300 leading-relaxed" {...props} />
                              ),
                              strong: ({ node, ...props }) => (
                                <strong className="font-semibold text-slate-900 dark:text-slate-100" {...props} />
                              ),
                              em: ({ node, ...props }) => (
                                <em className="italic text-slate-600 dark:text-slate-400" {...props} />
                              ),
                              a: ({ node, ...props }) => (
                                <a className="text-blue-600 dark:text-blue-400 hover:underline font-medium" {...props} />
                              ),
                              blockquote: ({ node, ...props }) => (
                                <blockquote className="border-l-4 border-blue-500 pl-4 py-2 my-3 bg-blue-50/50 dark:bg-blue-950/20 italic text-slate-600 dark:text-slate-400" {...props} />
                              ),
                            }}
                          >
                            {message.content}
                          </ReactMarkdown>
                        </div>
                      ) : (
                        <div className="whitespace-pre-wrap">{message.content}</div>
                      )}
                    </div>
                  </div>
                  {/* Display tool invocations */}
                  {message.toolInvocations && message.toolInvocations.length > 0 && (
                    <div className="mt-2 pl-10 space-y-2">
                      {message.toolInvocations.map((tool: any) => (
                        <ToolCallCard key={tool.toolCallId} toolCall={tool} />
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {isLoading && <TypingIndicator />}
              {error && (
                <div className="bg-destructive/10 border border-destructive text-destructive p-4 rounded-lg text-sm space-y-2">
                  <div className="flex items-center gap-2 font-semibold">
                    <XCircle className="w-4 h-4" />
                    <span>Error Occurred</span>
                  </div>
                  <div className="text-sm">
                    <strong>Message:</strong> {error.message || "Unknown error"}
                  </div>
                  {(error as any).cause && (
                    <div className="text-sm">
                      <strong>Cause:</strong> {String((error as any).cause)}
                    </div>
                  )}
                  <details className="text-xs mt-2">
                    <summary className="cursor-pointer hover:underline">Technical Details</summary>
                    <pre className="mt-2 p-2 bg-destructive/5 rounded overflow-x-auto">
{`Error Type: ${error.name || "Error"}
Message: ${error.message || "Unknown"}
Stack: ${error.stack || "No stack trace available"}`}
                    </pre>
                  </details>
                  <p className="text-xs text-muted-foreground mt-2">
                    💡 Tip: Check the browser console (F12) for more details
                  </p>
                </div>
              )}
              <div ref={messagesEndRef} style={{ height: "1px" }} />
            </div>
          )}
        </div>
      </CardContent>

      <CardFooter className="p-4 pt-0">
        <form
          onSubmit={handleSubmit}
          className="flex flex-col w-full relative bg-background border rounded-xl focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2"
        >
          <Textarea
            value={input}
            onChange={handleTextareaChange}
            onKeyDown={handleKeyDown}
            placeholder="Ask about APIs, correlate data, or explore services..."
            disabled={isLoading}
            className="resize-none min-h-[44px] bg-background border-0 p-3 rounded-xl shadow-none focus-visible:ring-0"
            rows={1}
          />
          <div className="flex justify-between items-center p-3">
            {messages.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleClearConversation}
                disabled={isLoading}
                className="gap-2 text-muted-foreground hover:text-destructive hover:border-destructive"
              >
                <Trash2 className="h-4 w-4" />
                Clear Chat
              </Button>
            )}
            <div className={messages.length === 0 ? "ml-auto" : ""}>
              <Button
                type="submit"
                disabled={isLoading || input.trim() === ""}
                className="gap-2"
                size="sm"
              >
                {isLoading ? (
                  <div className="animate-spin h-5 w-5 border-t-2 border-white rounded-full" />
                ) : (
                  <>
                    Send Message
                    <Send className="h-4 w-4" />
                  </>
                )}
              </Button>
            </div>
          </div>
        </form>
      </CardFooter>
    </Card>
  );
}

export default ChatArea;
