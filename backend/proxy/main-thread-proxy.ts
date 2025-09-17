import { DB } from "https://deno.land/x/sqlite/mod.ts";
import { IsolateMessage } from "../isolates/content-block-isolate.ts";
import { isolateManager } from "../isolates/isolate-manager.ts";

// Interface for proxy request
export interface ProxyRequest {
  isolateId: string;
  contentBlockId: number;
  message: IsolateMessage;
  userId: string;
  permissions: string[];
}

// Interface for proxy response
export interface ProxyResponse {
  success: boolean;
  result?: any;
  error?: string;
  requestId?: string;
  processingTime: number;
}

// Rate limiting configuration
interface RateLimitConfig {
  maxRequestsPerMinute: number;
  maxRequestsPerHour: number;
  maxConcurrentRequests: number;
}

const DEFAULT_RATE_LIMIT: RateLimitConfig = {
  maxRequestsPerMinute: 100,
  maxRequestsPerHour: 1000,
  maxConcurrentRequests: 10
};

// Main thread proxy class
export class MainThreadProxy {
  private db: DB;
  private rateLimits: Map<string, { minute: number[]; hour: number[]; concurrent: number }> = new Map();
  private activeRequests: Set<string> = new Set();
  private workerMessageHandlers: Map<string, (message: any) => Promise<any>> = new Map();

  constructor(dbPath: string = "./symposium.db") {
    this.db = new DB(dbPath);
    console.log("MainThreadProxy initialized");

    // Clean up rate limiting data periodically
    setInterval(() => this.cleanupRateLimitData(), 60000); // Every minute

    // Set up worker message handlers
    this.setupWorkerMessageHandlers();
  }

  // Set up handlers for messages from workers
  private setupWorkerMessageHandlers(): void {
    this.workerMessageHandlers.set('db_save_data', this.handleWorkerSaveData.bind(this));
    this.workerMessageHandlers.set('db_get_data', this.handleWorkerGetData.bind(this));
    this.workerMessageHandlers.set('log', this.handleWorkerLog.bind(this));
  }

  // Process messages from workers
  async processWorkerMessage(worker: Worker, message: IsolateMessage, contentBlockId: number): Promise<void> {
    try {
      const handler = this.workerMessageHandlers.get(message.type);
      if (!handler) {
        console.warn(`No handler for worker message type: ${message.type}`);
        return;
      }

      const result = await handler(message.payload, contentBlockId);

      // Send response back to worker
      const responseMessage: IsolateMessage = {
        type: `${message.type}_response`,
        payload: result,
        requestId: message.requestId,
        timestamp: Date.now()
      };

      worker.postMessage(responseMessage);
    } catch (error) {
      console.error(`Error processing worker message ${message.type}:`, error);

      // Send error response to worker
      const errorMessage: IsolateMessage = {
        type: 'error',
        payload: {
          success: false,
          error: error instanceof Error ? error.message : String(error)
        },
        requestId: message.requestId,
        timestamp: Date.now()
      };

      worker.postMessage(errorMessage);
    }
  }

