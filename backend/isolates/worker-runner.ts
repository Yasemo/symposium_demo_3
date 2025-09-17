// Worker Runner for Content Block Execution
// This script runs in a Deno Worker and executes content block code in isolation

import { IsolateMessage } from "./content-block-isolate.ts";

// Worker context - maintains state for the content block
interface WorkerContext {
  contentBlockId: number;
  runtimeData: Record<string, any>;
  permissions: string[];
  initialized: boolean;
}

// Global context for this worker
let workerContext: WorkerContext = {
  contentBlockId: 0,
  runtimeData: {},
  permissions: [],
  initialized: false
};

// Available APIs that can be called from content block code
const availableAPIs = {
  // Data persistence API
  saveData: async (key: string, value: any) => {
    if (!workerContext.permissions.includes('database')) {
      throw new Error('Database permission not granted');
    }

    workerContext.runtimeData[key] = value;

    // Send message to main thread to persist data
    const message: IsolateMessage = {
      type: 'db_save_data',
      payload: { key, value },
      timestamp: Date.now()
    };

    self.postMessage(message);

    return { success: true, key };
  },

  loadData: async (key?: string) => {
    if (!workerContext.permissions.includes('database')) {
      throw new Error('Database permission not granted');
    }

    // Send message to main thread to load data
    const message: IsolateMessage = {
      type: 'db_get_data',
      payload: { key },
      timestamp: Date.now()
    };

    self.postMessage(message);

    // Wait for response from main thread
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Database operation timeout'));
      }, 10000); // 10 second timeout

      const responseHandler = (event: MessageEvent) => {
        const response: IsolateMessage = event.data;
        if (response.type === 'db_get_data_response') {
          self.removeEventListener('message', responseHandler);
          clearTimeout(timeout);
          resolve(response.payload);
        }
      };

      self.addEventListener('message', responseHandler);
    });
  },

  // Logging API
  log: (message: any) => {
    console.log(`[Isolate ${workerContext.contentBlockId}]`, message);

    // Send log message to main thread
    const logMessage: IsolateMessage = {
      type: 'log',
      payload: { message, level: 'info' },
      timestamp: Date.now()
    };

    self.postMessage(logMessage);
  },

  // Health check API
  ping: () => {
    return {
      pong: true,
      contentBlockId: workerContext.contentBlockId,
      timestamp: Date.now(),
      initialized: workerContext.initialized
    };
  }
};

// Initialize the worker with content block context
function initializeWorker(context: WorkerContext) {
  workerContext = { ...context, initialized: true };
  console.log(`Worker initialized for content block ${context.contentBlockId}`);
}

// Execute code in the worker context
async function executeCode(code: string, context?: any): Promise<any> {
  try {
    // Create a function with access to available APIs
    const executeFunction = new Function(
      'APIs',
      'context',
      `
        "use strict";
        const { saveData, loadData, log, ping } = APIs;

        // Make APIs available globally in the execution context
        globalThis.saveData = saveData;
        globalThis.loadData = loadData;
        globalThis.log = log;
        globalThis.ping = ping;

        // Execute the user code
        try {
          ${code}
        } catch (error) {
          throw new Error('Code execution failed: ' + error.message);
        }
      `
    );

    // Execute the code with APIs and context
    const result = await executeFunction(availableAPIs, context || {});

    return {
      success: true,
      result,
      executionTime: Date.now()
    };

  } catch (error) {
    console.error('Worker execution error:', error);

    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
      executionTime: Date.now()
    };
  }
}

// Handle messages from the main thread
self.onmessage = async (event: MessageEvent) => {
  const message: IsolateMessage = event.data;

  try {
    let response: any;

    switch (message.type) {
      case 'initialize':
        initializeWorker(message.payload);
        response = { success: true, initialized: true };
        break;

      case 'execute':
        response = await executeCode(message.payload.code, message.payload.context);
        break;

      case 'ping':
        response = availableAPIs.ping();
        break;

      case 'get_context':
        response = {
          contentBlockId: workerContext.contentBlockId,
          runtimeData: workerContext.runtimeData,
          permissions: workerContext.permissions,
          initialized: workerContext.initialized
        };
        break;

      case 'update_data':
        workerContext.runtimeData = { ...workerContext.runtimeData, ...message.payload };
        response = { success: true };
        break;

      default:
        response = { success: false, error: `Unknown message type: ${message.type}` };
    }

    // Send response back to main thread
    const responseMessage: IsolateMessage = {
      type: `${message.type}_response`,
      payload: response,
      requestId: message.requestId,
      timestamp: Date.now()
    };

    self.postMessage(responseMessage);

  } catch (error) {
    // Send error response
    const errorMessage: IsolateMessage = {
      type: 'error',
      payload: {
        success: false,
        error: error instanceof Error ? error.message : String(error),
        originalMessage: message
      },
      requestId: message.requestId,
      timestamp: Date.now()
    };

    self.postMessage(errorMessage);
  }
};

// Signal that worker is ready
self.postMessage({
  type: 'worker_ready',
  payload: { ready: true },
  timestamp: Date.now()
} as IsolateMessage);
