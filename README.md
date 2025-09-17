# Symposium Demo

A sophisticated platform for creating and managing interactive content blocks with secure isolate execution, real-time communication, and comprehensive state management.

## 🚀 Features

### Core Architecture
- **Secure Isolate Execution**: V8 isolate-based execution environment for content blocks
- **Real-time Communication**: Bidirectional messaging between iframes and main application
- **State Persistence**: Automatic saving and loading of content block data
- **Database Integration**: SQLite-based storage with comprehensive CRUD operations
- **API-First Design**: Complete REST API for all platform operations

### Content Block Management
- **Interactive Templates**: Pre-built templates (Calculator, Todo List, Counter, Hello World)
- **Dynamic Rendering**: iframe-based content block rendering with sandboxing
- **Version Control**: Content block versioning and rollback capabilities
- **Workspace Organization**: Multi-workspace support with user isolation

### Security & Performance
- **Permission System**: Granular access control for content block operations
- **Rate Limiting**: Request throttling and resource management
- **SQL Injection Protection**: Secure database query execution
- **Health Monitoring**: Real-time system and isolate health checks

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend UI   │    │   Backend API   │    │   Database      │
│                 │    │                 │    │                 │
│ • React/Vanilla │◄──►│ • Oak Server    │◄──►│ • SQLite        │
│ • Content Grid  │    │ • REST API      │    │ • Workspaces    │
│ • Modal System  │    │ • CORS Enabled  │    │ • Content Blocks│
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│ iframe Comm.    │    │  Isolate Mgr.   │    │ Runtime Data    │
│                 │    │                 │    │                 │
│ • PostMessage   │◄──►│ • V8 Isolates   │◄──►│ • Key-Value      │
│ • Security      │    │ • Context Mgmt  │    │ • Persistence   │
│ • Validation    │    │ • Health Checks │    │ • Sync          │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 📋 Prerequisites

- **Deno**: `>= 1.44.0` (for filesystem APIs)
- **SQLite**: Included via Deno module
- **Modern Browser**: Chrome 88+, Firefox 85+, Safari 14+

## 🚀 Quick Start

### 1. Clone and Setup
```bash
git clone <repository-url>
cd symposium-demo
```

### 2. Start the Server
```bash
# Development mode with auto-restart
deno task dev

# Production mode
deno task start
```

### 3. Open in Browser
Navigate to `http://localhost:8000`

## 📖 API Documentation

### Content Blocks

#### List Content Blocks
```http
GET /api/content-blocks?userId=demo-user
```

#### Create Content Block
```http
POST /api/content-blocks
Content-Type: application/json

{
  "name": "My Content Block",
  "htmlContent": "<div>Hello World!</div>",
  "markdownNotes": "# My Notes",
  "userId": "demo-user"
}
```

#### Get Content Block
```http
GET /api/content-blocks/{id}
```

#### Update Content Block
```http
PUT /api/content-blocks/{id}
Content-Type: application/json

{
  "name": "Updated Name",
  "htmlContent": "<div>Updated Content</div>",
  "markdownNotes": "# Updated Notes"
}
```

#### Delete Content Block
```http
DELETE /api/content-blocks/{id}
```

### Runtime Data

#### Save Data
```http
POST /api/content-blocks/{id}/data
Content-Type: application/json

{
  "key": "myData",
  "value": { "count": 42, "active": true }
}
```

#### Get Data
```http
GET /api/content-blocks/{id}/data
```

### Isolates

#### List Isolates
```http
GET /api/isolates
```

#### Create Isolate
```http
POST /api/isolates
Content-Type: application/json

{
  "contentBlockId": 1,
  "htmlContent": "<div>Content</div>"
}
```

#### Execute Code in Isolate
```http
POST /api/isolates/{id}/execute
Content-Type: application/json

{
  "code": "console.log('Hello from isolate!');",
  "context": { "userId": "demo-user" }
}
```

## 🎮 Demo Scenarios

### 1. Interactive Calculator
Create a content block with the Calculator template:
- Supports basic arithmetic operations
- Keyboard input handling
- Expression evaluation with error handling
- State persistence across sessions