  // Process a proxy request from an isolate
  async processRequest(request: ProxyRequest): Promise<ProxyResponse> {
    const startTime = Date.now();
    const requestId = request.message.requestId || `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    try {
      // Validate the request
      const validation = await this.validateRequest(request);
      if (!validation.valid) {
        return {
          success: false,
          error: validation.error,
          requestId,
          processingTime: Date.now() - startTime
        };
      }

      // Check rate limits
      const rateLimitCheck = this.checkRateLimit(request.isolateId);
      if (!rateLimitCheck.allowed) {
        return {
          success: false,
          error: `Rate limit exceeded: ${rateLimitCheck.reason}`,
          requestId,
          processingTime: Date.now() - startTime
        };
      }

      // Check concurrent request limits
      if (this.activeRequests.size >= DEFAULT_RATE_LIMIT.maxConcurrentRequests) {
        return {
          success: false,
          error: "Too many concurrent requests",
          requestId,
          processingTime: Date.now() - startTime
        };
      }

      // Add to active requests
      this.activeRequests.add(requestId);

      // Process the message based on type
      const result = await this.processMessage(request);

      // Remove from active requests
      this.activeRequests.delete(requestId);

      return {
        success: true,
        result,
        requestId,
        processingTime: Date.now() - startTime
      };

    } catch (error) {
      // Remove from active requests on error
      this.activeRequests.delete(requestId);

      console.error(`Proxy request ${requestId} failed:`, error);
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
        requestId,
        processingTime: Date.now() - startTime
      };
    }
  }

  // Validate incoming request
  private async validateRequest(request: ProxyRequest): Promise<{ valid: boolean; error?: string }> {
    // Check if isolate exists and is active
    const isolateExists = await this.checkIsolateExists(request.isolateId);
    if (!isolateExists) {
      return { valid: false, error: "Isolate not found or inactive" };
    }

    // Check if content block exists and belongs to user
    const contentBlockValid = await this.validateContentBlockOwnership(request.contentBlockId, request.userId);
    if (!contentBlockValid) {
      return { valid: false, error: "Content block not found or access denied" };
    }

    // Validate message structure
    if (!request.message.type || !request.message.payload) {
      return { valid: false, error: "Invalid message structure" };
    }

    // Check permissions for the requested operation
    const permissionCheck = this.checkPermissions(request.message.type, request.permissions);
    if (!permissionCheck.allowed) {
      return { valid: false, error: `Permission denied: ${permissionCheck.reason}` };
    }

    return { valid: true };
  }

  // Process the actual message
  private async processMessage(request: ProxyRequest): Promise<any> {
    const { message } = request;

    switch (message.type) {
      case 'db_query':
        return await this.handleDatabaseQuery(message.payload, request.userId);

      case 'db_save_data':
        return await this.handleSaveData(message.payload, request.contentBlockId);

      case 'db_get_data':
        return await this.handleGetData(message.payload, request.contentBlockId);

      case 'workspace_list':
        return await this.handleListWorkspaces(request.userId);

      case 'content_block_create':
        return await this.handleCreateContentBlock(message.payload, request.userId);

      case 'content_block_update':
        return await this.handleUpdateContentBlock(message.payload, request.contentBlockId, request.userId);

      case 'ping':
        return { pong: true, timestamp: Date.now() };

      case 'health_check':
        return await this.handleHealthCheck();

      default:
        throw new Error(`Unknown message type: ${message.type}`);
    }
  }

  // Database query handler with security
  private async handleDatabaseQuery(payload: any, userId: string): Promise<any> {
    const { query, params = [] } = payload;

    // Basic SQL injection protection
    if (this.containsDangerousSQL(query)) {
      throw new Error("Potentially dangerous SQL query detected");
    }

    // Add user context to query for security
    const secureQuery = this.addUserContext(query, userId);

    console.log(`Executing secure query for user ${userId}: ${secureQuery}`);

    try {
      const result = this.db.query(secureQuery, params);
      return {
        rows: result,
        affectedRows: result.length
      };
    } catch (error) {
      console.error("Database query failed:", error);
      throw new Error("Database operation failed");
    }
  }

  // Save data handler
  private async handleSaveData(payload: any, contentBlockId: number): Promise<any> {
    const { key, value } = payload;

    if (!key || value === undefined) {
      throw new Error("Key and value are required");
    }

    // Validate key format (no special characters that could be used for injection)
    if (!/^[a-zA-Z0-9_-]+$/.test(key)) {
      throw new Error("Invalid key format");
    }

    await this.db.query(
      "INSERT OR REPLACE INTO content_block_data (content_block_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)",
      [contentBlockId, key, JSON.stringify(value)]
    );

    return { success: true, key };
  }

  // Get data handler
  private async handleGetData(payload: any, contentBlockId: number): Promise<any> {
    const { key } = payload;

    if (key) {
      // Validate key format
      if (!/^[a-zA-Z0-9_-]+$/.test(key)) {
        throw new Error("Invalid key format");
      }

      const results = this.db.query(
        "SELECT value FROM content_block_data WHERE content_block_id = ? AND key = ?",
        [contentBlockId, key]
      );

      if (results.length > 0) {
        const value = results[0][0];
        try {
          return { key, value: JSON.parse(String(value)) };
        } catch {
          return { key, value: String(value) };
        }
      }

      return { key, value: null, found: false };
    } else {
      // Return all data for the content block
      const results = this.db.query(
        "SELECT key, value FROM content_block_data WHERE content_block_id = ?",
        [contentBlockId]
      );

      const data: Record<string, any> = {};
      results.forEach((row) => {
        const key = String(row[0]);
        const value = row[1];
        try {
          data[key] = JSON.parse(String(value));
        } catch {
          data[key] = String(value);
        }
      });

      return { data };
    }
  }

  // Workspace operations
  private async handleListWorkspaces(userId: string): Promise<any> {
    const workspaces = this.db.query(
      "SELECT * FROM workspaces WHERE user_id = ? ORDER BY updated_at DESC",
      [userId]
    );

    return { workspaces };
  }

  // Content block operations
  private async handleCreateContentBlock(payload: any, userId: string): Promise<any> {
    const { workspaceId, name, htmlContent, markdownNotes } = payload;

    if (!name || !htmlContent) {
      throw new Error("Name and HTML content are required");
    }

    this.db.query(
      "INSERT INTO content_blocks (workspace_id, name, html_content, markdown_notes, user_id) VALUES (?, ?, ?, ?, ?)",
      [workspaceId || 1, name, htmlContent, markdownNotes || "", userId]
    );

    const contentBlockId = this.db.lastInsertRowId;

    return { contentBlockId };
  }

  private async handleUpdateContentBlock(payload: any, contentBlockId: number, userId: string): Promise<any> {
    const { name, htmlContent, markdownNotes } = payload;

    if (!name || !htmlContent) {
      throw new Error("Name and HTML content are required");
    }

    // Verify ownership
    const ownershipCheck = this.db.query(
      "SELECT id FROM content_blocks WHERE id = ? AND user_id = ?",
      [contentBlockId, userId]
    );

    if (ownershipCheck.length === 0) {
      throw new Error("Content block not found or access denied");
    }

    this.db.query(
      "UPDATE content_blocks SET name = ?, html_content = ?, markdown_notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [name, htmlContent, markdownNotes || "", contentBlockId]
    );

    return { success: true };
  }

  // Health check
  private async handleHealthCheck(): Promise<any> {
    const dbHealth = this.db.query("SELECT 1").length > 0;

    return {
      healthy: dbHealth,
      timestamp: Date.now(),
      activeRequests: this.activeRequests.size,
      rateLimitMapSize: this.rateLimits.size
    };
  }

  // Helper methods

  private async checkIsolateExists(isolateId: string): Promise<boolean> {
    // In a real implementation, this would check with the isolate manager
    // For now, we'll just return true
    return true;
  }

  private async validateContentBlockOwnership(contentBlockId: number, userId: string): Promise<boolean> {
    const results = this.db.query(
      "SELECT id FROM content_blocks WHERE id = ? AND user_id = ?",
      [contentBlockId, userId]
    );

    return results.length > 0;
  }

  private checkPermissions(messageType: string, permissions: string[]): { allowed: boolean; reason?: string } {
    // Define permission requirements for different operations
    const permissionMap: Record<string, string[]> = {
      'db_query': ['database'],
      'db_save_data': ['database'],
      'db_get_data': ['database'],
      'workspace_list': ['read'],
      'content_block_create': ['write'],
      'content_block_update': ['write'],
      'ping': [],
      'health_check': []
    };

    const requiredPermissions = permissionMap[messageType] || ['admin'];

    for (const required of requiredPermissions) {
      if (!permissions.includes(required)) {
        return { allowed: false, reason: `Missing permission: ${required}` };
      }
    }

    return { allowed: true };
  }

  private checkRateLimit(isolateId: string): { allowed: boolean; reason?: string } {
    const now = Date.now();
    const oneMinute = 60 * 1000;
    const oneHour = 60 * 60 * 1000;

    if (!this.rateLimits.has(isolateId)) {
      this.rateLimits.set(isolateId, { minute: [], hour: [], concurrent: 0 });
    }

    const limits = this.rateLimits.get(isolateId)!;

    // Clean old entries
    limits.minute = limits.minute.filter(time => now - time < oneMinute);
    limits.hour = limits.hour.filter(time => now - time < oneHour);

    // Check limits
    if (limits.minute.length >= DEFAULT_RATE_LIMIT.maxRequestsPerMinute) {
      return { allowed: false, reason: "Too many requests per minute" };
    }

    if (limits.hour.length >= DEFAULT_RATE_LIMIT.maxRequestsPerHour) {
      return { allowed: false, reason: "Too many requests per hour" };
    }

    // Add current request
    limits.minute.push(now);
    limits.hour.push(now);

    return { allowed: true };
  }

  private containsDangerousSQL(query: string): boolean {
    // Basic check for potentially dangerous SQL patterns
    const dangerousPatterns = [
      /DROP\s+/i,
      /DELETE\s+FROM/i,
      /TRUNCATE/i,
      /ALTER\s+TABLE/i,
      /CREATE\s+TABLE/i,
      /;--/i,  // SQL injection attempt
      /\/\*.*\*\//i,  // Block comments that might hide malicious code
    ];

    return dangerousPatterns.some(pattern => pattern.test(query));
  }

  private addUserContext(query: string, userId: string): string {
    // Add user context to SELECT queries for security
    if (query.toUpperCase().includes('SELECT') && !query.includes('user_id')) {
      // This is a simplified example - in production, you'd want more sophisticated query analysis
      return query.replace(/WHERE/i, `WHERE user_id = '${userId}' AND `);
    }

    return query;
  }

  private cleanupRateLimitData(): void {
    const now = Date.now();
    const oneHour = 60 * 60 * 1000;

    for (const [isolateId, limits] of this.rateLimits.entries()) {
      limits.hour = limits.hour.filter(time => now - time < oneHour);

      // Remove empty entries
      if (limits.minute.length === 0 && limits.hour.length === 0) {
        this.rateLimits.delete(isolateId);
      }
    }
  }

  // Worker message handlers

  // Handle save data requests from workers
  private async handleWorkerSaveData(payload: any, contentBlockId: number): Promise<any> {
    return await this.handleSaveData(payload, contentBlockId);
  }

  // Handle get data requests from workers
  private async handleWorkerGetData(payload: any, contentBlockId: number): Promise<any> {
    return await this.handleGetData(payload, contentBlockId);
  }

  // Handle log messages from workers
  private async handleWorkerLog(payload: any, contentBlockId: number): Promise<any> {
    console.log(`[Worker ${contentBlockId}] ${payload.message}`);
    return { logged: true };
  }

  // Close the proxy
  close(): void {
    this.db.close();
    this.rateLimits.clear();
    this.activeRequests.clear();
    console.log("MainThreadProxy closed");
  }
}

// Export singleton instance
export const mainThreadProxy = new MainThreadProxy();
