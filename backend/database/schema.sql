-- Symposium Demo Database Schema
-- SQLite database for content blocks, workspaces, and runtime data

-- Workspaces table
CREATE TABLE IF NOT EXISTS workspaces (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    user_id TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Content blocks table
CREATE TABLE IF NOT EXISTS content_blocks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    workspace_id INTEGER,
    name TEXT NOT NULL,
    html_content TEXT NOT NULL,
    markdown_notes TEXT,
    user_id TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
);

-- Content block versions table for tracking changes
CREATE TABLE IF NOT EXISTS content_block_versions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    content_block_id INTEGER NOT NULL,
    version_number INTEGER NOT NULL,
    html_content TEXT NOT NULL,
    markdown_notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (content_block_id) REFERENCES content_blocks(id) ON DELETE CASCADE,
    UNIQUE(content_block_id, version_number)
);

-- Runtime data storage for content blocks (legacy - keeping for compatibility)
CREATE TABLE IF NOT EXISTS content_block_data (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    content_block_id INTEGER NOT NULL,
    key TEXT NOT NULL,
    value TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (content_block_id) REFERENCES content_blocks(id) ON DELETE CASCADE,
    UNIQUE(content_block_id, key)
);

-- Enhanced state storage for stateless architecture
CREATE TABLE IF NOT EXISTS content_block_state (
    content_block_id INTEGER NOT NULL,
    state_key TEXT NOT NULL,
    state_value TEXT NOT NULL, -- JSON serialized
    last_updated DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (content_block_id, state_key),
    FOREIGN KEY (content_block_id) REFERENCES content_blocks(id) ON DELETE CASCADE
);

-- Render cache for performance optimization
CREATE TABLE IF NOT EXISTS content_block_renders (
    content_block_id INTEGER PRIMARY KEY,
    rendered_html TEXT NOT NULL,
    state_hash TEXT NOT NULL, -- Hash of state for cache invalidation
    rendered_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (content_block_id) REFERENCES content_blocks(id) ON DELETE CASCADE
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_content_blocks_user_id ON content_blocks(user_id);
CREATE INDEX IF NOT EXISTS idx_content_blocks_workspace_id ON content_blocks(workspace_id);
CREATE INDEX IF NOT EXISTS idx_content_block_versions_block_id ON content_block_versions(content_block_id);
CREATE INDEX IF NOT EXISTS idx_content_block_data_block_id ON content_block_data(content_block_id);
CREATE INDEX IF NOT EXISTS idx_workspaces_user_id ON workspaces(user_id);

-- Insert default workspace for demo purposes
INSERT OR IGNORE INTO workspaces (id, name, description, user_id) VALUES (1, 'Default Workspace', 'Default workspace for Symposium demo', 'demo-user');
