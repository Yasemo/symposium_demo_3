// Stateless Content Renderer for Symposium Demo
// Ephemeral workers that render content blocks and persist state to database

import { db } from "../database/database.ts";

export interface RenderResult {
  success: boolean;
  html?: string;
  error?: string;
  state?: Record<string, any>;
}

export interface InteractionRequest {
  type: string;
  params?: any;
  blockId: number;
}

export class StatelessContentRenderer {

  /**
   * Render a content block with its current state
   * Creates ephemeral worker, renders, and destroys it
   */
  static async renderContentBlock(blockId: number): Promise<string> {
    console.log(`🔄 Rendering content block ${blockId} (stateless)`);

    try {
      // 1. Load content and state from database
      const [contentBlock, savedState] = await Promise.all([
        db.getContentBlock(blockId),
        db.getContentBlockState(blockId)
      ]);

      if (!contentBlock) {
        throw new Error(`Content block ${blockId} not found`);
      }

      // 2. Check render cache first
      const cacheValid = await db.isRenderCacheValid(blockId, savedState);
      if (cacheValid) {
        console.log(`✅ Using cached render for block ${blockId}`);
        const cached = await db.getCachedRender(blockId);
        return cached!.html;
      }

      // 3. Create ephemeral worker for rendering
      const worker = new Worker(
        new URL("./stateless-render-worker.ts", import.meta.url),
        { type: "module" }
      );

      try {
        // 4. Render with timeout
        console.log(`📤 Sending render message to worker for block ${blockId}`);
        const result = await this.executeInWorker(worker, {
          type: 'render',
          htmlContent: contentBlock.html_content,
          state: savedState,
          blockId
        });

        console.log(`📥 Received result from worker:`, {
          success: result.success,
          hasHtml: !!result.html,
          htmlLength: result.html?.length || 0,
          error: result.error
        });

        if (!result.success) {
          throw new Error(result.error || 'Render failed');
        }

        // 5. Cache the result (only if we have valid HTML)
        if (result.html && result.html.trim()) {
          await db.cacheRenderedHTML(blockId, result.html, savedState);
          console.log(`💾 Cached rendered HTML for block ${blockId} (${result.html.length} chars)`);
        } else {
          console.warn(`⚠️ No HTML to cache for block ${blockId} - result.html:`, result.html);
          console.warn(`⚠️ Worker returned empty HTML - this will cause iframe display issues`);
        }

        const finalHtml = result.html || '';
        console.log(`✅ Successfully rendered block ${blockId}, returning ${finalHtml.length} chars`);
        return finalHtml;

      } finally {
        // 6. Always destroy worker (ephemeral)
        worker.terminate();
      }

    } catch (error) {
      console.error(`❌ Failed to render content block ${blockId}:`, error);
      throw error;
    }
  }

