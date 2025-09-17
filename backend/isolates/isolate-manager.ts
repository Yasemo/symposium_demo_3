import { DB } from "https://deno.land/x/sqlite/mod.ts";
import { IsolateMessage } from "./content-block-isolate.ts";
import { mainThreadProxy } from "../proxy/main-thread-proxy.ts";

// Interface for isolate information
export interface IsolateInfo {
  id: string;
  contentBlockId: number;
  createdAt: Date;
  lastActivity: Date;
  status: 'active' | 'inactive' | 'error';
  memoryUsage?: number;
  worker?: Worker;
  context?: any;
}

// Worker-based isolate manager class
export class IsolateManager {
  private isolates: Map<string, IsolateInfo> = new Map();
  private db: DB;
  private cleanupInterval: number;
  private workerPromises: Map<string, Promise<any>> = new Map();

  constructor(dbPath: string = "./symposium.db") {
    this.db = new DB(dbPath);
    this.cleanupInterval = setInterval(() => this.cleanupInactiveIsolates(), 60000); // Clean up every minute
    console.log("IsolateManager initialized with worker support");
  }

  // Create a new isolate for a content block
  async createIsolate(contentBlockId: number, htmlContent: string): Promise<string> {
    const isolateId = `isolate_${contentBlockId}_${Date.now()}`;

    // Create a new worker for this isolate
    const worker = new Worker(
      new URL("./worker-runner.ts", import.meta.url),
      {
        type: "module",
        name: `isolate-${isolateId}`
      }
    );

    // Set up message handler for worker communication
    worker.onmessage = (event: MessageEvent) => {
      const message: IsolateMessage = event.data;

      // Handle worker messages by forwarding to proxy
      if (message.type !== 'worker_ready') {
        mainThreadProxy.processWorkerMessage(worker, message, contentBlockId).catch(error => {
          console.error(`Error processing worker message:`, error);
        });
      }
    };

    // Handle worker errors
    worker.onerror = (error) => {
      console.error(`Worker error for isolate ${isolateId}:`, error);
      const isolate = this.isolates.get(isolateId);
      if (isolate) {
        isolate.status = 'error';
      }
    };

    const isolateInfo: IsolateInfo = {
      id: isolateId,
      contentBlockId,
      createdAt: new Date(),
      lastActivity: new Date(),
      status: 'active',
      worker
    };

    this.isolates.set(isolateId, isolateInfo);

    console.log(`Created isolate ${isolateId} for content block ${contentBlockId}`);

    // Initialize isolate with content block context
    try {
      await this.initializeIsolateContext(isolateId, contentBlockId, htmlContent);
      console.log(`Isolate ${isolateId} context initialized successfully`);
    } catch (error) {
      console.error(`Failed to initialize isolate ${isolateId} context:`, error);
      isolateInfo.status = 'error';
      worker.terminate();
    }

    return isolateId;
  }

  // Get isolate information
  getIsolate(isolateId: string): IsolateInfo | null {
    const isolate = this.isolates.get(isolateId);
    if (isolate) {
      isolate.lastActivity = new Date();
      return isolate;
    }
    return null;
  }

  // Get isolate by content block ID (lazy loading)
  async getIsolateByContentBlockId(contentBlockId: number): Promise<IsolateInfo | null> {
    // First check if we already have an isolate for this content block
    for (const isolate of this.isolates.values()) {
      if (isolate.contentBlockId === contentBlockId && isolate.status === 'active') {
        isolate.lastActivity = new Date();
        return isolate;
      }
    }

    // If not found, we would create one, but for now just return null
    // In a real implementation, this would fetch the content block and create an isolate
    return null;
  }

  // Destroy an isolate
  destroyIsolate(isolateId: string): boolean {
    const isolate = this.isolates.get(isolateId);
    if (isolate) {
      isolate.status = 'inactive';
      console.log(`Destroyed isolate ${isolateId}`);

      // Terminate the worker if it exists
      if (isolate.worker) {
        isolate.worker.terminate();
      }

      // Remove from isolates map immediately for proper cleanup
      this.isolates.delete(isolateId);

      return true;
    }
    return false;
  }

  // List all active isolates
  listActiveIsolates(): IsolateInfo[] {
    return Array.from(this.isolates.values()).filter(isolate => isolate.status === 'active');
  }

  // Get isolate statistics
  getIsolateStats(): {
    total: number;
    active: number;
    inactive: number;
    error: number;
  } {
    const isolates = Array.from(this.isolates.values());
    return {
      total: isolates.length,
      active: isolates.filter(i => i.status === 'active').length,
      inactive: isolates.filter(i => i.status === 'inactive').length,
      error: isolates.filter(i => i.status === 'error').length
    };
  }

  // Health check for an isolate
  async healthCheckIsolate(isolateId: string): Promise<boolean> {
    const isolate = this.isolates.get(isolateId);
    if (!isolate) return false;

    // In a real implementation, this would check if the V8 isolate is still responsive
    // For now, we'll just check if it's been active recently
    const now = new Date();
    const timeSinceLastActivity = now.getTime() - isolate.lastActivity.getTime();
    const isHealthy = timeSinceLastActivity < 300000; // 5 minutes

    if (!isHealthy) {
      isolate.status = 'error';
    }

    return isHealthy;
  }

