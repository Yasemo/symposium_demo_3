import { RouterContext } from "oak";
import { db } from "../database/database.ts";

// Request validation helpers
export function validateContentBlockData(data: any): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!data.name || typeof data.name !== 'string' || data.name.trim().length === 0) {
    errors.push("Name is required and must be a non-empty string");
  }

  if (!data.htmlContent || typeof data.htmlContent !== 'string') {
    errors.push("HTML content is required and must be a string");
  }

  if (data.markdownNotes && typeof data.markdownNotes !== 'string') {
    errors.push("Markdown notes must be a string if provided");
  }

  if (data.workspaceId && (typeof data.workspaceId !== 'number' || data.workspaceId < 1)) {
    errors.push("Workspace ID must be a positive number if provided");
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

export function validateWorkspaceData(data: any): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!data.name || typeof data.name !== 'string' || data.name.trim().length === 0) {
    errors.push("Workspace name is required and must be a non-empty string");
  }

  if (data.description && typeof data.description !== 'string') {
    errors.push("Description must be a string if provided");
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

export function validateRuntimeData(data: any): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!data.key || typeof data.key !== 'string' || data.key.trim().length === 0) {
    errors.push("Key is required and must be a non-empty string");
  }

  if (data.value === undefined) {
    errors.push("Value is required");
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

// Content Block Handlers
export async function handleListContentBlocks(ctx: RouterContext<string>) {
  try {
    const userId = ctx.request.url.searchParams.get("userId") || "demo-user";
    console.log(`Listing content blocks for user: ${userId}`);

    const contentBlocks = await db.listContentBlocks(userId);

    ctx.response.status = 200;
    ctx.response.body = {
      success: true,
      data: contentBlocks,
      count: contentBlocks.length
    };
  } catch (error) {
    console.error("Error in handleListContentBlocks:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Failed to list content blocks",
      details: error instanceof Error ? error.message : "Unknown error"
    };
  }
}

export async function handleCreateContentBlock(ctx: RouterContext<string>) {
  try {
    const body = await ctx.request.body().value;
    console.log("Creating content block with data:", { ...body, htmlContent: body.htmlContent?.substring(0, 100) + "..." });

    const validation = validateContentBlockData(body);
    if (!validation.isValid) {
      ctx.response.status = 400;
      ctx.response.body = {
        success: false,
        error: "Validation failed",
        details: validation.errors
      };
      return;
    }

    const { workspaceId, name, htmlContent, markdownNotes, userId } = body;

    const blockId = await db.createContentBlock(
      workspaceId || 1,
      name.trim(),
      htmlContent,
      markdownNotes?.trim() || "",
      userId || "demo-user"
    );

    console.log(`Created content block with ID: ${blockId}`);

    ctx.response.status = 201;
    ctx.response.body = {
      success: true,
      data: {
        id: blockId,
        message: "Content block created successfully"
      }
    };
  } catch (error) {
    console.error("Error in handleCreateContentBlock:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Failed to create content block",
      details: error instanceof Error ? error.message : "Unknown error"
    };
  }
}

export async function handleGetContentBlock(ctx: RouterContext<string>) {
  try {
    const blockId = parseInt(ctx.params.id);
    console.log(`Getting content block with ID: ${blockId}`);

    if (isNaN(blockId)) {
      ctx.response.status = 400;
      ctx.response.body = {
        success: false,
        error: "Invalid content block ID"
      };
      return;
    }

    const contentBlock = await db.getContentBlock(blockId);
    if (!contentBlock) {
      ctx.response.status = 404;
      ctx.response.body = {
        success: false,
        error: "Content block not found"
      };
      return;
    }

    ctx.response.status = 200;
    ctx.response.body = {
      success: true,
      data: contentBlock
    };
  } catch (error) {
    console.error("Error in handleGetContentBlock:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Failed to get content block",
      details: error instanceof Error ? error.message : "Unknown error"
    };
  }
}

export async function handleUpdateContentBlock(ctx: RouterContext<string>) {
  try {
    const blockId = parseInt(ctx.params.id);
    console.log(`Updating content block with ID: ${blockId}`);

    if (isNaN(blockId)) {
      ctx.response.status = 400;
      ctx.response.body = {
        success: false,
        error: "Invalid content block ID"
      };
      return;
    }

    const body = await ctx.request.body().value;
    const validation = validateContentBlockData(body);
    if (!validation.isValid) {
      ctx.response.status = 400;
      ctx.response.body = {
        success: false,
        error: "Validation failed",
        details: validation.errors
      };
      return;
    }

    const { name, htmlContent, markdownNotes } = body;

    await db.updateContentBlock(blockId, name.trim(), htmlContent, markdownNotes?.trim() || "");

    console.log(`Updated content block with ID: ${blockId}`);

    ctx.response.status = 200;
    ctx.response.body = {
      success: true,
      message: "Content block updated successfully"
    };
  } catch (error) {
    console.error("Error in handleUpdateContentBlock:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Failed to update content block",
      details: error instanceof Error ? error.message : "Unknown error"
    };
  }
}

export async function handleDeleteContentBlock(ctx: RouterContext<string>) {
  try {
    const blockId = parseInt(ctx.params.id);
    console.log(`Deleting content block with ID: ${blockId}`);

    if (isNaN(blockId)) {
      ctx.response.status = 400;
      ctx.response.body = {
        success: false,
        error: "Invalid content block ID"
      };
      return;
    }

    await db.deleteContentBlock(blockId);

    console.log(`Deleted content block with ID: ${blockId}`);

    ctx.response.status = 200; // 200 for successful deletion
    ctx.response.body = {
      success: true,
      message: "Content block deleted successfully"
    };
  } catch (error) {
    console.error("Error in handleDeleteContentBlock:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Failed to delete content block",
      details: error instanceof Error ? error.message : "Unknown error"
    };
  }
}

export async function handleSaveRuntimeData(ctx: RouterContext<string>) {
  try {
    const blockId = parseInt(ctx.params.id);
    console.log(`Saving runtime data for content block ID: ${blockId}`);

    if (isNaN(blockId)) {
      ctx.response.status = 400;
      ctx.response.body = {
        success: false,
        error: "Invalid content block ID"
      };
      return;
    }

    const body = await ctx.request.body().value;
    const validation = validateRuntimeData(body);
    if (!validation.isValid) {
      ctx.response.status = 400;
      ctx.response.body = {
        success: false,
        error: "Validation failed",
        details: validation.errors
      };
      return;
    }

    const { key, value } = body;

    await db.saveContentBlockData(blockId, key.trim(), JSON.stringify(value));

    console.log(`Saved runtime data for content block ${blockId}, key: ${key}`);

    ctx.response.status = 200;
    ctx.response.body = {
      success: true,
      message: "Runtime data saved successfully"
    };
  } catch (error) {
    console.error("Error in handleSaveRuntimeData:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Failed to save runtime data",
      details: error instanceof Error ? error.message : "Unknown error"
    };
  }
}

export async function handleGetRuntimeData(ctx: RouterContext<string>) {
  try {
    const blockId = parseInt(ctx.params.id);
    console.log(`Getting runtime data for content block ID: ${blockId}`);

    if (isNaN(blockId)) {
      ctx.response.status = 400;
      ctx.response.body = {
        success: false,
        error: "Invalid content block ID"
      };
      return;
    }

    const data = await db.getContentBlockData(blockId);
    const formattedData: Record<string, any> = {};

    // Parse JSON values back to objects
    data.forEach(([key, value]) => {
      try {
        formattedData[key] = JSON.parse(value);
      } catch {
        formattedData[key] = value;
      }
    });

    console.log(`Retrieved ${Object.keys(formattedData).length} runtime data keys for content block ${blockId}`);

    ctx.response.status = 200;
    ctx.response.body = {
      success: true,
      data: formattedData,
      count: Object.keys(formattedData).length
    };
  } catch (error) {
    console.error("Error in handleGetRuntimeData:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Failed to get runtime data",
      details: error instanceof Error ? error.message : "Unknown error"
    };
  }
}

// Workspace Handlers
export async function handleListWorkspaces(ctx: RouterContext<string>) {
  try {
    const userId = ctx.request.url.searchParams.get("userId") || "demo-user";
    console.log(`Listing workspaces for user: ${userId}`);

    const workspaces = await db.listWorkspaces(userId);

    ctx.response.status = 200;
    ctx.response.body = {
      success: true,
      data: workspaces,
      count: workspaces.length
    };
  } catch (error) {
    console.error("Error in handleListWorkspaces:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Failed to list workspaces",
      details: error instanceof Error ? error.message : "Unknown error"
    };
  }
}

export async function handleCreateWorkspace(ctx: RouterContext<string>) {
  try {
    const body = await ctx.request.body().value;
    console.log("Creating workspace with data:", body);

    const validation = validateWorkspaceData(body);
    if (!validation.isValid) {
      ctx.response.status = 400;
      ctx.response.body = {
        success: false,
        error: "Validation failed",
        details: validation.errors
      };
      return;
    }

    const { name, description, userId } = body;

    const workspaceId = await db.createWorkspace(
      name.trim(),
      description?.trim() || "",
      userId || "demo-user"
    );

    console.log(`Created workspace with ID: ${workspaceId}`);

    ctx.response.status = 201;
    ctx.response.body = {
      success: true,
      data: {
        id: workspaceId,
        message: "Workspace created successfully"
      }
    };
  } catch (error) {
    console.error("Error in handleCreateWorkspace:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Failed to create workspace",
      details: error instanceof Error ? error.message : "Unknown error"
    };
  }
}

export async function handleGetWorkspace(ctx: RouterContext<string>) {
  try {
    const workspaceId = parseInt(ctx.params.id);
    console.log(`Getting workspace with ID: ${workspaceId}`);

    if (isNaN(workspaceId)) {
      ctx.response.status = 400;
      ctx.response.body = {
        success: false,
        error: "Invalid workspace ID"
      };
      return;
    }

    const workspace = await db.getWorkspace(workspaceId);
    if (!workspace) {
      ctx.response.status = 404;
      ctx.response.body = {
        success: false,
        error: "Workspace not found"
      };
      return;
    }

    ctx.response.status = 200;
    ctx.response.body = {
      success: true,
      data: workspace
    };
  } catch (error) {
    console.error("Error in handleGetWorkspace:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Failed to get workspace",
      details: error instanceof Error ? error.message : "Unknown error"
    };
  }
}

// Logging utility
export function logRequest(ctx: RouterContext<string>, operation: string) {
  const timestamp = new Date().toISOString();
  const method = ctx.request.method;
  const url = ctx.request.url.pathname;
  const userAgent = ctx.request.headers.get("User-Agent") || "Unknown";

  console.log(`[${timestamp}] ${method} ${url} - ${operation} - User-Agent: ${userAgent}`);
}
