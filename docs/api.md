# Symposium Demo API Reference

Complete API documentation for the Symposium Demo platform.

## Base URL
```
http://localhost:8000/api
```

## Authentication
Currently uses demo authentication with `userId` parameter. In production, implement proper JWT or session-based authentication.

## Response Format
All API responses follow this format:
```json
{
  "success": boolean,
  "data": object | array | null,
  "error": string | null,
  "message": string | null
}
```

## Content Blocks API

### List Content Blocks
Get all content blocks for a user.

**Endpoint:** `GET /api/content-blocks`

**Query Parameters:**
- `userId` (string, optional): User identifier (default: "demo-user")

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "workspace_id": 1,
      "name": "My Calculator",
      "html_content": "<div>...</div>",
      "markdown_notes": "# Calculator",
      "user_id": "demo-user",
      "created_at": "2025-01-01T00:00:00.000Z",
      "updated_at": "2025-01-01T00:00:00.000Z",
      "workspace_name": "Default Workspace"
    }
  ],
  "count": 1
}
```

### Create Content Block
Create a new content block.

**Endpoint:** `POST /api/content-blocks`

**Request Body:**
```json
{
  "workspaceId": 1,
  "name": "My Content Block",
  "htmlContent": "<div>Hello World!</div>",
  "markdownNotes": "# My Notes",
  "userId": "demo-user"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "message": "Content block created successfully"
  }
}
```

### Get Content Block
Get a specific content block by ID.

**Endpoint:** `GET /api/content-blocks/{id}`

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "workspace_id": 1,
    "name": "My Content Block",
    "html_content": "<div>Hello World!</div>",
    "markdown_notes": "# My Notes",
    "user_id": "demo-user",
    "created_at": "2025-01-01T00:00:00.000Z",
    "updated_at": "2025-01-01T00:00:00.000Z",
    "workspace_name": "Default Workspace",
    "latestVersion": {
      "id": 1,
      "content_block_id": 1,
      "version_number": 1,
      "html_content": "<div>Hello World!</div>",
      "markdown_notes": "# My Notes",
      "created_at": "2025-01-01T00:00:00.000Z"
    }
  }
}
```

### Update Content Block
Update an existing content block.

**Endpoint:** `PUT /api/content-blocks/{id}`

**Request Body:**
```json
{
  "name": "Updated Name",
  "htmlContent": "<div>Updated Content</div>",
  "markdownNotes": "# Updated Notes"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Content block updated successfully"
}
```

### Delete Content Block
Delete a content block.

**Endpoint:** `DELETE /api/content-blocks/{id}`

**Response:**
```json
{
  "success": true,
  "message": "Content block deleted successfully"
}
```

## Runtime Data API

### Save Runtime Data
Save key-value data for a content block.

**Endpoint:** `POST /api/content-blocks/{id}/data`

**Request Body:**
```json
{
  "key": "userPreferences",
  "value": {
    "theme": "dark",
    "language": "en",
    "notifications": true
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "Runtime data saved successfully"
}
```

### Get Runtime Data
Get all runtime data for a content block.

**Endpoint:** `GET /api/content-blocks/{id}/data`

**Response:**
```json
{
  "success": true,
  "data": {
    "userPreferences": {
      "theme": "dark",
      "language": "en",
      "notifications": true
    },
    "lastPosition": {
      "x": 100,
      "y": 200
    }
  },
  "count": 2
}
```

## Workspace API

### List Workspaces
Get all workspaces for a user.

**Endpoint:** `GET /api/workspaces`

**Query Parameters:**
- `userId` (string, optional): User identifier

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Default Workspace",
      "description": "Default workspace for content blocks",
      "user_id": "demo-user",
      "created_at": "2025-01-01T00:00:00.000Z",
      "updated_at": "2025-01-01T00:00:00.000Z"
    }
  ],
  "count": 1
}
```

### Create Workspace
Create a new workspace.

**Endpoint:** `POST /api/workspaces`

**Request Body:**
```json
{
  "name": "My Workspace",
  "description": "Workspace for my projects",
  "userId": "demo-user"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 2,
    "message": "Workspace created successfully"
  }
}
```

### Get Workspace
Get a specific workspace by ID.

**Endpoint:** `GET /api/workspaces/{id}`

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Default Workspace",
    "description": "Default workspace for content blocks",
    "user_id": "demo-user",
    "created_at": "2025-01-01T00:00:00.000Z",
    "updated_at": "2025-01-01T00:00:00.000Z"
  }
}
```

## Isolate API

### List Isolates
Get all active isolates with statistics.

**Endpoint:** `GET /api/isolates`

**Response:**
```json
{
  "success": true,
  "data": {
    "isolates": [
      {
        "id": "isolate_1_1234567890",
        "contentBlockId": 1,
        "createdAt": "2025-01-01T00:00:00.000Z",
        "lastActivity": "2025-01-01T00:00:00.000Z",
        "status": "active"
      }
    ],
    "stats": {
      "total": 1,
      "active": 1,
      "inactive": 0,
      "error": 0
    }
  }
}
```

### Create Isolate
Create a new isolate for a content block.

**Endpoint:** `POST /api/isolates`

**Request Body:**
```json
{
  "contentBlockId": 1,
  "htmlContent": "<div>Content Block</div>"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "isolateId": "isolate_1_1234567890",
    "contentBlockId": 1,
    "status": "active"
  }
}
```

### Get Isolate
Get information about a specific isolate.