  // Initialize isolate context with content block data
  private async initializeIsolateContext(isolateId: string, contentBlockId: number, htmlContent: string): Promise<void> {
    const isolate = this.isolates.get(isolateId);
    if (!isolate || !isolate.worker) {
      throw new Error(`Isolate ${isolateId} not found or has no worker`);
    }

    try {
      // Load existing data for the content block
      const existingData = await this.loadContentBlockData(contentBlockId);

      // Create isolate context
      const context = {
        contentBlockId,
        runtimeData: existingData,
        permissions: ['database', 'network', 'filesystem'],
        initialized: false
      };

      // Send initialization message to worker
      const initMessage: IsolateMessage = {
        type: 'initialize',
        payload: context,
        timestamp: Date.now()
      };

      const initResponse = await this.sendMessageToWorker(isolate.worker, initMessage);

      if (!initResponse.success) {
        throw new Error(`Worker initialization failed: ${initResponse.error}`);
      }

      // Store context in database for persistence
      await this.saveIsolateContext(isolateId, {
        ...context,
        htmlContent,
        isolateId,
        createdAt: new Date().toISOString()
      });

      // Store context in isolate info
      isolate.context = context;

      console.log(`Isolate context initialized for ${isolateId} with ${Object.keys(existingData).length} data keys`);
    } catch (error) {
      console.error(`Failed to initialize isolate context for ${isolateId}:`, error);
      throw error;
    }
  }

  // Load content block data from database
  private async loadContentBlockData(contentBlockId: number): Promise<Record<string, any>> {
    try {
      const results = this.db.query(
        "SELECT key, value FROM content_block_data WHERE content_block_id = ?",
        [contentBlockId]
      );

      const data: Record<string, any> = {};
      results.forEach((row) => {
        const key = String(row[0]);
        const value = String(row[1]);
        try {
          data[key] = JSON.parse(value);
        } catch {
          data[key] = value;
        }
      });

      return data;
    } catch (error) {
      console.error(`Failed to load content block data for ${contentBlockId}:`, error);
      return {};
    }
  }

  // Save isolate context to database
  private async saveIsolateContext(isolateId: string, context: any): Promise<void> {
    try {
      const contextJson = JSON.stringify(context);
      this.db.query(
        "INSERT OR REPLACE INTO content_block_data (content_block_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)",
        [context.contentBlockId, `isolate_${isolateId}`, contextJson]
      );
    } catch (error) {
      console.error(`Failed to save isolate context for ${isolateId}:`, error);
      throw error;
    }
  }

  // Execute code in isolate context
  async executeInIsolate(isolateId: string, code: string, context?: any): Promise<any> {
    const isolate = this.isolates.get(isolateId);
    if (!isolate || isolate.status !== 'active' || !isolate.worker) {
      throw new Error(`Isolate ${isolateId} not found, not active, or has no worker`);
    }

    isolate.lastActivity = new Date();

    try {
      // Basic security checks
      if (this.containsDangerousCode(code)) {
        throw new Error('Potentially dangerous code detected');
      }

      console.log(`Executing code in isolate ${isolateId}:`, code.substring(0, 100) + '...');

      // Send execution message to worker
      const executeMessage: IsolateMessage = {
        type: 'execute',
        payload: { code, context },
        timestamp: Date.now()
      };

      const response = await this.sendMessageToWorker(isolate.worker, executeMessage);

      if (!response.success) {
        throw new Error(`Code execution failed: ${response.error}`);
      }

      return {
        success: true,
        result: response.result,
        executionTime: Date.now() - isolate.lastActivity.getTime()
      };
    } catch (error) {
      console.error(`Code execution failed in isolate ${isolateId}:`, error);
      isolate.status = 'error';
      throw error;
    }
  }

  // Send message to worker and wait for response
  private async sendMessageToWorker(worker: Worker, message: IsolateMessage): Promise<any> {
    return new Promise((resolve, reject) => {
      const requestId = message.requestId || `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      message.requestId = requestId;

      // Set up timeout
      const timeout = setTimeout(() => {
        reject(new Error(`Worker message timeout for request ${requestId}`));
      }, 30000); // 30 second timeout

      // Listen for response
      const messageHandler = (event: MessageEvent) => {
        const response: IsolateMessage = event.data;

        if (response.requestId === requestId) {
          worker.removeEventListener('message', messageHandler);
          clearTimeout(timeout);

          if (response.type.endsWith('_response')) {
            resolve(response.payload);
          } else if (response.type === 'error') {
            reject(new Error(response.payload.error || 'Worker error'));
          }
        }
      };

      worker.addEventListener('message', messageHandler);
      worker.postMessage(message);
    });
  }

  // Check for dangerous code patterns
  private containsDangerousCode(code: string): boolean {
    const dangerousPatterns = [
      /eval\s*\(/i,
      /Function\s*\(/i,
      /setTimeout\s*\(/i,
      /setInterval\s*\(/i,
      /import\s*\(/i,
      /require\s*\(/i,
      /process\./i,
      /global\./i,
      /window\./i,
      /document\./i,
      /Deno\./i
    ];

    return dangerousPatterns.some(pattern => pattern.test(code));
  }

  // Clean up inactive isolates
  private cleanupInactiveIsolates(): void {
    const now = new Date();
    const timeoutMs = 300000; // 5 minutes

    for (const [isolateId, isolate] of this.isolates.entries()) {
      const timeSinceLastActivity = now.getTime() - isolate.lastActivity.getTime();

      if (timeSinceLastActivity > timeoutMs) {
        console.log(`Cleaning up inactive isolate ${isolateId}`);

        // Terminate worker if it exists
        if (isolate.worker) {
          isolate.worker.terminate();
        }

        this.isolates.delete(isolateId);
      }
    }
  }

  // Close the isolate manager
  close(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }

    // Clean up all isolates and terminate workers
    for (const [isolateId, isolate] of this.isolates.entries()) {
      if (isolate.worker) {
        isolate.worker.terminate();
      }
    }

    this.isolates.clear();
    this.db.close();
    console.log("IsolateManager closed");
  }
}

// Export singleton instance
export const isolateManager = new IsolateManager();
