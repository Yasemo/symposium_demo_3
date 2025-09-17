// Stateless Render Worker for Symposium Demo
// Ephemeral worker that simulates DOM environment for content block rendering

import { DOMParser } from "https://deno.land/x/deno_dom/deno-dom-wasm.ts";

// Worker message types
interface RenderMessage {
  type: 'render' | 'interact' | 'ping';
  htmlContent?: string;
  state?: Record<string, any>;
  interaction?: {
    type: string;
    params?: any;
    blockId: number;
  };
  blockId?: number;
}

interface RenderResult {
  success: boolean;
  html?: string;
  error?: string;
  state?: Record<string, any>;
}

// Global state for this worker instance
let workerState: Record<string, any> = {};
let document: any = null;
let window: any = null;

// Symposium API implementation for worker
const SymposiumAPI = {
    // Data persistence (simulated - actual persistence handled by main thread)
    async saveData(key: string, value: any): Promise<void> {
        workerState[key] = value;
        console.log(`[Worker] Saved data: ${key} =`, value);
    },

    async loadData(key: string): Promise<any> {
        const value = workerState[key];
        console.log(`[Worker] Loaded data: ${key} =`, value);
        // Return the value directly, not wrapped in an object
        return value;
    },

  // Logging
  log: (message: string, level: string = 'info') => {
    console.log(`[Worker ${level.toUpperCase()}] ${message}`);
  }
};

// Initialize DOM environment
function initializeDOM(htmlContent: string, initialState: Record<string, any>) {
  try {
    console.log('[Worker] Initializing DOM environment');
    console.log('[Worker] Initial state received:', initialState);

    // Parse HTML content
    const parser = new DOMParser();
    document = parser.parseFromString(htmlContent, "text/html");

    if (!document) {
      throw new Error('Failed to parse HTML content');
    }

    // Set initial state BEFORE creating window object
    workerState = { ...initialState };
    console.log('[Worker] Worker state initialized with:', workerState);

    // Create window-like object with DOM APIs
    window = {
      document,
      console,

      // Basic window APIs
      setTimeout: (fn: Function, delay: number) => setTimeout(fn, delay),
      clearTimeout: clearTimeout,
      setInterval: (fn: Function, delay: number) => setInterval(fn, delay),
      clearInterval: clearInterval,

      // Event handling
      addEventListener: (type: string, listener: Function) => {
        // Basic event listener support
        console.log(`[Worker] Adding ${type} event listener`);
      },

      // Symposium API
      SymposiumAPI,

      // Make initial state directly available for immediate access
      __SYMPOSIUM_INITIAL_STATE__: workerState
    };

    // Inject Symposium API and initial state into global scope
    (globalThis as any).window = window;
    (globalThis as any).document = document;
    (globalThis as any).SymposiumAPI = SymposiumAPI;
    (globalThis as any).__SYMPOSIUM_INITIAL_STATE__ = workerState;

    console.log('[Worker] DOM environment initialized successfully');
    console.log('[Worker] Available global state:', (globalThis as any).__SYMPOSIUM_INITIAL_STATE__);
    return true;

  } catch (error) {
    console.error('[Worker] Failed to initialize DOM:', error);
    return false;
  }
}

