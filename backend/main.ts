import { Application } from "oak";
import { oakCors } from "https://deno.land/x/cors@v1.2.2/mod.ts";
import { db } from "./database/database.ts";
import { router } from "./api/routes.ts";
import { isolateManager } from "./isolates/isolate-manager.ts";
import { mainThreadProxy } from "./proxy/main-thread-proxy.ts";

// Initialize Oak application
const app = new Application();

// Middleware setup
app.use(oakCors({
  origin: true, // Allow all origins for demo purposes
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));

// Static file serving for frontend
app.use(async (ctx, next) => {
  try {
    await ctx.send({
      root: `${Deno.cwd()}/frontend`,
      index: "index.html",
    });
  } catch {
    await next();
  }
});

// Health check endpoint
router.get("/api/health", async (ctx) => {
  try {
    const dbHealth = await db.healthCheck();
    ctx.response.status = 200;
    ctx.response.body = {
      status: "healthy",
      timestamp: new Date().toISOString(),
      database: dbHealth ? "connected" : "disconnected",
      version: "1.0.0"
    };
  } catch (error) {
    ctx.response.status = 500;
    ctx.response.body = {
      status: "unhealthy",
      error: error instanceof Error ? error.message : "Unknown error",
      timestamp: new Date().toISOString()
    };
  }
});

// Workspace restoration endpoint (for stateless operation)
router.get("/api/restore", async (ctx) => {
  try {
    // Get user ID from query parameter (in a real app, this would come from authentication)
    const userId = ctx.request.url.searchParams.get("userId") || "demo-user";

    const workspaces = await db.listWorkspaces(userId);
    const contentBlocks = await db.listContentBlocks(userId);

    ctx.response.status = 200;
    ctx.response.body = {
      success: true,
      data: {
        workspaces,
        contentBlocks,
        userId
      }
    };
  } catch (error) {
    console.error("Workspace restoration error:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Failed to restore workspace state"
    };
  }
});

// Register routes
app.use(router.routes());
app.use(router.allowedMethods());

// Error handling middleware
app.use(async (ctx, next) => {
  try {
    await next();
  } catch (error) {
    console.error("Unhandled error:", error);
    ctx.response.status = 500;
    ctx.response.body = {
      success: false,
      error: "Internal server error"
    };
  }
});

// Graceful shutdown handling
const handleShutdown = () => {
  console.log("Shutting down server...");
  db.close();
  Deno.exit(0);
};

// Listen for shutdown signals (SIGTERM not supported on Windows)
Deno.addSignalListener("SIGINT", handleShutdown);

// Start server
const PORT = parseInt(Deno.env.get("PORT") || "8000");
console.log(`🚀 Symposium Demo Server starting on port ${PORT}`);
console.log(`📊 Database initialized and ready`);
console.log(`🌐 Frontend served from: http://localhost:${PORT}`);
console.log(`🔍 Health check: http://localhost:${PORT}/api/health`);

await app.listen({ port: PORT });
