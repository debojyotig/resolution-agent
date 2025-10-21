import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  Wrench, CheckCircle, XCircle, Loader2, ChevronDown, ChevronRight,
  Search, Database, Code, Zap, BookOpen, Save, BarChart, Activity
} from "lucide-react";
import { useState } from "react";
import ReactMarkdown from "react-markdown";

export interface ToolCallCardProps {
  toolCall: {
    toolCallId: string;
    toolName: string;
    args: Record<string, any>;
    result?: any;
    state?: "partial-call" | "call" | "result";
  };
}

// Helper function to format JSON as markdown with intelligent formatting
function formatResultAsMarkdown(result: any): string {
  if (!result) return "";

  // If it's a string, return as is
  if (typeof result === 'string') {
    return result;
  }

  // Unwrap GraphQL responses { data: { ... } }
  let data = result;
  if (result.data && typeof result.data === 'object') {
    data = result.data;
  }

  // Handle arrays - convert to markdown tables
  if (Array.isArray(data)) {
    return formatArrayAsTable(data);
  }

  // Handle objects with array values (common in GraphQL)
  if (typeof data === 'object' && data !== null) {
    const keys = Object.keys(data);

    // If object has array values, format those arrays as tables
    if (keys.length === 1 && Array.isArray(data[keys[0]])) {
      const arrayData = data[keys[0]];
      return `## ${formatKey(keys[0])}\n\n${formatArrayAsTable(arrayData)}`;
    }

    // For regular objects, create formatted key-value display
    return formatObjectAsKeyValue(data);
  }

  // Fallback to JSON code block
  return "```json\n" + JSON.stringify(result, null, 2) + "\n```";
}

// Format array as markdown table
function formatArrayAsTable(arr: any[]): string {
  if (arr.length === 0) return "*No data available*";

  // If array contains primitives, show as list
  if (typeof arr[0] !== 'object' || arr[0] === null) {
    return arr.map((item, i) => `${i + 1}. ${item}`).join('\n');
  }

  // Get all unique keys from all objects and flatten nested objects
  const allKeys = new Set<string>();
  const flattenedItems: any[] = [];

  arr.forEach(item => {
    if (typeof item === 'object' && item !== null) {
      const flatItem: any = {};
      Object.keys(item).forEach(key => {
        const value = item[key];

        // Flatten simple nested objects (1 level deep)
        if (value && typeof value === 'object' && !Array.isArray(value)) {
          const nestedKeys = Object.keys(value);
          if (nestedKeys.length <= 3) {
            // Flatten if object has 3 or fewer keys
            nestedKeys.forEach(nestedKey => {
              const flatKey = `${key}_${nestedKey}`;
              flatItem[flatKey] = value[nestedKey];
              allKeys.add(flatKey);
            });
          } else {
            // Keep as is if too complex
            flatItem[key] = value;
            allKeys.add(key);
          }
        } else {
          flatItem[key] = value;
          allKeys.add(key);
        }
      });
      flattenedItems.push(flatItem);
    }
  });

  // Prioritize columns: prefer non-object, non-null values
  const keys = Array.from(allKeys)
    .sort((a, b) => {
      // Prioritize common important fields
      const priorityFields = ['name', 'mission_name', 'id', 'title', 'status', 'date', 'launch_date'];
      const aPriority = priorityFields.some(f => a.toLowerCase().includes(f)) ? 0 : 1;
      const bPriority = priorityFields.some(f => b.toLowerCase().includes(f)) ? 0 : 1;
      return aPriority - bPriority;
    })
    .slice(0, 6); // Limit to 6 columns for better readability

  // Create table header
  const header = `| ${keys.map(formatKey).join(' | ')} |`;
  const separator = `| ${keys.map(() => '---').join(' | ')} |`;

  // Create table rows
  const rows = flattenedItems.slice(0, 50).map(item => { // Limit to 50 rows
    const values = keys.map(key => {
      const value = item[key];
      return formatCellValue(value);
    });
    return `| ${values.join(' | ')} |`;
  });

  const table = [header, separator, ...rows].join('\n');

  // Add count if truncated
  if (flattenedItems.length > 50) {
    return `${table}\n\n*Showing 50 of ${flattenedItems.length} items*`;
  }

  return table;
}

// Format individual cell values
function formatCellValue(value: any): string {
  if (value === null || value === undefined) return '-';

  // Handle booleans
  if (typeof value === 'boolean') return value ? '✓' : '✗';

  // Handle dates
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value)) {
    try {
      const date = new Date(value);
      return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    } catch {
      return value;
    }
  }

  // Handle arrays
  if (Array.isArray(value)) {
    if (value.length === 0) return '-';
    if (value.length <= 2) return value.join(', ');
    return `${value.length} items`;
  }

  // Handle objects
  if (typeof value === 'object') {
    const keys = Object.keys(value);
    if (keys.length === 0) return '-';
    if (keys.length === 1) return String(value[keys[0]]).substring(0, 30);
    return `{${keys.length} fields}`;
  }

  // Handle strings
  const stringValue = String(value);
  if (stringValue.length > 40) {
    return stringValue.substring(0, 37) + '...';
  }

  return stringValue;
}

