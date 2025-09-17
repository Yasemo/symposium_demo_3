import { Router } from "oak";
import { db } from "../database/database.ts";
import { StatelessContentRenderer } from "../isolates/stateless-content-renderer.ts";
import { isolateManager } from "../isolates/isolate-manager.ts";
import { mainThreadProxy } from "../proxy/main-thread-proxy.ts";

const router = new Router();

// Content Block Routes

// GET /api/content-blocks - List all content blocks for user
router.get("/api/content-blocks", async (ctx) => {
  try {
    const userId = ctx.request.url.searchParams.get("userId") || "demo-user";
    const contentBlocks = await db.listContentBlocks(userId);

    ctx.response.status = 200;
    ctx.response.body = {
      success: true,
      data: contentBlocks
    };
  } catch (error) {
    console.error("Error listing content blocks:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Failed to list content blocks"
    };
  }
});

// POST /api/content-blocks - Create new content block
router.post("/api/content-blocks", async (ctx) => {
  try {
    const body = await ctx.request.body().value;
    const { workspaceId, name, htmlContent, markdownNotes, userId } = body;

    if (!name || !htmlContent) {
      ctx.response.status = 400;
      ctx.response.body = {
        success: false,
        error: "Name and HTML content are required"
      };
      return;
    }

    const blockId = await db.createContentBlock(
      workspaceId || 1, // Default to workspace 1 if not specified
      name,
      htmlContent,
      markdownNotes || "",
      userId || "demo-user"
    );

    ctx.response.status = 201;
    ctx.response.body = {
      success: true,
      data: { id: blockId }
    };
  } catch (error) {
    console.error("Error creating content block:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Failed to create content block"
    };
  }
});

// GET /api/content-blocks/:id - Get specific content block
router.get("/api/content-blocks/:id", async (ctx) => {
  try {
    const blockId = parseInt(ctx.params.id);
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
    console.error("Error getting content block:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Failed to get content block"
    };
  }
});

// PUT /api/content-blocks/:id - Update content block
router.put("/api/content-blocks/:id", async (ctx) => {
  try {
    const blockId = parseInt(ctx.params.id);
    if (isNaN(blockId)) {
      ctx.response.status = 400;
      ctx.response.body = {
        success: false,
        error: "Invalid content block ID"
      };
      return;
    }

    const body = await ctx.request.body().value;
    const { name, htmlContent, markdownNotes } = body;

    if (!name || !htmlContent) {
      ctx.response.status = 400;
      ctx.response.body = {
        success: false,
        error: "Name and HTML content are required"
      };
      return;
    }

    await db.updateContentBlock(blockId, name, htmlContent, markdownNotes || "");

    ctx.response.status = 200;
    ctx.response.body = {
      success: true,
      message: "Content block updated successfully"
    };
  } catch (error) {
    console.error("Error updating content block:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Failed to update content block"
    };
  }
});

// DELETE /api/content-blocks/:id - Delete content block
router.delete("/api/content-blocks/:id", async (ctx) => {
  try {
    const blockId = parseInt(ctx.params.id);
    if (isNaN(blockId)) {
      ctx.response.status = 400;
      ctx.response.body = {
        success: false,
        error: "Invalid content block ID"
      };
      return;
    }

    await db.deleteContentBlock(blockId);

    ctx.response.status = 200;
    ctx.response.body = {
      success: true,
      message: "Content block deleted successfully"
    };
  } catch (error) {
    console.error("Error deleting content block:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Failed to delete content block"
    };
  }
});

// POST /api/content-blocks/:id/data - Save runtime data
router.post("/api/content-blocks/:id/data", async (ctx) => {
  try {
    const blockId = parseInt(ctx.params.id);
    if (isNaN(blockId)) {
      ctx.response.status = 400;
      ctx.response.body = {
        success: false,
        error: "Invalid content block ID"
      };
      return;
    }

    const body = await ctx.request.body().value;
    const { key, value } = body;

    if (!key || value === undefined) {
      ctx.response.status = 400;
      ctx.response.body = {
        success: false,
        error: "Key and value are required"
      };
      return;
    }

    await db.saveContentBlockData(blockId, key, JSON.stringify(value));

    ctx.response.status = 200;
    ctx.response.body = {
      success: true,
      message: "Runtime data saved successfully"
    };
  } catch (error) {
    console.error("Error saving runtime data:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Failed to save runtime data"
    };
  }
});

// GET /api/content-blocks/:id/data - Get runtime data
router.get("/api/content-blocks/:id/data", async (ctx) => {
  try {
    const blockId = parseInt(ctx.params.id);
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
    // data is an array of objects: [{key: "keyName", value: "jsonString"}, ...]
    data.forEach((item) => {
      const { key, value } = item;
      try {
        formattedData[key] = JSON.parse(value);
      } catch {
        formattedData[key] = value;
      }
    });

    ctx.response.status = 200;
    ctx.response.body = {
      success: true,
      data: formattedData
    };
  } catch (error) {
    console.error("Error getting runtime data:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Failed to get runtime data"
    };
  }
});

