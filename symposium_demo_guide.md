# Symposium Demo Build Guide - Part 1: Project Setup and Core Architecture

## Overview
This guide will help you build a demo of Symposium, a platform for creating and managing interactive content blocks. The demo will include a stateless Deno backend, a frontend with content block management, and a complete communication flow between iframes, main page, backend isolates, and database operations.

## Technology Stack
- **Backend**: Deno with TypeScript
- **Database**: SQLite (for demo purposes, easily replaceable with Google Cloud SQL)
- **Frontend**: HTML, CSS, Vanilla JavaScript
- **Architecture**: iframe-based content blocks with V8 isolates

## Project Structure
Create the following directory structure:
```
symposium-demo/
├── backend/
│   ├── main.ts
│   ├── database/
│   │   ├── schema.sql
│   │   └── database.ts
│   ├── isolates/
│   │   ├── isolate-manager.ts
│   │   └── content-block-isolate.ts
│   ├── api/
│   │   ├── routes.ts
│   │   └── handlers.ts
│   └── proxy/
│       └── main-thread-proxy.ts
├── frontend/
│   ├── index.html
│   ├── styles/
│   │   ├── main.css
│   │   └── modal.css
│   ├── scripts/
│   │   ├── app.js
│   │   ├── content-block-manager.js
│   │   └── iframe-communication.js
│   └── content-blocks/
│       └── templates/
├── static/
│   └── (static assets)
└── deno.json
```

## Part 1 Tasks

### 1. Initialize Deno Project
Create `deno.json` in the root directory:
```json
{
  "tasks": {
    "dev": "deno run --allow-net --allow-read --allow-write --watch backend/main.ts",
    "start": "deno run --allow-net --allow-read --allow-write backend/main.ts"
  },
  "imports": {
    "sqlite": "https://deno.land/x/sqlite@v3.8.0/mod.ts",
    "oak": "https://deno.land/x/oak@v12.6.1/mod.ts"
  }
}
```

### 2. Database Schema Design
Create `backend/database/schema.sql`:
- Design tables for workspaces, content_blocks, content_block_versions, content_block_data
- Include proper foreign key relationships
- Add indices for performance
- Include created_at, updated_at timestamps
- Design for storing HTML content, markdown notes, and runtime state

### 3. Database Connection Module
Create `backend/database/database.ts`:
- Initialize SQLite connection
- Create functions for workspace operations (create, read, update, delete)
- Create functions for content block CRUD operations
- Create functions for version management
- Create functions for runtime data persistence
- Include proper error handling and connection management

### 4. Basic Backend Server
Create `backend/main.ts`:
- Set up Oak server with CORS enabled
- Create basic health check endpoint
- Set up static file serving for frontend
- Initialize database on startup
- Create workspace restoration logic for stateless operation
- Include graceful shutdown handling

## Success Criteria for Part 1
- Deno server starts successfully
- Database initializes with proper schema
- Frontend files are served correctly
- Basic API endpoints respond
- Project structure is clean and organized

---

# Symposium Demo Build Guide - Part 2: Content Block Management System

## Part 2 Overview
Implement the core content block management system including database operations, basic API endpoints, and the foundation for isolate management.

## Part 2 Tasks

### 1. Content Block Database Operations
Extend `backend/database/database.ts`:
- Implement `createContentBlock(userId, name, htmlContent, markdownNotes)`
- Implement `getContentBlock(blockId)` with version history
- Implement `updateContentBlock(blockId, htmlContent, markdownNotes)` with versioning
- Implement `deleteContentBlock(blockId)` with cascade deletion
- Implement `listContentBlocks(userId)` for workspace view
- Add `saveContentBlockData(blockId, key, value)` for runtime persistence
- Add `getContentBlockData(blockId)` for state restoration

### 2. API Routes and Handlers
Create `backend/api/routes.ts`:
- `GET /api/content-blocks` - List all content blocks for user
- `POST /api/content-blocks` - Create new content block
- `GET /api/content-blocks/:id` - Get specific content block
- `PUT /api/content-blocks/:id` - Update content block
- `DELETE /api/content-blocks/:id` - Delete content block
- `POST /api/content-blocks/:id/data` - Save runtime data
- `GET /api/content-blocks/:id/data` - Get runtime data

Create `backend/api/handlers.ts`:
- Implement each route handler with proper error handling
- Add request validation and sanitization
- Include proper HTTP status codes and response formatting
- Add logging for debugging

