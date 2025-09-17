import { DB } from "https://deno.land/x/sqlite/mod.ts";

// Database connection class
export class SymposiumDatabase {
  private db: DB;

  constructor(dbPath: string = "./symposium.db") {
    this.db = new DB(dbPath);
    this.initializeDatabase();
  }

  private initializeDatabase(): void {
    try {
      // Read and execute schema
      const schema = Deno.readTextFileSync("./backend/database/schema.sql");
      this.db.execute(schema);
      console.log("Database initialized successfully");
    } catch (error) {
      console.error("Failed to initialize database:", error);
      throw error;
    }
  }

  // Workspace operations
  async createWorkspace(name: string, description: string, userId: string): Promise<number> {
    const result = this.db.query(`
      INSERT INTO workspaces (name, description, user_id)
      VALUES (?, ?, ?)
    `, [name, description, userId]);

    return this.db.lastInsertRowId;
  }

  async getWorkspace(workspaceId: number): Promise<any> {
    const workspaces = this.db.query(`
      SELECT * FROM workspaces WHERE id = ?
    `, [workspaceId]);

    return workspaces.length > 0 ? workspaces[0] : null;
  }

  async listWorkspaces(userId: string): Promise<any[]> {
    const workspaces = this.db.query(`
      SELECT * FROM workspaces WHERE user_id = ? ORDER BY updated_at DESC
    `, [userId]);

    return workspaces;
  }

  async updateWorkspace(workspaceId: number, name: string, description: string): Promise<void> {
    this.db.query(`
      UPDATE workspaces
      SET name = ?, description = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [name, description, workspaceId]);
  }

  async deleteWorkspace(workspaceId: number): Promise<void> {
    this.db.query("DELETE FROM workspaces WHERE id = ?", [workspaceId]);
  }

  // Content block operations
  async createContentBlock(
    workspaceId: number,
    name: string,
    htmlContent: string,
    markdownNotes: string,
    userId: string
  ): Promise<number> {
    this.db.query(`
      INSERT INTO content_blocks (workspace_id, name, html_content, markdown_notes, user_id)
      VALUES (?, ?, ?, ?, ?)
    `, [workspaceId, name, htmlContent, markdownNotes, userId]);

    const blockId = this.db.lastInsertRowId;

    // Create initial version
    this.createContentBlockVersion(blockId, htmlContent, markdownNotes);

    return blockId;
  }

  async getContentBlock(blockId: number): Promise<any> {
    const blocks = this.db.query(`
      SELECT cb.*, w.name as workspace_name
      FROM content_blocks cb
      LEFT JOIN workspaces w ON cb.workspace_id = w.id
      WHERE cb.id = ?
    `, [blockId]);

    if (blocks.length > 0) {
      const blockArray = blocks[0];
      const block = {
        id: blockArray[0],
        workspace_id: blockArray[1],
        name: blockArray[2],
        html_content: blockArray[3],
        markdown_notes: blockArray[4],
        user_id: blockArray[5],
        created_at: blockArray[6],
        updated_at: blockArray[7],
        workspace_name: blockArray[8]
      };

      // Get latest version
      const versions = this.db.query(`
        SELECT * FROM content_block_versions
        WHERE content_block_id = ?
        ORDER BY version_number DESC
        LIMIT 1
      `, [blockId]);

      const latestVersion = versions.length > 0 ? {
        id: versions[0][0],
        content_block_id: versions[0][1],
        version_number: versions[0][2],
        html_content: versions[0][3],
        markdown_notes: versions[0][4],
        created_at: versions[0][5]
      } : null;

      return { ...block, latestVersion };
    }

    return null;
  }

  async listContentBlocks(userId: string): Promise<any[]> {
    const blocks = this.db.query(`
      SELECT cb.*, w.name as workspace_name
      FROM content_blocks cb
      LEFT JOIN workspaces w ON cb.workspace_id = w.id
      WHERE cb.user_id = ?
      ORDER BY cb.updated_at DESC
    `, [userId]);

    // Convert array results to objects with named properties
    return blocks.map(block => ({
      id: block[0],
      workspace_id: block[1],
      name: block[2],
      html_content: block[3],
      markdown_notes: block[4],
      user_id: block[5],
      created_at: block[6],
      updated_at: block[7],
      workspace_name: block[8]
    }));
  }

  async updateContentBlock(
    blockId: number,
    name: string,
    htmlContent: string,
    markdownNotes: string
  ): Promise<void> {
    // Update the block
    this.db.query(`
      UPDATE content_blocks
      SET name = ?, html_content = ?, markdown_notes = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [name, htmlContent, markdownNotes, blockId]);

    // Create new version
    this.createContentBlockVersion(blockId, htmlContent, markdownNotes);
  }

  async deleteContentBlock(blockId: number): Promise<void> {
    this.db.query("DELETE FROM content_blocks WHERE id = ?", [blockId]);
  }

  // Version management
  private createContentBlockVersion(
    blockId: number,
    htmlContent: string,
    markdownNotes: string
  ): void {
    // Get next version number
    const versionResults = this.db.query(`
      SELECT COALESCE(MAX(version_number), 0) + 1 as next_version
      FROM content_block_versions
      WHERE content_block_id = ?
    `, [blockId]);

    const nextVersion = versionResults.length > 0 ? versionResults[0][0] as number : 1;

    this.db.query(`
      INSERT INTO content_block_versions (content_block_id, version_number, html_content, markdown_notes)
      VALUES (?, ?, ?, ?)
    `, [blockId, nextVersion, htmlContent, markdownNotes]);
  }

