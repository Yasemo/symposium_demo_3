// Interface for messages between isolates and main thread
export interface IsolateMessage {
  type: string;
  payload: any;
  requestId?: string;
  timestamp: number;
}

// Interface for isolate execution context
export interface IsolateContext {
  contentBlockId: number;
  htmlContent: string;
  runtimeData: Record<string, any>;
  permissions: string[];
}

// Content block isolate class structure
export class ContentBlockIsolate {
  private context: IsolateContext;
  private messageHandlers: Map<string, (message: IsolateMessage) => Promise<any>> = new Map();
  private isActive: boolean = false;

  constructor(context: IsolateContext) {
    this.context = context;
    this.setupDefaultHandlers();
    console.log(`ContentBlockIsolate created for content block ${context.contentBlockId}`);
  }

  // Set up default message handlers
  private setupDefaultHandlers(): void {
    // Handle database operations
    this.messageHandlers.set('db_query', this.handleDatabaseQuery.bind(this));
    this.messageHandlers.set('db_save_data', this.handleSaveData.bind(this));
    this.messageHandlers.set('db_get_data', this.handleGetData.bind(this));

    // Handle content block operations
    this.messageHandlers.set('get_content', this.handleGetContent.bind(this));
    this.messageHandlers.set('update_content', this.handleUpdateContent.bind(this));

    // Handle utility operations
    this.messageHandlers.set('ping', this.handlePing.bind(this));
    this.messageHandlers.set('health_check', this.handleHealthCheck.bind(this));
  }

  // Process incoming messages
  async processMessage(message: IsolateMessage): Promise<any> {
    try {
      const handler = this.messageHandlers.get(message.type);
      if (!handler) {
        throw new Error(`Unknown message type: ${message.type}`);
      }

      console.log(`Processing message type: ${message.type} for isolate ${this.context.contentBlockId}`);
      const result = await handler(message);

      return {
        success: true,
        requestId: message.requestId,
        result,
        timestamp: Date.now()
      };
    } catch (error) {
      console.error(`Error processing message ${message.type}:`, error);
      return {
        success: false,
        requestId: message.requestId,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: Date.now()
      };
    }
  }

  // Database query handler
  private async handleDatabaseQuery(message: IsolateMessage): Promise<any> {
    // In a real implementation, this would execute database queries
    // For now, we'll just simulate the operation
    const { query, params } = message.payload;

    console.log(`Database query simulation: ${query} with params:`, params);

    // Simulate some basic queries
    if (query.includes('SELECT') && query.includes('content_blocks')) {
      return {
        rows: [
          [this.context.contentBlockId, this.context.htmlContent.substring(0, 100) + '...', 'demo-user']
        ],
        columns: ['id', 'html_content', 'user_id']
      };
    }

    return { affectedRows: 1 };
  }

  // Save data handler
  private async handleSaveData(message: IsolateMessage): Promise<any> {
    const { key, value } = message.payload;

    if (!key || value === undefined) {
      throw new Error('Key and value are required for save operation');
    }

    // Update local runtime data
    this.context.runtimeData[key] = value;

    console.log(`Saved data for key: ${key} in isolate ${this.context.contentBlockId}`);

    return { success: true, key, timestamp: Date.now() };
  }

  // Get data handler
  private async handleGetData(message: IsolateMessage): Promise<any> {
    const { key } = message.payload;

    if (!key) {
      // Return all data if no key specified
      return { data: this.context.runtimeData };
    }

    const value = this.context.runtimeData[key];
    return { key, value, found: value !== undefined };
  }

  // Get content handler
  private async handleGetContent(message: IsolateMessage): Promise<any> {
    return {
      contentBlockId: this.context.contentBlockId,
      htmlContent: this.context.htmlContent,
      runtimeData: this.context.runtimeData
    };
  }

  // Update content handler
  private async handleUpdateContent(message: IsolateMessage): Promise<any> {
    const { htmlContent, markdownNotes } = message.payload;

    if (htmlContent) {
      this.context.htmlContent = htmlContent;
      console.log(`Updated HTML content for isolate ${this.context.contentBlockId}`);
    }

    return { success: true, updated: ['htmlContent'] };
  }

  // Ping handler for connectivity testing
  private async handlePing(message: IsolateMessage): Promise<any> {
    return {
      pong: true,
      isolateId: this.context.contentBlockId,
      timestamp: Date.now()
    };
  }

  // Health check handler
  private async handleHealthCheck(message: IsolateMessage): Promise<any> {
    return {
      healthy: this.isActive,
      contentBlockId: this.context.contentBlockId,
      uptime: Date.now() - message.timestamp,
      memoryUsage: 'simulated', // In real implementation, this would be actual memory usage
      activeHandlers: Array.from(this.messageHandlers.keys())
    };
  }

  // Add custom message handler
  addMessageHandler(type: string, handler: (message: IsolateMessage) => Promise<any>): void {
    this.messageHandlers.set(type, handler);
    console.log(`Added custom message handler for type: ${type}`);
  }

  // Remove message handler
  removeMessageHandler(type: string): boolean {
    const removed = this.messageHandlers.delete(type);
    if (removed) {
      console.log(`Removed message handler for type: ${type}`);
    }
    return removed;
  }

  // Activate the isolate
  activate(): void {
    this.isActive = true;
    console.log(`Activated isolate for content block ${this.context.contentBlockId}`);
  }

  // Deactivate the isolate
  deactivate(): void {
    this.isActive = false;
    console.log(`Deactivated isolate for content block ${this.context.contentBlockId}`);
  }

  // Check if isolate is active
  isIsolateActive(): boolean {
    return this.isActive;
  }

  // Get isolate context
  getContext(): IsolateContext {
    return { ...this.context };
  }

  // Update runtime data
  updateRuntimeData(data: Record<string, any>): void {
    this.context.runtimeData = { ...this.context.runtimeData, ...data };
  }

  // Serialize isolate state for persistence
  serializeState(): string {
    return JSON.stringify({
      context: this.context,
      isActive: this.isActive,
      handlers: Array.from(this.messageHandlers.keys()),
      timestamp: Date.now()
    });
  }

  // Deserialize isolate state
  static deserializeState(stateJson: string): ContentBlockIsolate {
    const state = JSON.parse(stateJson);
    const isolate = new ContentBlockIsolate(state.context);
    isolate.isActive = state.isActive;
    return isolate;
  }
}

// Factory function to create isolates
export function createContentBlockIsolate(
  contentBlockId: number,
  htmlContent: string,
  runtimeData: Record<string, any> = {}
): ContentBlockIsolate {
  const context: IsolateContext = {
    contentBlockId,
    htmlContent,
    runtimeData,
    permissions: ['database', 'network'] // Default permissions
  };

  const isolate = new ContentBlockIsolate(context);
  isolate.activate();

  return isolate;
}