### 3. Basic Isolate Manager Structure
Create `backend/isolates/isolate-manager.ts`:
- Design `IsolateManager` class to track active isolates
- Implement `createIsolate(blockId, htmlContent)` method
- Implement `getIsolate(blockId)` with lazy loading
- Implement `destroyIsolate(blockId)` with cleanup
- Add isolate lifecycle management (timeout, health checks)
- Include isolate registry for tracking active instances

Create `backend/isolates/content-block-isolate.ts`:
- Design `ContentBlockIsolate` class structure
- Define message handling interface for proxy communication
- Set up basic execution context preparation
- Include state serialization/deserialization methods

### 4. Main Thread Proxy Foundation
Create `backend/proxy/main-thread-proxy.ts`:
- Design `MainThreadProxy` class for handling isolate requests
- Implement database operation proxying
- Add request validation and security checks
- Include rate limiting and resource management
- Set up message queuing for isolate communication

### 5. Frontend Foundation
Create `frontend/index.html`:
- Basic HTML structure with header, main content area, and modal container
- Include meta tags for responsive design
- Add script and style imports
- Create grid container for content blocks
- Add "Create New Block" button

Create `frontend/styles/main.css`:
- Responsive grid layout for content blocks
- Card-based design for content block preview
- Hover effects and transitions
- Mobile-responsive breakpoints

## Success Criteria for Part 2
- All API endpoints respond correctly
- Database operations work without errors
- Content blocks can be created, retrieved, updated, and deleted
- Basic isolate manager structure is in place
- Frontend displays properly with responsive layout

---

# Symposium Demo Build Guide - Part 3: Frontend Interface and Content Block Grid

## Part 3 Overview
Build the interactive frontend interface with content block grid layout, modal system, and basic content block creation workflow.

## Part 3 Tasks

### 1. Content Block Grid Interface
Create `frontend/scripts/app.js`:
- Implement `loadContentBlocks()` function to fetch from API
- Create `renderContentBlockGrid()` to display blocks in grid layout
- Add `createContentBlockCard(block)` for individual block cards
- Implement grid refresh functionality
- Add loading states and error handling

### 2. Modal System
Create `frontend/styles/modal.css`:
- Full-screen modal overlay styling
- Modal content container with proper positioning
- Close button and modal controls
- Responsive design for different screen sizes
- Smooth open/close animations

Extend `frontend/scripts/app.js`:
- Implement `openModal(content)` function
- Implement `closeModal()` function
- Add modal event handling (close on overlay click, escape key)
- Create modal content templates for different use cases

### 3. Content Block Creation Interface
Create content block creation form:
- Add "Create New Block" button to main interface
- Design form with fields for block name, HTML content, and markdown notes
- Include basic HTML template with proper structure
- Add form validation and submission handling
- Implement creation workflow with API integration

### 4. Content Block Manager
Create `frontend/scripts/content-block-manager.js`:
- Implement `ContentBlockManager` class
- Add methods for CRUD operations with API calls
- Include local state management for content blocks
- Add event handling for user interactions
- Implement error handling and user feedback

### 5. Basic Content Block Templates
Create `frontend/content-blocks/templates/`:
- Create basic HTML template with standard structure
- Include example templates (simple calculator, todo list, note-taking)
- Each template should be a complete HTML document with head and body
- Add standard JavaScript library for communication with parent frame
- Include CSS styling for professional appearance

### 6. Grid Layout Implementation
Enhance the grid system:
- Implement responsive CSS Grid layout
- Add content block preview thumbnails
- Include block metadata display (name, last modified, etc.)
- Add hover effects and visual feedback
- Implement click handling to open blocks in modal

## Success Criteria for Part 3
- Content blocks display in responsive grid layout
- Modal system works smoothly with proper animations
- New content blocks can be created through the interface
- Content block cards show appropriate information
- Interface is responsive and user-friendly

---

# Symposium Demo Build Guide - Part 4: iframe Integration and Communication System

## Part 4 Overview
Implement the iframe rendering system, establish communication between iframes and the main page, and create the message flow to the backend.

## Part 4 Tasks

