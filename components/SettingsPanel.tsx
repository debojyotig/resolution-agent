"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Settings, CheckCircle, XCircle, Info } from "lucide-react";

interface SettingsPanelProps {
  className?: string;
}

interface CustomEndpointStatus {
  baseURL: string;
  apiVersion: string;
  modelDeploymentName: string;
  oauth2TokenUrl: string;
  hasOAuth2ClientId: boolean;
  hasOAuth2ClientSecret: boolean;
  oauth2Scope?: string;
}

interface ConfigStatus {
  llmProvider: string;
  mcpServerPath: string;
  anthropicModel: string;
  openaiModel: string;
  maxSteps: number;
  appName: string;
  appDescription: string;
  hasAnthropicKey: boolean;
  hasOpenAIKey: boolean;
  logLevel: string;
  customEndpoint?: CustomEndpointStatus | null;
}

export function SettingsPanel({ className }: SettingsPanelProps) {
  const [config, setConfig] = useState<ConfigStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch configuration status from API
    fetch("/api/config")
      .then((res) => res.json())
      .then((data) => {
        setConfig(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load config:", err);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Configuration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Loading configuration...</p>
        </CardContent>
      </Card>
    );
  }

  if (!config) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Configuration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-red-600">Failed to load configuration</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings className="w-5 h-5" />
          Configuration
        </CardTitle>
        <CardDescription>
          Current application settings (read-only)
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* API Keys Status */}
        <div className="space-y-3">
          <Label className="text-base font-semibold">API Keys</Label>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Anthropic API Key</span>
              {config.hasAnthropicKey ? (
                <Badge variant="default" className="bg-green-600">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Configured
                </Badge>
              ) : (
                <Badge variant="destructive">
                  <XCircle className="w-3 h-3 mr-1" />
                  Missing
                </Badge>
              )}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">OpenAI API Key</span>
              {config.hasOpenAIKey ? (
                <Badge variant="default" className="bg-green-600">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Configured
                </Badge>
              ) : (
                <Badge variant="destructive">
                  <XCircle className="w-3 h-3 mr-1" />
                  Missing
                </Badge>
              )}
            </div>
          </div>
        </div>

        <Separator />

        {/* Model Configuration */}
        <div className="space-y-3">
          <Label className="text-base font-semibold">Model Configuration</Label>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="anthropic-model" className="text-sm text-muted-foreground">
                Anthropic Model
              </Label>
              <Input
                id="anthropic-model"
                value={config.anthropicModel}
                disabled
                className="bg-muted"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="openai-model" className="text-sm text-muted-foreground">
                OpenAI Model
              </Label>
              <Input
                id="openai-model"
                value={config.openaiModel}
                disabled
                className="bg-muted"
              />
            </div>
          </div>
        </div>

        <Separator />

        {/* Agent Configuration */}
        <div className="space-y-3">
          <Label className="text-base font-semibold">Agent Configuration</Label>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="max-steps" className="text-sm text-muted-foreground">
                Max Steps
              </Label>
              <Input
                id="max-steps"
                value={config.maxSteps}
                disabled
                className="bg-muted"
              />
              <p className="text-xs text-muted-foreground">
                Maximum number of tool calls per conversation
              </p>
            </div>
          </div>
        </div>

        <Separator />

        {/* MCP Server */}
        <div className="space-y-3">
          <Label className="text-base font-semibold">MCP Server</Label>
          <div className="space-y-1.5">
            <Label htmlFor="mcp-path" className="text-sm text-muted-foreground">
              Server Path
            </Label>
            <Input
              id="mcp-path"
              value={config.mcpServerPath}
              disabled
              className="bg-muted font-mono text-xs"
            />
          </div>
        </div>

        <Separator />

        {/* Custom LLM Endpoint (only shown when provider is 'custom') */}
        {config.llmProvider === 'custom' && config.customEndpoint && (
          <>
            <div className="space-y-3">
              <Label className="text-base font-semibold">Custom LLM Endpoint</Label>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="custom-base-url" className="text-sm text-muted-foreground">
                    Base URL
                  </Label>
                  <Input
                    id="custom-base-url"
                    value={config.customEndpoint.baseURL}
                    disabled
                    className="bg-muted font-mono text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="custom-api-version" className="text-sm text-muted-foreground">
                    API Version
                  </Label>
                  <Input
                    id="custom-api-version"
                    value={config.customEndpoint.apiVersion}
                    disabled
                    className="bg-muted"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="custom-model-deployment" className="text-sm text-muted-foreground">
                    Model Deployment Name
                  </Label>
                  <Input
                    id="custom-model-deployment"
                    value={config.customEndpoint.modelDeploymentName}
                    disabled
                    className="bg-muted"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="custom-oauth2-url" className="text-sm text-muted-foreground">
                    OAuth2 Token URL
                  </Label>
                  <Input
                    id="custom-oauth2-url"
                    value={config.customEndpoint.oauth2TokenUrl}
                    disabled
                    className="bg-muted font-mono text-xs"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">OAuth2 Client ID</span>
                  {config.customEndpoint.hasOAuth2ClientId ? (
                    <Badge variant="default" className="bg-green-600">
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Configured
                    </Badge>
                  ) : (
                    <Badge variant="destructive">
                      <XCircle className="w-3 h-3 mr-1" />
                      Missing
                    </Badge>
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">OAuth2 Client Secret</span>
                  {config.customEndpoint.hasOAuth2ClientSecret ? (
                    <Badge variant="default" className="bg-green-600">
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Configured
                    </Badge>
                  ) : (
                    <Badge variant="destructive">
                      <XCircle className="w-3 h-3 mr-1" />
                      Missing
                    </Badge>
                  )}
                </div>
                {config.customEndpoint.oauth2Scope && (
                  <div className="space-y-1.5">
                    <Label htmlFor="custom-oauth2-scope" className="text-sm text-muted-foreground">
                      OAuth2 Scope
                    </Label>
                    <Input
                      id="custom-oauth2-scope"
                      value={config.customEndpoint.oauth2Scope}
                      disabled
                      className="bg-muted font-mono text-xs"
                    />
                  </div>
                )}
              </div>
            </div>

            <Separator />
          </>
        )}

        {/* Application Info */}
        <div className="space-y-3">
          <Label className="text-base font-semibold">Application Info</Label>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="app-name" className="text-sm text-muted-foreground">
                Name
              </Label>
              <Input
                id="app-name"
                value={config.appName}
                disabled
                className="bg-muted"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="app-description" className="text-sm text-muted-foreground">
                Description
              </Label>
              <Input
                id="app-description"
                value={config.appDescription}
                disabled
                className="bg-muted"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="log-level" className="text-sm text-muted-foreground">
                Log Level
              </Label>
              <Input
                id="log-level"
                value={config.logLevel}
                disabled
                className="bg-muted"
              />
            </div>
          </div>
        </div>

        {/* Info Message */}
        <div className="flex items-start gap-2 p-3 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg">
          <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
          <p className="text-xs text-blue-700 dark:text-blue-300">
            Settings are configured via environment variables in <code className="bg-blue-100 dark:bg-blue-900 px-1 rounded">.env.local</code>.
            Restart the server after making changes.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
