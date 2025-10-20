import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Wrench, CheckCircle, XCircle, Loader2 } from "lucide-react";

export interface ToolCallCardProps {
  toolCall: {
    toolCallId: string;
    toolName: string;
    args: Record<string, any>;
    result?: any;
    state?: "partial-call" | "call" | "result";
  };
}

export function ToolCallCard({ toolCall }: ToolCallCardProps) {
  const isCompleted = toolCall.state === "result";
  const isLoading = toolCall.state === "call" || toolCall.state === "partial-call";

  return (
    <Card className="bg-blue-50/50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-mono text-blue-700 dark:text-blue-300 flex items-center gap-2">
          {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
          {isCompleted && toolCall.result && !toolCall.result.error && (
            <CheckCircle className="w-4 h-4 text-green-600" />
          )}
          {isCompleted && toolCall.result?.error && (
            <XCircle className="w-4 h-4 text-red-600" />
          )}
          {!isLoading && !isCompleted && <Wrench className="w-4 h-4" />}
          <span>{toolCall.toolName}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div>
          <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
            Parameters:
          </p>
          <pre className="text-xs overflow-x-auto bg-white dark:bg-gray-900 p-2 rounded border border-gray-200 dark:border-gray-700">
            {JSON.stringify(toolCall.args, null, 2)}
          </pre>
        </div>

        {toolCall.result && (
          <div>
            <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
              {toolCall.result.error ? "Error:" : "Result:"}
            </p>
            <pre
              className={`text-xs overflow-x-auto p-2 rounded border ${
                toolCall.result.error
                  ? "bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300"
                  : "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700"
              }`}
            >
              {typeof toolCall.result === "string"
                ? toolCall.result
                : JSON.stringify(toolCall.result, null, 2)}
            </pre>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