// Format object as styled key-value display
function formatObjectAsKeyValue(obj: any): string {
  const entries = Object.entries(obj).slice(0, 50); // Limit to 50 entries

  const formatted = entries.map(([key, value]) => {
    const formattedKey = `**${formatKey(key)}:**`;

    // Handle different value types
    if (value === null || value === undefined) {
      return `${formattedKey} *N/A*`;
    }

    if (Array.isArray(value)) {
      if (value.length === 0) return `${formattedKey} *Empty*`;
      if (value.length > 5) {
        return `${formattedKey} Array (${value.length} items)`;
      }
      return `${formattedKey} ${value.join(', ')}`;
    }

    if (typeof value === 'object') {
      return `${formattedKey}\n${JSON.stringify(value, null, 2)}`;
    }

    if (typeof value === 'boolean') {
      return `${formattedKey} ${value ? '✓' : '✗'}`;
    }

    return `${formattedKey} ${value}`;
  }).join('\n\n');

  if (Object.keys(obj).length > 50) {
    return `${formatted}\n\n*Showing 50 of ${Object.keys(obj).length} fields*`;
  }

  return formatted;
}

// Format key name for display (convert snake_case to Title Case)
function formatKey(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, str => str.toUpperCase())
    .trim();
}

// Get tool-specific icon and color scheme
function getToolStyle(toolName: string) {
  const toolStyles: Record<string, {
    icon: any;
    bgColor: string;
    borderColor: string;
    textColor: string;
    hoverBg: string;
    gradient: string;
  }> = {
    search_learned_patterns: {
      icon: Search,
      bgColor: "bg-purple-50/50 dark:bg-purple-950/20",
      borderColor: "border-purple-200 dark:border-purple-800",
      textColor: "text-purple-700 dark:text-purple-300",
      hoverBg: "hover:bg-purple-100/50 dark:hover:bg-purple-900/30",
      gradient: "from-purple-500/10 to-pink-500/10"
    },
    call_graphql: {
      icon: Code,
      bgColor: "bg-pink-50/50 dark:bg-pink-950/20",
      borderColor: "border-pink-200 dark:border-pink-800",
      textColor: "text-pink-700 dark:text-pink-300",
      hoverBg: "hover:bg-pink-100/50 dark:hover:bg-pink-900/30",
      gradient: "from-pink-500/10 to-rose-500/10"
    },
    call_rest_api: {
      icon: Zap,
      bgColor: "bg-orange-50/50 dark:bg-orange-950/20",
      borderColor: "border-orange-200 dark:border-orange-800",
      textColor: "text-orange-700 dark:text-orange-300",
      hoverBg: "hover:bg-orange-100/50 dark:hover:bg-orange-900/30",
      gradient: "from-orange-500/10 to-amber-500/10"
    },
    introspect_graphql_schema: {
      icon: Database,
      bgColor: "bg-blue-50/50 dark:bg-blue-950/20",
      borderColor: "border-blue-200 dark:border-blue-800",
      textColor: "text-blue-700 dark:text-blue-300",
      hoverBg: "hover:bg-blue-100/50 dark:hover:bg-blue-900/30",
      gradient: "from-blue-500/10 to-cyan-500/10"
    },
    explore_rest_patterns: {
      icon: Activity,
      bgColor: "bg-teal-50/50 dark:bg-teal-950/20",
      borderColor: "border-teal-200 dark:border-teal-800",
      textColor: "text-teal-700 dark:text-teal-300",
      hoverBg: "hover:bg-teal-100/50 dark:hover:bg-teal-900/30",
      gradient: "from-teal-500/10 to-emerald-500/10"
    },
    analyze_rest_response: {
      icon: BarChart,
      bgColor: "bg-indigo-50/50 dark:bg-indigo-950/20",
      borderColor: "border-indigo-200 dark:border-indigo-800",
      textColor: "text-indigo-700 dark:text-indigo-300",
      hoverBg: "hover:bg-indigo-100/50 dark:hover:bg-indigo-900/30",
      gradient: "from-indigo-500/10 to-violet-500/10"
    },
    save_api_pattern: {
      icon: Save,
      bgColor: "bg-green-50/50 dark:bg-green-950/20",
      borderColor: "border-green-200 dark:border-green-800",
      textColor: "text-green-700 dark:text-green-300",
      hoverBg: "hover:bg-green-100/50 dark:hover:bg-green-900/30",
      gradient: "from-green-500/10 to-emerald-500/10"
    },
    get_service_stats: {
      icon: BookOpen,
      bgColor: "bg-amber-50/50 dark:bg-amber-950/20",
      borderColor: "border-amber-200 dark:border-amber-800",
      textColor: "text-amber-700 dark:text-amber-300",
      hoverBg: "hover:bg-amber-100/50 dark:hover:bg-amber-900/30",
      gradient: "from-amber-500/10 to-yellow-500/10"
    }
  };

  return toolStyles[toolName] || {
    icon: Wrench,
    bgColor: "bg-gray-50/50 dark:bg-gray-950/20",
    borderColor: "border-gray-200 dark:border-gray-800",
    textColor: "text-gray-700 dark:text-gray-300",
    hoverBg: "hover:bg-gray-100/50 dark:hover:bg-gray-900/30",
    gradient: "from-gray-500/10 to-slate-500/10"
  };
}

