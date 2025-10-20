import { NextResponse } from "next/server";
import { getSettings } from "@/config/settings";

/**
 * GET /api/config
 * Returns current configuration status (sanitized - no API keys)
 */
export async function GET() {
  try {
    const settings = getSettings();

    // Return configuration without exposing API keys
    const config = {
      llmProvider: settings.llmProvider,
      mcpServerPath: settings.mcpServerPath,
      anthropicModel: settings.anthropicModel,
      openaiModel: settings.openaiModel,
      maxSteps: settings.maxSteps,
      appName: settings.appName,
      appDescription: settings.appDescription,
      hasAnthropicKey: !!process.env.ANTHROPIC_API_KEY,
      hasOpenAIKey: !!process.env.OPENAI_API_KEY,
      logLevel: settings.logLevel,
      // Custom endpoint configuration (sanitized - no secrets exposed)
      customEndpoint: settings.llmProvider === 'custom' && settings.customEndpoint ? {
        baseURL: settings.customEndpoint.baseURL,
        apiVersion: settings.customEndpoint.apiVersion,
        modelDeploymentName: settings.customEndpoint.modelDeploymentName,
        oauth2TokenUrl: settings.customEndpoint.oauth2TokenUrl,
        hasOAuth2ClientId: !!settings.customEndpoint.oauth2ClientId,
        hasOAuth2ClientSecret: !!settings.customEndpoint.oauth2ClientSecret,
        oauth2Scope: settings.customEndpoint.oauth2Scope,
      } : null,
    };

    return NextResponse.json(config);
  } catch (error) {
    console.error("Failed to load config:", error);
    return NextResponse.json(
      { error: "Failed to load configuration" },
      { status: 500 }
    );
  }
}
