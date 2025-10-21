"use client";

import React, { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Activity, TrendingDown, Clock, Database } from "lucide-react";

interface APICallEvent {
  id: string;
  timestamp: string;
  toolName: string;
  endpoint: string;
  originalSize: number;
  filteredSize: number;
  savingsPercent: number;
  query: string;
}

const truncateText = (text: string, maxLength: number = 50): string => {
  return text?.length > maxLength ? `${text.slice(0, maxLength)}...` : text || "";
};

const getSavingsColor = (savingsPercent: number): string => {
  if (savingsPercent > 60) return "bg-green-100 text-green-800 border-green-300";
  if (savingsPercent > 30) return "bg-blue-100 text-blue-800 border-blue-300";
  return "bg-gray-100 text-gray-800 border-gray-300";
};

const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const MAX_API_CALL_HISTORY = 15;

const RightSidebar: React.FC = () => {
  const [apiCallHistory, setApiCallHistory] = useState<APICallEvent[]>([]);

  useEffect(() => {
    const handleAPICallEvent = (event: CustomEvent<APICallEvent>) => {
      if (event.detail && event.detail.id) {
        console.log("📡 API Call Event:", event.detail);

        setApiCallHistory((prev) => {
          const exists = prev.some((item) => item.id === event.detail.id);
          if (!exists) {
            console.log(
              "📞 New API call:",
              event.detail.toolName,
              `${event.detail.savingsPercent}% saved`,
            );

            const newHistory = [event.detail, ...prev].slice(
              0,
              MAX_API_CALL_HISTORY,
            );

            return newHistory;
          }
          return prev;
        });
      } else {
        console.warn("Missing 'id' in API call event detail:", event.detail);
      }
    };

    window.addEventListener(
      "apiCallEvent",
      handleAPICallEvent as EventListener,
    );

    return () => {
      window.removeEventListener(
        "apiCallEvent",
        handleAPICallEvent as EventListener,
      );
    };
  }, []);

  const fadeInUpClass = "animate-fade-in-up";
  const fadeStyle = {
    animationDuration: "600ms",
    animationFillMode: "backwards",
    animationTimingFunction: "cubic-bezier(0.2, 0.8, 0.2, 1)",
  };

  const emitTestEvent = () => {
    const testEvent: APICallEvent = {
      id: `test_api_${Date.now()}`,
      timestamp: new Date().toISOString(),
      toolName: "call_rest_api",
      endpoint: "/api/graphql",
      originalSize: 24680,
      filteredSize: 4120,
      savingsPercent: 83,
      query: "Get all companies with their recent orders and customer details"
    };
    window.dispatchEvent(new CustomEvent('apiCallEvent', { detail: testEvent }));
  };

  return (
    <aside className="w-[380px] pr-4 overflow-hidden pb-4">
      <Card
        className={`${fadeInUpClass} h-full overflow-hidden`}
        style={fadeStyle}
      >
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-medium leading-none flex items-center gap-2">
            <Activity className="w-4 h-4" />
            API Call History
          </CardTitle>
          <button
            onClick={emitTestEvent}
            className="text-xs px-2 py-1 rounded bg-muted hover:bg-muted/80 transition-colors"
          >
            Test Event
          </button>
        </CardHeader>
        <CardContent className="overflow-y-auto h-[calc(100%-45px)]">
          {apiCallHistory.length === 0 ? (
            <div className="text-sm text-muted-foreground">
              <p>API calls with filtering stats will appear here in real-time.</p>
              <p className="mt-2 text-xs">Note: Server-to-client event streaming is pending. Click "Test Event" to verify UI works.</p>
            </div>
          ) : (
            apiCallHistory.map((apiCall, index) => (
              <Card
                key={apiCall.id}
                className={`mb-4 ${fadeInUpClass}`}
                style={{
                  ...fadeStyle,
                  animationDelay: `${index * 50}ms`,
                }}
              >
                <CardContent className="py-4">
                  {/* Tool name and timestamp */}
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Database className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm font-semibold text-foreground">
                        {apiCall.toolName}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="w-3 h-3" />
                      {new Date(apiCall.timestamp).toLocaleTimeString()}
                    </div>
                  </div>

                  {/* Query preview */}
                  <div className="text-xs text-muted-foreground mb-3">
                    {truncateText(apiCall.query, 60)}
                  </div>

                  {/* Savings badge */}
                  {apiCall.savingsPercent > 0 && (
                    <div className="flex items-center gap-2 mb-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border ${getSavingsColor(apiCall.savingsPercent)}`}
                      >
                        <TrendingDown className="w-3 h-3" />
                        {apiCall.savingsPercent}% reduced
                      </span>
                    </div>
                  )}

                  {/* Before/After stats */}
                  <div className="text-xs space-y-1 pt-3 border-t">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Original:</span>
                      <span className="font-semibold text-foreground">
                        {formatBytes(apiCall.originalSize)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Filtered:</span>
                      <span className="font-semibold text-green-600">
                        {formatBytes(apiCall.filteredSize)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Saved:</span>
                      <span className="font-semibold text-green-600">
                        {formatBytes(apiCall.originalSize - apiCall.filteredSize)}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </CardContent>
      </Card>
    </aside>
  );
};

export default RightSidebar;