### 1. iframe Communication Library
Create `frontend/scripts/iframe-communication.js`:
- Implement `IframeCommunicator` class for managing iframe messages
- Add `sendToIframe(iframeId, message)` method
- Add `receiveFromIframe(callback)` method for handling iframe messages
- Implement message queuing for reliable communication
- Add message validation and sanitization
- Include timeout handling for unresponsive iframes

### 2. Content Block iframe Rendering
Extend the modal system to render content blocks in iframes:
- Modify modal to include iframe container
- Implement `renderContentBlockInIframe(blockId, htmlContent)`
- Add iframe sandboxing attributes for security
- Set proper iframe src with data URLs or blob URLs
- Include iframe loading and error states
- Add iframe resize handling for responsive content

### 3. Standard Content Block API
Create a standard JavaScript library to include in all content blocks:
```html
<!-- This goes in the head of each content block HTML -->
<script>
// Standard API for content block communication
window.SymposiumAPI = {
  saveData: function(collection, data) { /* implementation */ },
  loadData: function(collection) { /* implementation */ },
  sendMessage: function(type, payload) { /* implementation */ }
};
</script>
```

This API should:
- Provide simple methods for common operations
- Handle postMessage communication with parent
- Include error handling and retries
- Add debugging and logging capabilities

### 4. Message Flow Implementation
Implement the complete message flow: iframe → main page → backend → isolate → proxy

In the main page:
- Handle incoming postMessages from iframes
- Route messages to appropriate API endpoints
- Handle responses and send back to iframes
- Add message logging and debugging

In the backend, extend route handlers:
- Add message routing to appropriate isolates
- Implement request validation and processing
- Add response formatting and error handling

### 5. Content Block State Management
Implement state persistence for content blocks:
- Add state serialization in content blocks
- Implement state restoration when blocks are loaded
- Create state update mechanisms through the message system
- Add automatic state saving on user interactions
- Include conflict resolution for concurrent updates

### 6. Example Interactive Content Blocks
Create working examples that demonstrate the full system:

**Todo List Block**: 
- Complete HTML document with todo functionality
- Uses SymposiumAPI to save/load todo items
- Demonstrates persistent state across sessions

**Simple Calculator Block**:
- Interactive calculator interface
- Shows real-time communication with parent
- Demonstrates iframe rendering and interaction

**Note Taking Block**:
- Rich text editing capability
- Auto-save functionality through API
- Shows continuous state persistence

## Success Criteria for Part 4
- iframes render content blocks correctly with proper sandboxing
- Communication flows properly: iframe → main page → backend
- Content blocks can save and load persistent data
- Example blocks demonstrate full functionality
- State persists across page refreshes and app restarts

---

# Symposium Demo Build Guide - Part 5: Isolate Integration and Backend Processing

## Part 5 Overview
Complete the isolate system integration, implement the main thread proxy for database operations, and establish the full communication pipeline.

## Part 5 Tasks

### 1. Complete Isolate Implementation
Finish `backend/isolates/content-block-isolate.ts`:
- Implement actual V8 isolate creation using Deno APIs
- Add code execution within isolates with proper sandboxing
- Implement message handling between isolates and main thread
- Add isolate state management and cleanup
- Include error handling and isolate recovery
- Add resource limiting (memory, CPU time)

### 2. Main Thread Proxy Implementation
Complete `backend/proxy/main-thread-proxy.ts`:
- Implement database operation proxying with security validation
- Add request sanitization and input validation
- Implement rate limiting per content block and user
- Add operation logging and audit trails
- Include resource quotas and usage tracking
- Add caching for frequently accessed data

### 3. Backend Message Routing
Enhance the backend to route messages through isolates:
- Modify API handlers to forward requests to isolates
- Implement isolate selection and load balancing
- Add message serialization and deserialization
- Include timeout handling for isolate operations
- Add error propagation from isolates to API responses
- Implement graceful fallback for isolate failures

### 4. Database Integration with Proxy
Complete the database integration:
- Ensure all database operations go through the main thread proxy
- Implement transaction handling for complex operations
- Add data validation and schema enforcement
- Include backup and recovery mechanisms
- Add performance monitoring and query optimization
- Implement connection pooling and management

### 5. State Restoration System
Implement the complete state restoration for stateless operation:
- Add workspace state serialization and restoration
- Implement content block state persistence
- Create isolate state restoration from database
- Add session management and recovery
- Include configuration restoration
- Add health checks for restored state