// Execute user JavaScript code
async function executeUserCode(jsCode: string): Promise<{ success: boolean; error?: string }> {
  try {
    console.log('[Worker] Executing user code');

    // Create a safe execution context
    const executeFunction = new Function('window', 'document', 'SymposiumAPI', `
      "use strict";
      try {
        ${jsCode}
        return { success: true };
      } catch (error) {
        return { success: false, error: error.message };
      }
    `);

    const result = await executeFunction(window, document, SymposiumAPI);

    if (!result.success) {
      return { success: false, error: result.error };
    }

    console.log('[Worker] User code executed successfully');
    return { success: true };

  } catch (error) {
    console.error('[Worker] Code execution error:', error);
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}

// Extract and execute JavaScript from HTML
async function executeJavaScriptInHTML(): Promise<{ success: boolean; error?: string }> {
  try {
    console.log('[Worker] Executing JavaScript in HTML');

    // Find all script tags
    const scripts = document.querySelectorAll('script');

    for (const script of scripts) {
      const jsCode = script.textContent || script.innerText;
      if (jsCode && jsCode.trim()) {
        console.log('[Worker] Executing script:', jsCode.substring(0, 100) + '...');

        const result = await executeUserCode(jsCode);
        if (!result.success) {
          return result; // Stop on first error
        }
      }
    }

    console.log('[Worker] All scripts executed successfully');
    return { success: true };

  } catch (error) {
    console.error('[Worker] Script execution error:', error);
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}

// Handle render request
async function handleRender(message: RenderMessage): Promise<RenderResult> {
  try {
    console.log(`[Worker] Handling render request for block ${message.blockId}`);

    // Initialize DOM with HTML and state
    const domReady = initializeDOM(message.htmlContent!, message.state || {});
    if (!domReady) {
      return { success: false, error: 'Failed to initialize DOM' };
    }

    console.log(`[Worker] DOM initialized, document exists:`, !!document);
    console.log(`[Worker] Document has documentElement:`, !!document?.documentElement);

    // Execute JavaScript in the HTML
    const executionResult = await executeJavaScriptInHTML();
    if (!executionResult.success) {
      return { success: false, error: executionResult.error };
    }

    // Return the rendered HTML
    let renderedHtml = '';
    
    if (document && document.documentElement) {
      renderedHtml = document.documentElement.outerHTML;
      console.log(`[Worker] Extracted HTML length:`, renderedHtml.length);
      console.log(`[Worker] HTML preview:`, renderedHtml.substring(0, 200) + '...');
    } else {
      console.error(`[Worker] No document or documentElement available`);
      return { success: false, error: 'No document available for HTML extraction' };
    }

    if (!renderedHtml || renderedHtml.trim() === '') {
      console.error(`[Worker] Rendered HTML is empty`);
      return { success: false, error: 'Rendered HTML is empty' };
    }

    console.log(`[Worker] Successfully rendered HTML for block ${message.blockId}`);

    return {
      success: true,
      html: renderedHtml,
      state: workerState
    };

  } catch (error) {
    console.error('[Worker] Render error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}

// Handle interaction request
async function handleInteract(message: RenderMessage): Promise<RenderResult> {
  try {
    console.log(`[Worker] Handling interaction: ${message.interaction?.type}`);

    // Initialize DOM with current HTML and state
    const domReady = initializeDOM(message.htmlContent!, message.state || {});
    if (!domReady) {
      return { success: false, error: 'Failed to initialize DOM' };
    }

    // Execute the interaction
    const interaction = message.interaction!;
    let interactionCode = '';

    // Convert interaction to JavaScript code
    switch (interaction.type) {
      case 'save_data':
        interactionCode = `
          if (window.SymposiumAPI) {
            await window.SymposiumAPI.saveData('${interaction.params.key}', ${JSON.stringify(interaction.params.value)});
          }
        `;
        break;

      case 'load_data':
        interactionCode = `
          if (window.SymposiumAPI) {
            const value = await window.SymposiumAPI.loadData('${interaction.params.key}');
            // Value is available in workerState
          }
        `;
        break;

      case 'execute_code':
        interactionCode = interaction.params.code || '';
        break;

      default:
        // Assume it's custom JavaScript code
        interactionCode = interaction.type;
    }

    // Execute the interaction code
    const executionResult = await executeUserCode(interactionCode);
    if (!executionResult.success) {
      return { success: false, error: executionResult.error };
    }

    // Return updated HTML and state
    const updatedHtml = document.documentElement.outerHTML;

    return {
      success: true,
      html: updatedHtml,
      state: workerState
    };

  } catch (error) {
    console.error('[Worker] Interaction error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}

// Handle ping/health check
function handlePing(): RenderResult {
  return {
    success: true,
    html: '<div>Worker is healthy</div>'
  };
}

// Main message handler
self.onmessage = async (event: MessageEvent) => {
  const message: RenderMessage = event.data;

  console.log(`[Worker] Received message: ${message.type}`);

  let result: RenderResult;

  try {
    switch (message.type) {
      case 'render':
        result = await handleRender(message);
        break;

      case 'interact':
        result = await handleInteract(message);
        break;

      case 'ping':
        result = handlePing();
        break;

      default:
        result = { success: false, error: `Unknown message type: ${message.type}` };
    }
  } catch (error) {
    console.error('[Worker] Unexpected error:', error);
    result = {
      success: false,
      error: error instanceof Error ? error.message : String(error)
    };
  }

  // Send result back to main thread
  self.postMessage(result);
};

// Signal that worker is ready
console.log('[Worker] Stateless render worker initialized');
self.postMessage({ success: true, type: 'ready' });
