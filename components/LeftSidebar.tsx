"use client";

import React, { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  Filter,
  Layers,
  History,
  TrendingDown,
  Clock,
} from "lucide-react";

interface OptimizationEvent {
  id: string;
  timestamp: string;
  type: 'tool_selection' | 'response_filter' | 'history_truncation';
  content: string;
  stats?: {
    toolsSelected?: number;
    toolsTotal?: number;
    tokensSaved?: number;
    savingsPercent?: number;
    topTools?: Array<{ name: string; similarity: number }>;
    // For response_filter
    originalSize?: number;
    filteredSize?: number;
    // For history_truncation
    messagesRemoved?: number;
    toolResultsPruned?: number;
  };
}

const getOptimizationTypeIcon = (type: string) => {
  switch (type) {
    case 'tool_selection':
      return <Layers className="w-4 h-4" />;
    case 'response_filter':
      return <Filter className="w-4 h-4" />;
    case 'history_truncation':
      return <History className="w-4 h-4" />;
    default:
      return <TrendingDown className="w-4 h-4" />;
  }
};

const getOptimizationTypeColor = (type: string): string => {
  const colors: { [key: string]: string } = {
    tool_selection: "bg-blue-100 text-blue-800 border-blue-300",
    response_filter: "bg-green-100 text-green-800 border-green-300",
    history_truncation: "bg-purple-100 text-purple-800 border-purple-300",
  };
  return colors[type] || "bg-gray-100 text-gray-800 border-gray-300";
};

const MAX_OPTIMIZATION_HISTORY = 15;

const LeftSidebar: React.FC = () => {
  const [optimizationEvents, setOptimizationEvents] = useState<OptimizationEvent[]>(
    [],
  );

  useEffect(() => {
    const handleOptimizationEvent = (event: CustomEvent<OptimizationEvent>) => {
      if (event.detail && event.detail.id) {
        console.log("🔍 Optimization Event:", event.detail);
        setOptimizationEvents((prev) => {
          const exists = prev.some((item) => item.id === event.detail.id);
          if (!exists) {
            console.log(
              "📊 New optimization entry:",
              event.detail.type,
              event.detail.stats?.savingsPercent + "%",
            );

            const newHistory = [event.detail, ...prev].slice(
              0,
              MAX_OPTIMIZATION_HISTORY,
            );

            return newHistory;
          }
          return prev;
        });
      } else {
        console.warn("Missing 'id' in optimization event detail:", event.detail);
      }
    };

    window.addEventListener(
      "optimizationEvent",
      handleOptimizationEvent as EventListener,
    );
    return () =>
      window.removeEventListener(
        "optimizationEvent",
        handleOptimizationEvent as EventListener,
      );
  }, []);

  const emitTestEvent = () => {
    const testEvent: OptimizationEvent = {
      id: `test_${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: 'response_filter',
      content: `Filtered call_rest_api response: 85% saved (12 fields, 45 array items)`,
      stats: {
        originalSize: 15420,
        filteredSize: 2313,
        tokensSaved: 3276,
        savingsPercent: 85
      }
    };
    window.dispatchEvent(new CustomEvent('optimizationEvent', { detail: testEvent }));
  };

  return (
    <aside className="w-[380px] pl-4 overflow-hidden pb-4">
      <Card className="h-full overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-medium leading-none">
            Token Optimization
          </CardTitle>
          <button
            onClick={emitTestEvent}
            className="text-xs px-2 py-1 rounded bg-muted hover:bg-muted/80 transition-colors"
          >
            Test Event
          </button>
        </CardHeader>
        <CardContent className="overflow-y-auto h-[calc(100%-45px)]">
          {optimizationEvents.length === 0 ? (
            <div className="text-sm text-muted-foreground">
              <p>Token optimization decisions will appear here in real-time.</p>
              <p className="mt-2 text-xs">Note: Server-to-client event streaming is pending. Click "Test Event" to verify UI works.</p>
            </div>
          ) : (
            optimizationEvents.map((event) => (
              <Card
                key={event.id}
                className="mb-4 animate-fade-in-up"
                style={{
                  animationDuration: "600ms",
                  animationFillMode: "backwards",
                  animationTimingFunction: "cubic-bezier(0.2, 0.8, 0.2, 1)",
                }}
              >
                <CardContent className="py-4">
                  {/* Event type badge */}
                  <div className="flex items-center gap-2 mb-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border ${getOptimizationTypeColor(event.type)}`}
                    >
                      {getOptimizationTypeIcon(event.type)}
                      {event.type.replace('_', ' ').split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
                    </span>
                    {event.stats?.savingsPercent && (
                      <span className="text-xs text-green-600 font-semibold flex items-center gap-1">
                        <TrendingDown className="w-3 h-3" />
                        {event.stats.savingsPercent}% saved
                      </span>
                    )}
                  </div>

                  {/* Event content */}
                  <div className="text-sm text-muted-foreground mb-2">
                    {event.content}
                  </div>

                  {/* Stats details */}
                  {event.stats && (
                    <div className="text-xs text-muted-foreground space-y-1 mt-3 pt-3 border-t">
                      {event.stats.tokensSaved && (
                        <div>Tokens saved: <span className="font-semibold text-foreground">{event.stats.tokensSaved.toLocaleString()}</span></div>
                      )}
                      {event.stats.toolsSelected && event.stats.toolsTotal && (
                        <div>Tools: <span className="font-semibold text-foreground">{event.stats.toolsSelected}/{event.stats.toolsTotal}</span></div>
                      )}
                      {event.stats.messagesRemoved && (
                        <div>Messages removed: <span className="font-semibold text-foreground">{event.stats.messagesRemoved}</span></div>
                      )}
                      {event.stats.originalSize && event.stats.filteredSize && (
                        <div>Size: <span className="font-semibold text-foreground">{event.stats.filteredSize.toLocaleString()}</span> <span className="text-muted-foreground">(was {event.stats.originalSize.toLocaleString()})</span></div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </CardContent>
      </Card>
    </aside>
  );
};

export default LeftSidebar;