### 6. End-to-End Testing
Create comprehensive testing for the complete flow:
- Test content block creation, editing, and deletion
- Verify state persistence across app restarts
- Test iframe communication and isolate processing
- Validate security isolation between content blocks
- Test error handling and recovery scenarios
- Verify performance under load

### 7. Logging and Monitoring
Add comprehensive logging system:
- Log all API requests and responses
- Track isolate lifecycle events
- Monitor database operations and performance
- Add user interaction tracking
- Include error reporting and alerting
- Add performance metrics and monitoring

## Success Criteria for Part 5
- Complete message flow works: iframe → main page → backend → isolate → proxy → database
- Content blocks execute properly in isolates with security isolation
- State persists correctly across app restarts
- All CRUD operations work end-to-end
- System handles errors gracefully
- Performance is acceptable for demo purposes

---

# Symposium Demo Build Guide - Part 6: Polish, Documentation, and Demo Scenarios

## Part 6 Overview
Add final polish, create comprehensive documentation, and prepare demo scenarios that showcase the complete system functionality.

## Part 6 Tasks

### 1. User Interface Polish
Enhance the frontend with professional polish:
- Add loading spinners and progress indicators
- Implement smooth transitions and animations
- Add toast notifications for user feedback
- Include confirmation dialogs for destructive actions
- Add keyboard shortcuts and accessibility features
- Implement drag-and-drop for content block organization
- Add search and filtering capabilities for content blocks

### 2. Error Handling and User Experience
Implement comprehensive error handling:
- Add user-friendly error messages
- Implement retry mechanisms for failed operations
- Add offline state detection and handling
- Include validation feedback for form inputs
- Add recovery suggestions for common errors
- Implement graceful degradation for missing features

### 3. Demo Content and Scenarios
Create compelling demo scenarios:

**Scenario 1: Basic Content Block Creation**
- Create a simple "Hello World" content block
- Demonstrate editing and updating
- Show version history and rollback

**Scenario 2: Interactive Todo List**
- Create a todo list content block from scratch
- Add, edit, and delete todo items
- Demonstrate state persistence across restarts

**Scenario 3: Calculator with History**
- Build an interactive calculator
- Show calculation history persistence
- Demonstrate isolate security and isolation

**Scenario 4: Multi-Block Workspace**
- Create multiple content blocks
- Show workspace organization and management
- Demonstrate concurrent block operation

### 4. Documentation Creation
Create comprehensive documentation:

**README.md**:
- Project overview and architecture explanation
- Installation and setup instructions
- Demo scenario walkthroughs
- API documentation
- Troubleshooting guide

**Architecture Documentation**:
- System architecture diagrams
- Communication flow documentation
- Database schema explanation
- Security model documentation
- Performance considerations

**Developer Guide**:
- How to create new content block templates
- API usage examples
- Extension points and customization
- Testing procedures

### 5. Configuration and Deployment
Prepare for different deployment scenarios:
- Add environment configuration management
- Create Docker configuration for easy deployment
- Add database migration scripts
- Include monitoring and health check endpoints
- Add backup and restore procedures
- Create deployment automation scripts

### 6. Performance Optimization
Optimize system performance:
- Implement connection pooling for database
- Add caching for frequently accessed data
- Optimize iframe loading and rendering
- Implement lazy loading for content blocks
- Add memory management for isolates
- Include performance monitoring and metrics

### 7. Security Hardening
Enhance security measures:
- Add input sanitization throughout the system
- Implement proper CORS configuration
- Add rate limiting and DDoS protection
- Include audit logging for security events
- Add content security policy headers
- Implement secure session management

## Final Demo Checklist
- [ ] All content blocks render correctly in iframes
- [ ] State persists across app restarts
- [ ] Multiple content blocks can run simultaneously
- [ ] Database operations work through the complete proxy chain
- [ ] Error handling provides good user experience
- [ ] Interface is responsive and professional
- [ ] Documentation is complete and clear
- [ ] Demo scenarios work reliably
- [ ] Performance is acceptable
- [ ] Security isolation is maintained

## Success Criteria for Part 6
- Demo runs smoothly with all scenarios working
- Documentation is comprehensive and helpful
- Interface feels polished and professional
- System demonstrates architectural concepts clearly
- Performance is good enough for presentation
- All security requirements are met

This completes the Symposium demo build guide. The result should be a working demonstration of the core concepts with a professional interface and comprehensive documentation.