export function ToolCallCard({ toolCall }: ToolCallCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const isCompleted = toolCall.state === "result";
  const isLoading = toolCall.state === "call" || toolCall.state === "partial-call";
  const style = getToolStyle(toolCall.toolName);
  const ToolIcon = style.icon;

  return (
    <Card className={`${style.bgColor} ${style.borderColor} relative overflow-hidden shadow-sm hover:shadow-md transition-all duration-200`}>
      {/* Gradient overlay */}
      <div className={`absolute inset-0 bg-gradient-to-br ${style.gradient} opacity-50 pointer-events-none`}></div>

      <CardHeader
        className={`pb-2 cursor-pointer ${style.hoverBg} transition-all duration-200 relative z-10`}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <CardTitle className={`text-sm font-mono ${style.textColor} flex items-center gap-2`}>
          {isExpanded ? (
            <ChevronDown className="w-4 h-4" />
          ) : (
            <ChevronRight className="w-4 h-4" />
          )}

          {/* Tool-specific icon */}
          <ToolIcon className="w-4 h-4" />

          {/* Status icon */}
          {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
          {isCompleted && toolCall.result && !toolCall.result.error && (
            <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400" />
          )}
          {isCompleted && toolCall.result?.error && (
            <XCircle className="w-4 h-4 text-red-600 dark:text-red-400" />
          )}

          <span className="font-semibold">{toolCall.toolName.replace(/_/g, ' ')}</span>
          <span className="text-xs font-normal opacity-60 ml-auto">
            {isExpanded ? "▲ Collapse" : "▼ Expand"}
          </span>
        </CardTitle>
      </CardHeader>

      {isExpanded && (
        <CardContent className="space-y-3 relative z-10">
          {/* Parameters Section */}
          <div className="animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="flex items-center gap-2 mb-2">
              <div className={`w-1 h-4 ${style.bgColor.replace('/50', '')} rounded-full`}></div>
              <p className={`text-xs font-bold ${style.textColor} uppercase tracking-wide`}>
                Parameters
              </p>
            </div>
            <pre className="text-xs overflow-x-auto bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm p-3 rounded-lg border border-gray-200 dark:border-gray-700 max-h-64 overflow-y-auto shadow-inner font-mono">
              {JSON.stringify(toolCall.args, null, 2)}
            </pre>
          </div>

          {/* Result Section */}
          {toolCall.result && (
            <div className="animate-in fade-in slide-in-from-top-2 duration-300 delay-75">
              <div className="flex items-center gap-2 mb-2">
                <div className={`w-1 h-4 ${toolCall.result.error ? 'bg-red-500' : 'bg-green-500'} rounded-full`}></div>
                <p className={`text-xs font-bold uppercase tracking-wide ${
                  toolCall.result.error
                    ? 'text-red-700 dark:text-red-300'
                    : 'text-green-700 dark:text-green-300'
                }`}>
                  {toolCall.result.error ? "⚠ Error" : "✓ Result"}
                </p>
              </div>
              <div
                className={`text-xs overflow-x-auto p-4 rounded-lg border max-h-96 overflow-y-auto prose prose-sm dark:prose-invert max-w-none shadow-inner ${
                  toolCall.result.error
                    ? "bg-red-50/80 dark:bg-red-950/30 border-red-300 dark:border-red-700 backdrop-blur-sm"
                    : "bg-white/80 dark:bg-gray-900/80 border-gray-200 dark:border-gray-700 backdrop-blur-sm"
                }`}
              >
                <ReactMarkdown
                  components={{
                    table: ({node, ...props}) => (
                      <div className="overflow-x-auto my-4">
                        <table className="min-w-full divide-y divide-gray-300 dark:divide-gray-700" {...props} />
                      </div>
                    ),
                    th: ({node, ...props}) => (
                      <th className="px-3 py-2 text-left text-xs font-semibold bg-gray-100 dark:bg-gray-800" {...props} />
                    ),
                    td: ({node, ...props}) => (
                      <td className="px-3 py-2 text-xs border-t border-gray-200 dark:border-gray-700" {...props} />
                    ),
                  }}
                >
                  {formatResultAsMarkdown(toolCall.result)}
                </ReactMarkdown>
              </div>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}