  async getContentBlockVersions(blockId: number): Promise<any[]> {
    const versions = this.db.query(`
      SELECT * FROM content_block_versions
      WHERE content_block_id = ?
      ORDER BY version_number DESC
    `, [blockId]);

    return versions;
  }

  // Runtime data operations
  async saveContentBlockData(blockId: number, key: string, value: string): Promise<void> {
    this.db.query(`
      INSERT OR REPLACE INTO content_block_data (content_block_id, key, value, updated_at)
      VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    `, [blockId, key, value]);
  }

  async getContentBlockData(blockId: number): Promise<any[]> {
    const data = this.db.query(`
      SELECT key, value FROM content_block_data
      WHERE content_block_id = ?
    `, [blockId]);

    // Convert array results to objects with named properties
    return data.map(item => ({
      key: item[0],
      value: item[1]
    }));
  }

  async getContentBlockDataValue(blockId: number, key: string): Promise<string | null> {
    const results = this.db.query(`
      SELECT value FROM content_block_data
      WHERE content_block_id = ? AND key = ?
    `, [blockId, key]);

    return results.length > 0 ? results[0][0] as string : null;
  }

  // Enhanced state storage for stateless architecture
  async saveContentBlockState(blockId: number, state: Record<string, any>): Promise<void> {
    // Clear existing state
    this.db.query("DELETE FROM content_block_state WHERE content_block_id = ?", [blockId]);

    // Insert new state
    for (const [key, value] of Object.entries(state)) {
      const jsonValue = JSON.stringify(value);
      this.db.query(`
        INSERT INTO content_block_state (content_block_id, state_key, state_value)
        VALUES (?, ?, ?)
      `, [blockId, key, jsonValue]);
    }
  }

  async getContentBlockState(blockId: number): Promise<Record<string, any>> {
    const stateData = this.db.query(`
      SELECT state_key, state_value FROM content_block_state
      WHERE content_block_id = ?
    `, [blockId]);

    const state: Record<string, any> = {};
    for (const item of stateData) {
      const key = item[0] as string;
      const value = item[1] as string;
      try {
        state[key] = JSON.parse(value);
      } catch {
        state[key] = value;
      }
    }

    return state;
  }

  async updateContentBlockStateValue(blockId: number, key: string, value: any): Promise<void> {
    const jsonValue = JSON.stringify(value);
    this.db.query(`
      INSERT OR REPLACE INTO content_block_state (content_block_id, state_key, state_value)
      VALUES (?, ?, ?)
    `, [blockId, key, jsonValue]);
  }

  async getContentBlockStateValue(blockId: number, key: string): Promise<any> {
    const results = this.db.query(`
      SELECT state_value FROM content_block_state
      WHERE content_block_id = ? AND state_key = ?
    `, [blockId, key]);

    if (results.length > 0) {
      const value = results[0][0] as string;
      try {
        return JSON.parse(value);
      } catch {
        return value;
      }
    }

    return null;
  }

  // Render cache operations for performance
  async cacheRenderedHTML(blockId: number, html: string, state: Record<string, any>): Promise<void> {
    // Validate inputs
    if (!html || typeof html !== 'string' || html.trim() === '') {
      console.warn(`Cannot cache empty HTML for block ${blockId}`);
      return;
    }

    try {
      // Create hash of state for cache invalidation
      const stateString = JSON.stringify(state);
      const stateHash = await this.hashString(stateString);

      this.db.query(`
        INSERT OR REPLACE INTO content_block_renders (content_block_id, rendered_html, state_hash)
        VALUES (?, ?, ?)
      `, [blockId, html, stateHash]);

      console.log(`✅ Cached rendered HTML for block ${blockId} (${html.length} chars)`);
    } catch (error) {
      console.error(`Failed to cache rendered HTML for block ${blockId}:`, error);
      // Don't throw - caching failure shouldn't break rendering
    }
  }

  async getCachedRender(blockId: number): Promise<{ html: string; stateHash: string; renderedAt: string } | null> {
    const results = this.db.query(`
      SELECT rendered_html, state_hash, rendered_at FROM content_block_renders
      WHERE content_block_id = ?
    `, [blockId]);

    if (results.length > 0) {
      return {
        html: results[0][0] as string,
        stateHash: results[0][1] as string,
        renderedAt: results[0][2] as string
      };
    }

    return null;
  }

  async invalidateRenderCache(blockId: number): Promise<void> {
    this.db.query("DELETE FROM content_block_renders WHERE content_block_id = ?", [blockId]);
  }

  async isRenderCacheValid(blockId: number, currentState: Record<string, any>): Promise<boolean> {
    const cached = await this.getCachedRender(blockId);
    if (!cached) return false;

    const currentStateString = JSON.stringify(currentState);
    const currentHash = await this.hashString(currentStateString);

    return cached.stateHash === currentHash;
  }

  // Utility method for hashing strings
  private async hashString(str: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(str);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  // Utility methods
  close(): void {
    this.db.close();
  }

  // Health check
  async healthCheck(): Promise<boolean> {
    try {
      const result = this.db.query("SELECT 1");
      return result.length > 0;
    } catch {
      return false;
    }
  }
}

// Export singleton instance
export const db = new SymposiumDatabase();