// Workspace Routes

// GET /api/workspaces - List workspaces for user
router.get("/api/workspaces", async (ctx) => {
  try {
    const userId = ctx.request.url.searchParams.get("userId") || "demo-user";
    const workspaces = await db.listWorkspaces(userId);

    ctx.response.status = 200;
    ctx.response.body = {
      success: true,
      data: workspaces
    };
  } catch (error) {
    console.error("Error listing workspaces:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Failed to list workspaces"
    };
  }
});

// POST /api/workspaces - Create new workspace
router.post("/api/workspaces", async (ctx) => {
  try {
    const body = await ctx.request.body().value;
    const { name, description, userId } = body;

    if (!name) {
      ctx.response.status = 400;
      ctx.response.body = {
        success: false,
        error: "Workspace name is required"
      };
      return;
    }

    const workspaceId = await db.createWorkspace(
      name,
      description || "",
      userId || "demo-user"
    );

    ctx.response.status = 201;
    ctx.response.body = {
      success: true,
      data: { id: workspaceId }
    };
  } catch (error) {
    console.error("Error creating workspace:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Failed to create workspace"
    };
  }
});

// GET /api/workspaces/:id - Get specific workspace
router.get("/api/workspaces/:id", async (ctx) => {
  try {
    const workspaceId = parseInt(ctx.params.id);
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
    console.error("Error getting workspace:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Failed to get workspace"
    };
  }
});

// Isolate Routes

// GET /api/isolates - List all active isolates
router.get("/api/isolates", async (ctx) => {
  try {
    const activeIsolates = isolateManager.listActiveIsolates();
    const stats = isolateManager.getIsolateStats();

    ctx.response.status = 200;
    ctx.response.body = {
      success: true,
      data: {
        isolates: activeIsolates,
        stats
      }
    };
  } catch (error) {
    console.error("Error listing isolates:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Failed to list isolates"
    };
  }
});

// POST /api/isolates - Create new isolate for content block
router.post("/api/isolates", async (ctx) => {
  try {
    const body = await ctx.request.body().value;
    const { contentBlockId, htmlContent } = body;

    if (!contentBlockId || !htmlContent) {
      ctx.response.status = 400;
      ctx.response.body = {
        success: false,
        error: "Content block ID and HTML content are required"
      };
      return;
    }

    const isolateId = await isolateManager.createIsolate(contentBlockId, htmlContent);

    ctx.response.status = 201;
    ctx.response.body = {
      success: true,
      data: {
        isolateId,
        contentBlockId,
        status: 'active'
      }
    };
  } catch (error) {
    console.error("Error creating isolate:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Failed to create isolate"
    };
  }
});

// GET /api/isolates/:id - Get isolate information
router.get("/api/isolates/:id", async (ctx) => {
  try {
    const isolateId = ctx.params.id;
    const isolate = isolateManager.getIsolate(isolateId);

    if (!isolate) {
      ctx.response.status = 404;
      ctx.response.body = {
        success: false,
        error: "Isolate not found"
      };
      return;
    }

    ctx.response.status = 200;
    ctx.response.body = {
      success: true,
      data: isolate
    };
  } catch (error) {
    console.error("Error getting isolate:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Failed to get isolate"
    };
  }
});

// DELETE /api/isolates/:id - Destroy isolate
router.delete("/api/isolates/:id", async (ctx) => {
  try {
    const isolateId = ctx.params.id;
    const destroyed = isolateManager.destroyIsolate(isolateId);

    if (!destroyed) {
      ctx.response.status = 404;
      ctx.response.body = {
        success: false,
        error: "Isolate not found"
      };
      return;
    }

    ctx.response.status = 200;
    ctx.response.body = {
      success: true,
      message: "Isolate destroyed successfully"
    };
  } catch (error) {
    console.error("Error destroying isolate:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Failed to destroy isolate"
    };
  }
});

// POST /api/isolates/:id/execute - Execute code in isolate
router.post("/api/isolates/:id/execute", async (ctx) => {
  try {
    const isolateId = ctx.params.id;
    const body = await ctx.request.body().value;
    const { code, context } = body;

    if (!code) {
      ctx.response.status = 400;
      ctx.response.body = {
        success: false,
        error: "Code is required"
      };
      return;
    }

    const result = await isolateManager.executeInIsolate(isolateId, code, context);

    ctx.response.status = 200;
    ctx.response.body = {
      success: true,
      data: result
    };
  } catch (error) {
    console.error("Error executing code in isolate:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Failed to execute code in isolate"
    };
  }
});