  /**
   * Execute an interaction on a content block
   * Creates ephemeral worker, executes interaction, persists new state, destroys worker
   */
  static async executeInteraction(blockId: number, interaction: InteractionRequest): Promise<string> {
    console.log(`🔄 Executing interaction on block ${blockId}:`, interaction.type);

    try {
      // 1. Load current state
      const [contentBlock, currentState] = await Promise.all([
        db.getContentBlock(blockId),
        db.getContentBlockState(blockId)
      ]);

      if (!contentBlock) {
        throw new Error(`Content block ${blockId} not found`);
      }

      // 2. Handle load_data specially - return data directly from database
      if (interaction.type === 'load_data' && interaction.params?.key) {
        console.log(`📥 Loading data for key: ${interaction.params.key}`);
        const value = await db.getContentBlockStateValue(blockId, interaction.params.key);
        console.log(`📥 Loaded value:`, value);
        
        // For load_data, we need to re-render with the loaded data available
        // Create ephemeral worker to re-render with the data
        const worker = new Worker(
          new URL("./stateless-render-worker.ts", import.meta.url),
          { type: "module" }
        );

        try {
          // Set the loaded data in the state before rendering
          const stateWithLoadedData = { ...currentState };
          if (value !== null) {
            stateWithLoadedData[interaction.params.key] = value;
          }

          const result = await this.executeInWorker(worker, {
            type: 'render',
            htmlContent: contentBlock.html_content,
            state: stateWithLoadedData,
            blockId
          });

          if (!result.success) {
            throw new Error(result.error || 'Re-render after load failed');
          }

          console.log(`✅ Successfully loaded data and re-rendered block ${blockId}`);
          return result.html!;

        } finally {
          worker.terminate();
        }
      }

      // 3. Handle save_data - persist to database then re-render
      if (interaction.type === 'save_data' && interaction.params?.key && interaction.params?.value !== undefined) {
        console.log(`💾 Saving data for key: ${interaction.params.key}`, interaction.params.value);
        
        // Save to database
        await db.updateContentBlockStateValue(blockId, interaction.params.key, interaction.params.value);
        
        // Invalidate render cache
        await db.invalidateRenderCache(blockId);
        
        // Re-render with updated state
        const updatedState = await db.getContentBlockState(blockId);
        
        const worker = new Worker(
          new URL("./stateless-render-worker.ts", import.meta.url),
          { type: "module" }
        );

        try {
          const result = await this.executeInWorker(worker, {
            type: 'render',
            htmlContent: contentBlock.html_content,
            state: updatedState,
            blockId
          });

          if (!result.success) {
            throw new Error(result.error || 'Re-render after save failed');
          }

          console.log(`✅ Successfully saved data and re-rendered block ${blockId}`);
          return result.html!;

        } finally {
          worker.terminate();
        }
      }

      // 4. Handle other interactions with ephemeral worker
      const worker = new Worker(
        new URL("./stateless-render-worker.ts", import.meta.url),
        { type: "module" }
      );

      try {
        // Execute interaction with timeout
        const result = await this.executeInWorker(worker, {
          type: 'interact',
          htmlContent: contentBlock.html_content,
          state: currentState,
          interaction,
          blockId
        });

        if (!result.success) {
          throw new Error(result.error || 'Interaction failed');
        }

        // Persist new state to database
        if (result.state) {
          await db.saveContentBlockState(blockId, result.state);
          console.log(`💾 Persisted new state for block ${blockId}`);
        }

        // Invalidate render cache
        await db.invalidateRenderCache(blockId);

        console.log(`✅ Successfully executed interaction on block ${blockId}`);
        return result.html!;

      } finally {
        // Always destroy worker (ephemeral)
        worker.terminate();
      }

    } catch (error) {
      console.error(`❌ Failed to execute interaction on block ${blockId}:`, error);
      throw error;
    }
  }

  /**
   * Execute code in a worker with timeout and error handling
   */
  private static async executeInWorker(
    worker: Worker,
    message: any,
    timeoutMs: number = 30000
  ): Promise<RenderResult> {
    return new Promise((resolve, reject) => {
      // Set up timeout
      const timeout = setTimeout(() => {
        worker.terminate();
        reject(new Error(`Worker execution timeout after ${timeoutMs}ms`));
      }, timeoutMs);

      // Set up message handler
      const messageHandler = (event: MessageEvent) => {
        const data = event.data;
        
        console.log(`🔍 [MAIN] Received message from worker:`, {
          type: data.type,
          success: data.success,
          hasHtml: !!data.html,
          htmlLength: data.html?.length || 0
        });

        // Skip the "ready" message - we only want the actual result
        if (data.type === 'ready') {
          console.log(`⏭️ [MAIN] Skipping ready message, waiting for actual result`);
          return;
        }

        // This should be our actual result
        const result: RenderResult = data;

        // Clean up
        worker.removeEventListener('message', messageHandler);
        clearTimeout(timeout);

        console.log(`✅ [MAIN] Processing worker result:`, {
          success: result.success,
          hasHtml: !!result.html,
          htmlLength: result.html?.length || 0,
          error: result.error
        });

        if (result.success) {
          resolve(result);
        } else {
          reject(new Error(result.error || 'Worker execution failed'));
        }
      };

      worker.addEventListener('message', messageHandler);

      // Send message to worker
      console.log(`📤 [MAIN] Sending message to worker:`, message.type);
      worker.postMessage(message);
    });
  }

  /**
   * Health check for the renderer system
   */
  static async healthCheck(): Promise<boolean> {
    try {
      // Test database connectivity
      const dbHealthy = await db.healthCheck();
      if (!dbHealthy) return false;

      // Test worker creation (quick smoke test)
      const worker = new Worker(
        new URL("./stateless-render-worker.ts", import.meta.url),
        { type: "module" }
      );

      const result = await this.executeInWorker(worker, { type: 'ping' }, 5000);
      worker.terminate();

      return result.success === true;
    } catch (error) {
      console.error('StatelessContentRenderer health check failed:', error);
      return false;
    }
  }
}
