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
      mcpServerPath: settings.mcpServerPath,
      anthropicModel: settings.anthropicModel,
      openaiModel: settings.openaiModel,
      maxSteps: settings.maxSteps,
      appName: settings.appName,
      appDescription: settings.appDescription,
      hasAnthropicKey: !!process.env.ANTHROPIC_API_KEY,
      hasOpenAIKey: !!process.env.OPENAI_API_KEY,
      logLevel: settings.logLevel,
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
