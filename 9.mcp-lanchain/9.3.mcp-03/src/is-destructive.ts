import { ToolAnnotations } from "@modelcontextprotocol/client";
import { DynamicStructuredTool } from "langchain";

export const isDestructive = (tool: DynamicStructuredTool): boolean => {
    const annotations = (tool as { metadata?: Record<string, unknown> }).metadata?.annotations as ToolAnnotations || undefined;
    return annotations.destructiveHint ?? false;
}