// POST /api/isolates/execute/:blockId - Execute message in isolate for content block
router.post("/api/isolates/execute/:blockId", async (ctx) => {
  try {
    const blockId = parseInt(ctx.params.blockId);
    if (isNaN(blockId)) {
      ctx.response.status = 400;
      ctx.response.body = {
        success: false,
        error: "Invalid content block ID"
      };
      return;
    }

    const body = await ctx.request.body().value;
    const { type, payload, requestId } = body;

    if (!type) {
      ctx.response.status = 400;
      ctx.response.body = {
        success: false,
        error: "Message type is required"
      };
      return;
    }

    // Find isolate for this content block
    const isolate = await isolateManager.getIsolateByContentBlockId(blockId);
    if (!isolate) {
      ctx.response.status = 404;
      ctx.response.body = {
        success: false,
        error: "No active isolate found for this content block"
      };
      return;
    }

    // Convert message to code execution
    let code = '';
    let context = payload;

    switch (type) {
      case 'save_data':
        code = `saveData('${payload.collection}', ${JSON.stringify(payload.data)});`;
        break;
      case 'load_data':
        code = `loadData('${payload.collection}');`;
        break;
      case 'execute_code':
        code = payload.code;
        context = payload.context;
        break;
      default:
        ctx.response.status = 400;
        ctx.response.body = {
          success: false,
          error: `Unsupported message type: ${type}`
        };
        return;
    }

    const result = await isolateManager.executeInIsolate(isolate.id, code, context);

    ctx.response.status = 200;
    ctx.response.body = {
      success: true,
      result: result.result,
      requestId
    };
  } catch (error) {
    console.error("Error executing message in isolate:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: error instanceof Error ? error.message : String(error)
    };
  }
});

// GET /api/isolates/:id/health - Health check for isolate
router.get("/api/isolates/:id/health", async (ctx) => {
  try {
    const isolateId = ctx.params.id;
    const isHealthy = await isolateManager.healthCheckIsolate(isolateId);

    ctx.response.status = 200;
    ctx.response.body = {
      success: true,
      data: {
        isolateId,
        healthy: isHealthy,
        timestamp: new Date().toISOString()
      }
    };
  } catch (error) {
    console.error("Error checking isolate health:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Failed to check isolate health"
    };
  }
});

// POST /api/proxy - Process request through main thread proxy
router.post("/api/proxy", async (ctx) => {
  try {
    const body = await ctx.request.body().value;
    const { isolateId, contentBlockId, message, userId, permissions } = body;

    if (!isolateId || !contentBlockId || !message) {
      ctx.response.status = 400;
      ctx.response.body = {
        success: false,
        error: "Isolate ID, content block ID, and message are required"
      };
      return;
    }

    const proxyRequest = {
      isolateId,
      contentBlockId,
      message,
      userId: userId || 'demo-user',
      permissions: permissions || ['database', 'network']
    };

    const response = await mainThreadProxy.processRequest(proxyRequest);

    ctx.response.status = response.success ? 200 : 400;
    ctx.response.body = response;
  } catch (error) {
    console.error("Error processing proxy request:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Failed to process proxy request"
    };
  }
});

// Stateless Content Block Rendering Routes

// GET /api/content-blocks/:id/render - Get rendered HTML for content block
router.get("/api/content-blocks/:id/render", async (ctx) => {
  try {
    const blockId = parseInt(ctx.params.id);
    if (isNaN(blockId)) {
      ctx.response.status = 400;
      ctx.response.body = {
        success: false,
        error: "Invalid content block ID"
      };
      return;
    }

    const html = await StatelessContentRenderer.renderContentBlock(blockId);

    ctx.response.status = 200;
    ctx.response.body = {
      success: true,
      html
    };
  } catch (error) {
    console.error("Error rendering content block:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: error instanceof Error ? error.message : String(error)
    };
  }
});

// POST /api/content-blocks/:id/interact - Execute interaction on content block
router.post("/api/content-blocks/:id/interact", async (ctx) => {
  try {
    const blockId = parseInt(ctx.params.id);
    if (isNaN(blockId)) {
      ctx.response.status = 400;
      ctx.response.body = {
        success: false,
        error: "Invalid content block ID"
      };
      return;
    }

    const interaction = await ctx.request.body().value;
    if (!interaction || !interaction.type) {
      ctx.response.status = 400;
      ctx.response.body = {
        success: false,
        error: "Interaction type is required"
      };
      return;
    }

    const html = await StatelessContentRenderer.executeInteraction(blockId, interaction);

    ctx.response.status = 200;
    ctx.response.body = {
      success: true,
      html
    };
  } catch (error) {
    console.error("Error executing interaction:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: error instanceof Error ? error.message : String(error)
    };
  }
});

// GET /api/system/stats - Get system statistics
router.get("/api/system/stats", async (ctx) => {
  try {
    const dbHealth = await db.healthCheck();
    const rendererHealth = await StatelessContentRenderer.healthCheck();

    ctx.response.status = 200;
    ctx.response.body = {
      success: true,
      data: {
        database: {
          healthy: dbHealth,
          status: dbHealth ? 'connected' : 'disconnected'
        },
        renderer: {
          healthy: rendererHealth,
          status: rendererHealth ? 'ready' : 'error'
        },
        system: {
          timestamp: new Date().toISOString(),
          uptime: 0, // Deno doesn't provide uptime in the same way
          memory: Deno.memoryUsage?.() || {}
        }
      }
    };
  } catch (error) {
    console.error("Error getting system stats:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Failed to get system statistics"
    };
  }
});

export { router };
