"use client";

import { useEffect, useRef, useState } from "react";
import { useChat } from "ai/react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import rehypeRaw from "rehype-raw";
import { Send, ChevronDown, Sparkles, Code2, Database, Bot } from "lucide-react";
import "highlight.js/styles/atom-one-dark.css";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  selectedModel: Model;
  setSelectedModel: (model: Model) => void;
  models: Model[];
  showAvatar: boolean;
}

const ConversationHeader: React.FC<ConversationHeaderProps> = ({
  selectedModel,
  setSelectedModel,
  models,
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
    <div className="flex space-x-2 w-full sm:w-auto">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="flex-grow text-muted-foreground sm:flex-grow-0"
          >
            {selectedModel.name}
            <ChevronDown className="ml-2 h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          {models.map((model) => (
            <DropdownMenuItem
              key={model.id}
              onSelect={() => setSelectedModel(model)}
            >
              {model.name}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  </div>
);

function ChatArea() {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [showHeader, setShowHeader] = useState(false);
  const [showAvatar, setShowAvatar] = useState(false);
  const [selectedModel, setSelectedModel] = useState<Model>({
    id: "claude-3-5-sonnet-20241022",
    name: "Claude 3.5 Sonnet",
    provider: "anthropic",
  });

  const models: Model[] = [
    {
      id: "claude-3-5-sonnet-20241022",
      name: "Claude 3.5 Sonnet",
      provider: "anthropic",
    },
    {
      id: "claude-3-haiku-20240307",
      name: "Claude 3 Haiku",
      provider: "anthropic",
    },
    {
      id: "gpt-4-turbo",
      name: "GPT-4 Turbo",
      provider: "openai",
    },
  ];

  const { messages, input, handleInputChange, handleSubmit, isLoading, error } =
    useChat({
      api: "/api/chat",
      streamProtocol: "data",
      body: {
        provider: selectedModel.provider,
        modelId: selectedModel.id,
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

  return (
    <Card className="flex-1 flex flex-col mb-4 mr-4 ml-4">
      <CardContent className="flex-1 flex flex-col overflow-hidden pt-4 px-4 pb-0">
        {showHeader && (
          <ConversationHeader
            selectedModel={selectedModel}
            setSelectedModel={setSelectedModel}
            models={models}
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
                      className={`p-3 rounded-md text-sm max-w-[65%] ${
                        message.role === "user"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted border"
                      }`}
                    >
                      {message.role === "assistant" ? (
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
                          }}
                        >
                          {message.content}
                        </ReactMarkdown>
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
                <div className="bg-destructive/10 border border-destructive text-destructive p-3 rounded-md text-sm">
                  Error: {error.message}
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
          <div className="flex justify-end items-center p-3">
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
        </form>
      </CardFooter>
    </Card>
  );
}

export default ChatArea;