### 2. Todo List Application
Use the Todo List template to:
- Add, edit, and delete todo items
- Mark items as complete/incomplete
- Automatic statistics calculation
- Data persistence and synchronization

### 3. Stateful Counter
The Counter template demonstrates:
- Real-time state updates
- Event-driven interactions
- Data persistence
- Performance monitoring

### 4. Custom Content Block
Create from scratch:
- HTML content with embedded JavaScript
- Symposium API integration
- Secure data operations
- Cross-origin communication

## 🔧 Configuration

### Environment Variables
```bash
# Server Configuration
PORT=8000

# Database Configuration
DATABASE_PATH=./symposium.db

# Security Configuration
CORS_ORIGINS=http://localhost:3000,http://localhost:8000
```

### Deno Permissions
The application requires the following Deno permissions:
```bash
--allow-net        # Network access for HTTP server
--allow-read       # File system read access
--allow-write      # File system write access
```

## 🧪 Testing

### Health Check
```bash
curl http://localhost:8000/api/health
```

### System Statistics
```bash
curl http://localhost:8000/api/system/stats
```

### Database Health
```bash
curl http://localhost:8000/api/health
# Check database.healthy field
```

## 🔒 Security Features

### Isolate Security
- **Sandboxing**: Content blocks run in secure iframe environments
- **Permission Control**: Granular access control for operations
- **Code Validation**: Dangerous code pattern detection
- **Resource Limits**: Memory and execution time constraints

### API Security
- **Input Validation**: Comprehensive request validation
- **SQL Injection Protection**: Parameterized queries
- **Rate Limiting**: Request throttling and abuse prevention
- **CORS Configuration**: Cross-origin resource sharing controls

### Data Security
- **User Isolation**: Multi-tenant data separation
- **Access Control**: User-based permissions and ownership
- **Audit Logging**: Comprehensive operation logging
- **Data Sanitization**: Input cleaning and validation

## 📊 Monitoring

### System Metrics
- **Isolate Statistics**: Active, inactive, and error counts
- **Database Health**: Connection status and performance
- **API Performance**: Request processing times and rates
- **Memory Usage**: Resource consumption monitoring

### Health Endpoints
- `GET /api/health` - Overall system health
- `GET /api/system/stats` - Detailed system statistics
- `GET /api/isolates/{id}/health` - Individual isolate health

## 🚀 Deployment

### Docker Deployment
```dockerfile
FROM denoland/deno:latest

WORKDIR /app

COPY . .

EXPOSE 8000

CMD ["deno", "run", "--allow-net", "--allow-read", "--allow-write", "backend/main.ts"]
```

### Production Checklist
- [ ] Configure environment variables
- [ ] Set up proper CORS origins
- [ ] Configure rate limiting thresholds
- [ ] Set up monitoring and alerting
- [ ] Configure backup procedures
- [ ] Test all demo scenarios
- [ ] Validate security measures

## 🤝 Contributing

### Development Setup
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

### Code Standards
- **TypeScript**: Strict type checking enabled
- **ESLint**: Code linting and formatting
- **Pre-commit Hooks**: Automated code quality checks
- **Documentation**: Comprehensive inline documentation

### Testing Guidelines
- Unit tests for all modules
- Integration tests for API endpoints
- End-to-end tests for critical user flows
- Performance benchmarks for isolate operations

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Deno Team**: For the excellent runtime environment
- **Oak Framework**: For the robust HTTP server framework
- **SQLite**: For the reliable embedded database
- **V8 Team**: For the powerful JavaScript engine

## 📞 Support

### Issues
Report bugs and request features using the [GitHub Issues](https://github.com/your-repo/issues) system.

### Documentation
- [API Reference](./docs/api.md)
- [Architecture Guide](./docs/architecture.md)
- [Security Guide](./docs/security.md)
- [Deployment Guide](./docs/deployment.md)

---

**Symposium Demo** - Building the future of interactive content platforms, one isolate at a time.