**Endpoint:** `GET /api/isolates/{id}`

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "isolate_1_1234567890",
    "contentBlockId": 1,
    "createdAt": "2025-01-01T00:00:00.000Z",
    "lastActivity": "2025-01-01T00:00:00.000Z",
    "status": "active"
  }
}
```

### Destroy Isolate
Destroy an isolate.

**Endpoint:** `DELETE /api/isolates/{id}`

**Response:**
```json
{
  "success": true,
  "message": "Isolate destroyed successfully"
}
```

### Execute Code in Isolate
Execute code within an isolate environment.

**Endpoint:** `POST /api/isolates/{id}/execute`

**Request Body:**
```json
{
  "code": "console.log('Hello from isolate!'); return { success: true };",
  "context": {
    "userId": "demo-user",
    "permissions": ["read", "write"]
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "success": true,
    "result": { "success": true },
    "executionTime": 5
  }
}
```

### Isolate Health Check
Check the health of a specific isolate.

**Endpoint:** `GET /api/isolates/{id}/health`

**Response:**
```json
{
  "success": true,
  "data": {
    "isolateId": "isolate_1_1234567890",
    "healthy": true,
    "timestamp": "2025-01-01T00:00:00.000Z"
  }
}
```

## Proxy API

### Process Request
Process a request through the main thread proxy.

**Endpoint:** `POST /api/proxy`

**Request Body:**
```json
{
  "isolateId": "isolate_1_1234567890",
  "contentBlockId": 1,
  "message": {
    "type": "db_query",
    "payload": {
      "query": "SELECT * FROM content_blocks WHERE id = ?",
      "params": [1]
    },
    "requestId": "req_1234567890",
    "timestamp": 1640995200000
  },
  "userId": "demo-user",
  "permissions": ["database", "network"]
}
```

**Response:**
```json
{
  "success": true,
  "result": {
    "rows": [
      [1, 1, "My Block", "<div>Content</div>", "# Notes", "demo-user", "2025-01-01T00:00:00.000Z", "2025-01-01T00:00:00.000Z"]
    ],
    "affectedRows": 1
  },
  "requestId": "req_1234567890",
  "processingTime": 15
}
```

## System API

### System Statistics
Get comprehensive system statistics.

**Endpoint:** `GET /api/system/stats`

**Response:**
```json
{
  "success": true,
  "data": {
    "isolates": {
      "total": 2,
      "active": 2,
      "inactive": 0,
      "error": 0
    },
    "database": {
      "healthy": true,
      "status": "connected"
    },
    "system": {
      "timestamp": "2025-01-01T00:00:00.000Z",
      "uptime": 0,
      "memory": {
        "rss": 52428800,
        "heapTotal": 20971520,
        "heapUsed": 10485760,
        "external": 1024000
      }
    }
  }
}
```

### Health Check
Get overall system health status.

**Endpoint:** `GET /api/health`

**Response:**
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "timestamp": "2025-01-01T00:00:00.000Z",
    "database": true,
    "version": "1.0.0"
  }
}
```

## Error Responses

### 400 Bad Request
```json
{
  "success": false,
  "error": "Validation failed",
  "details": [
    "Name is required and must be a non-empty string",
    "HTML content is required and must be a string"
  ]
}
```

### 401 Unauthorized
```json
{
  "success": false,
  "error": "Authentication required"
}
```

### 403 Forbidden
```json
{
  "success": false,
  "error": "Permission denied: database"
}
```

### 404 Not Found
```json
{
  "success": false,
  "error": "Content block not found"
}
```

### 429 Too Many Requests
```json
{
  "success": false,
  "error": "Rate limit exceeded: Too many requests per minute"
}
```

### 500 Internal Server Error
```json
{
  "success": false,
  "error": "Internal server error",
  "details": "Database connection failed"
}
```

## Rate Limiting

The API implements rate limiting to prevent abuse:

- **Per Minute**: 100 requests per isolate
- **Per Hour**: 1000 requests per isolate
- **Concurrent**: 10 concurrent requests

Rate limit headers are included in responses:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1640995260
```

## WebSocket Support (Future)

The platform is designed to support WebSocket connections for real-time updates:

```javascript
// Future WebSocket endpoint
const ws = new WebSocket('ws://localhost:8000/api/ws');

// Listen for isolate updates
ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  if (data.type === 'isolate_update') {
    console.log('Isolate updated:', data.payload);
  }
};
```

## SDK (Future)

A JavaScript SDK is planned for easier integration:

```javascript
import { SymposiumClient } from '@symposium/sdk';

const client = new SymposiumClient({
  baseURL: 'http://localhost:8000/api',
  userId: 'demo-user'
});

// Create content block
const block = await client.contentBlocks.create({
  name: 'My Block',
  htmlContent: '<div>Hello!</div>'
});

// Execute in isolate
const result = await client.isolates.execute(block.id, {
  code: 'return { message: "Hello from isolate!" };'
});
```

## Versioning

The API uses semantic versioning:
- **v1.0.0**: Initial release with core functionality
- **v1.1.0**: Enhanced isolate management
- **v1.2.0**: WebSocket support
- **v2.0.0**: Multi-tenant architecture

## Changelog

### v1.0.0 (Current)
- ✅ Complete CRUD operations for content blocks
- ✅ Isolate management and execution
- ✅ Runtime data persistence
- ✅ Security and rate limiting
- ✅ Health monitoring and statistics
- ✅ Comprehensive API documentation

---

For more information, see the [main README](../README.md) or visit the [GitHub repository](https://github.com/your-repo).
