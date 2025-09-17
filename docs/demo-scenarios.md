# Symposium Demo Scenarios

Comprehensive examples demonstrating the capabilities of the Symposium platform for creating and managing interactive content blocks.

## 🎯 Scenario 1: Interactive Calculator

### Overview
Create a fully functional calculator that demonstrates real-time interaction, state persistence, and secure execution.

### Implementation Steps

#### 1. Create Content Block
```javascript
// POST /api/content-blocks
{
  "name": "Advanced Calculator",
  "htmlContent": `...`, // Calculator HTML
  "markdownNotes": "# Advanced Calculator\n\nA feature-rich calculator with history and memory functions.",
  "userId": "demo-user"
}
```

#### 2. Calculator HTML Template
```html
<!DOCTYPE html>
<html>
<head>
    <title>Advanced Calculator</title>
    <style>
        .calculator {
            max-width: 320px;
            margin: 0 auto;
            background: #2c3e50;
            border-radius: 15px;
            padding: 20px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.3);
        }
        .display {
            background: #34495e;
            border-radius: 8px;
            padding: 15px;
            margin-bottom: 15px;
            text-align: right;
            min-height: 60px;
        }
        .current {
            font-size: 2rem;
            color: white;
            font-weight: 300;
        }
        .history {
            font-size: 0.8rem;
            color: #bdc3c7;
            margin-bottom: 5px;
        }
        .buttons {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 10px;
        }
        button {
            padding: 15px;
            border: none;
            border-radius: 8px;
            font-size: 1.2rem;
            cursor: pointer;
            transition: all 0.2s ease;
        }
        .number { background: #34495e; color: white; }
        .operator { background: #e74c3c; color: white; }
        .function { background: #f39c12; color: white; }
        .equals { background: #27ae60; grid-column: span 2; }
        .memory { background: #9b59b6; color: white; }
    </style>
</head>
<body>
    <div class="calculator">
        <div class="display">
            <div class="history" id="history"></div>
            <div class="current" id="current">0</div>
        </div>
        <div class="buttons">
            <button class="function" onclick="clearAll()">AC</button>
            <button class="function" onclick="clearEntry()">CE</button>
            <button class="memory" onclick="memoryStore()">MS</button>
            <button class="memory" onclick="memoryRecall()">MR</button>

            <button class="number" onclick="appendNumber('7')">7</button>
            <button class="number" onclick="appendNumber('8')">8</button>
            <button class="number" onclick="appendNumber('9')">9</button>
            <button class="operator" onclick="appendOperator('/')">÷</button>

            <button class="number" onclick="appendNumber('4')">4</button>
            <button class="number" onclick="appendNumber('5')">5</button>
            <button class="number" onclick="appendNumber('6')">6</button>
            <button class="operator" onclick="appendOperator('*')">×</button>

            <button class="number" onclick="appendNumber('1')">1</button>
            <button class="number" onclick="appendNumber('2')">2</button>
            <button class="number" onclick="appendNumber('3')">3</button>
            <button class="operator" onclick="appendOperator('-')">-</button>

            <button class="number" onclick="appendNumber('0')">0</button>
            <button class="number" onclick="appendNumber('.')">.</button>
            <button class="equals" onclick="calculate()">=</button>
            <button class="operator" onclick="appendOperator('+')">+</button>
        </div>
    </div>

    <script>
        let current = document.getElementById('current');
        let history = document.getElementById('history');
        let expression = '';
        let memory = 0;
        let calculationHistory = [];

        async function saveState() {
            try {
                await window.SymposiumAPI.saveData('calculator_state', {
                    expression,
                    memory,
                    history: calculationHistory.slice(-10) // Keep last 10 calculations
                });
            } catch (error) {
                console.error('Failed to save calculator state:', error);
            }
        }

        async function loadState() {
            try {
                const state = await window.SymposiumAPI.loadData('calculator_state');
                if (state) {
                    expression = state.expression || '';
                    memory = state.memory || 0;
                    calculationHistory = state.history || [];
                    updateDisplay();
                }
            } catch (error) {
                console.error('Failed to load calculator state:', error);
            }
        }

        function updateDisplay() {
            current.textContent = expression || '0';
            if (calculationHistory.length > 0) {
                history.textContent = calculationHistory[calculationHistory.length - 1];
            }
        }

        function appendNumber(num) {
            if (expression === '0' || expression === 'Error') {
                expression = num;
            } else {
                expression += num;
            }
            updateDisplay();
        }

        function appendOperator(op) {
            if (expression && !isNaN(expression.slice(-1))) {
                expression += op;
                updateDisplay();
            }
        }

        function calculate() {
            try {
                if (!expression) return;

                const result = Function(`"use strict"; return (${expression.replace(/×/g, '*').replace(/÷/g, '/')})`)();
                const calculation = `${expression} = ${result}`;

                calculationHistory.push(calculation);
                expression = result.toString();

                updateDisplay();
                saveState();
            } catch (error) {
                expression = 'Error';
                updateDisplay();
            }
        }

        function clearAll() {
            expression = '';
            updateDisplay();
        }

        function clearEntry() {
            expression = expression.slice(0, -1);
            updateDisplay();
        }

        function memoryStore() {
            if (expression && !isNaN(expression)) {
                memory = parseFloat(expression);
                saveState();
            }
        }

        function memoryRecall() {
            if (memory !== 0) {
                expression = memory.toString();
                updateDisplay();
            }
        }

        // Keyboard support
        document.addEventListener('keydown', (e) => {
            if (e.key >= '0' && e.key <= '9') {
                appendNumber(e.key);
            } else if (e.key === '.') {
                appendNumber('.');
            } else if (['+', '-', '*', '/'].includes(e.key)) {
                appendOperator(e.key);
            } else if (e.key === 'Enter' || e.key === '=') {
                calculate();
            } else if (e.key === 'Escape') {
                clearAll();
            }
        });

        // Initialize
        loadState();
    </script>
</body>
</html>
```

#### 3. Testing the Calculator
```bash
# Create the calculator
curl -X POST http://localhost:8000/api/content-blocks \
  -H "Content-Type: application/json" \
  -d @calculator-payload.json

# Get calculator data
curl http://localhost:8000/api/content-blocks/1/data

# Test isolate execution
curl -X POST http://localhost:8000/api/isolates/1/execute \
  -H "Content-Type: application/json" \
  -d '{"code": "return 2 + 2;", "context": {"userId": "demo-user"}}'
```

## 📝 Scenario 2: Collaborative Todo List

### Overview
Build a shared todo list that demonstrates real-time collaboration, data synchronization, and user permissions.

### Implementation Steps

#### 1. Create Todo List Content Block
```javascript
// POST /api/content-blocks
{
  "name": "Team Todo List",
  "htmlContent": `...`, // Todo list HTML
  "markdownNotes": "# Team Todo List\n\nCollaborative task management with real-time updates.",
  "userId": "demo-user"
}
```

#### 2. Todo List with Collaboration Features
```html
<!DOCTYPE html>
<html>
<head>
    <title>Team Todo List</title>
    <style>
        .todo-container {
            max-width: 600px;
            margin: 0 auto;
            background: white;
            border-radius: 10px;
            padding: 20px;
        }
        .todo-item {
            display: flex;
            align-items: center;
            padding: 15px;
            border: 1px solid #e1e5e9;
            border-radius: 5px;
            margin-bottom: 10px;
            background: #f8f9fa;
        }
        .todo-item.completed {
            opacity: 0.6;
            text-decoration: line-through;
        }
        .todo-meta {
            font-size: 0.8rem;
            color: #666;
            margin-top: 5px;
        }
        .user-avatar {
            width: 30px;
            height: 30px;
            border-radius: 50%;
            background: #667eea;
            color: white;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: bold;
            margin-right: 10px;
        }
    </style>
</head>
<body>
    <div class="todo-container">
        <h1>🚀 Team Todo List</h1>

        <div class="add-todo">
            <input type="text" id="todoInput" placeholder="Add a new task..." maxlength="200">
            <button onclick="addTodo()">Add Task</button>
        </div>

        <div id="todoList"></div>

        <div class="stats">
            <span id="stats">Loading...</span>
        </div>
    </div>

    <script>
        let todos = [];
        let currentUser = 'demo-user';

        async function loadTodos() {
            try {
                const data = await window.SymposiumAPI.loadData('todos');
                todos = data || [];
                renderTodos();
                updateStats();
            } catch (error) {
                console.error('Failed to load todos:', error);
                todos = [];
            }
        }

        async function saveTodos() {
            try {
                await window.SymposiumAPI.saveData('todos', todos);
                console.log('Todos saved successfully');
            } catch (error) {
                console.error('Failed to save todos:', error);
            }
        }

        function renderTodos() {
            const todoList = document.getElementById('todoList');
            todoList.innerHTML = '';

            if (todos.length === 0) {
                todoList.innerHTML = '<p style="text-align: center; color: #666; padding: 40px;">No tasks yet. Add one above!</p>';
                return;
            }

            todos.forEach((todo, index) => {
                const todoItem = document.createElement('div');
                todoItem.className = `todo-item ${todo.completed ? 'completed' : ''}`;

                todoItem.innerHTML = `
                    <div class="user-avatar">${todo.assignedTo.charAt(0).toUpperCase()}</div>
                    <div style="flex: 1;">
                        <div>${escapeHtml(todo.text)}</div>
                        <div class="todo-meta">
                            Created by ${todo.createdBy} • Assigned to ${todo.assignedTo}
                            ${todo.completed ? ` • Completed by ${todo.completedBy}` : ''}
                        </div>
                    </div>
                    <div>
                        ${!todo.completed ? `<button onclick="completeTodo(${index})">Complete</button>` : ''}
                        <button onclick="deleteTodo(${index})" style="background: #e74c3c;">Delete</button>
                    </div>
                `;

                todoList.appendChild(todoItem);
            });
        }

        async function addTodo() {
            const input = document.getElementById('todoInput');
            const text = input.value.trim();

            if (!text) return;

            const newTodo = {
                id: Date.now(),
                text: text,
                completed: false,
                createdBy: currentUser,
                assignedTo: currentUser,
                createdAt: new Date().toISOString()
            };

            todos.push(newTodo);
            input.value = '';

            renderTodos();
            updateStats();
            await saveTodos();
        }

        async function completeTodo(index) {
            if (todos[index]) {
                todos[index].completed = true;
                todos[index].completedBy = currentUser;
                todos[index].completedAt = new Date().toISOString();

                renderTodos();
                updateStats();
                await saveTodos();
            }
        }

        async function deleteTodo(index) {
            todos.splice(index, 1);
            renderTodos();
            updateStats();
            await saveTodos();
        }

        function updateStats() {
            const total = todos.length;
            const completed = todos.filter(t => t.completed).length;
            const pending = total - completed;

            document.getElementById('stats').textContent =
                `Total: ${total} • Completed: ${completed} • Pending: ${pending}`;
        }

        function escapeHtml(text) {
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        }

        // Keyboard support
        document.getElementById('todoInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                addTodo();
            }
        });

        // Initialize
        loadTodos();
    </script>
</body>
</html>
```

## 🎨 Scenario 3: Interactive Drawing Canvas

### Overview
Create a collaborative drawing application that demonstrates real-time synchronization and creative content creation.

### Implementation Steps

#### 1. Create Drawing Canvas Content Block
```javascript
// POST /api/content-blocks
{
  "name": "Collaborative Canvas",
  "htmlContent": `...`, // Canvas HTML
  "markdownNotes": "# Collaborative Drawing Canvas\n\nReal-time collaborative drawing with shape tools and color picker.",
  "userId": "demo-user"
}
```

#### 2. Canvas with Drawing Tools
```html
<!DOCTYPE html>
<html>
<head>
    <title>Collaborative Canvas</title>
    <style>
        .canvas-container {
            max-width: 800px;
            margin: 0 auto;
            background: white;
            border-radius: 10px;
            padding: 20px;
        }
        .toolbar {
            display: flex;
            gap: 10px;
            margin-bottom: 20px;
            flex-wrap: wrap;
        }
        .tool-button {
            padding: 8px 16px;
            border: 2px solid #667eea;
            background: white;
            color: #667eea;
            border-radius: 5px;
            cursor: pointer;
            transition: all 0.2s ease;
        }
        .tool-button.active {
            background: #667eea;
            color: white;
        }
        .color-picker {
            display: flex;
            gap: 5px;
            align-items: center;
        }
        .color-option {
            width: 30px;
            height: 30px;
            border-radius: 50%;
            cursor: pointer;
            border: 2px solid #ddd;
        }
        .color-option.active {
            border-color: #000;
        }
        #drawingCanvas {
            border: 2px solid #e1e5e9;
            border-radius: 5px;
            background: white;
            cursor: crosshair;
        }
    </style>
</head>
<body>
    <div class="canvas-container">
        <h1>🎨 Collaborative Canvas</h1>

        <div class="toolbar">
            <button class="tool-button active" onclick="setTool('pen')" id="penBtn">✏️ Pen</button>
            <button class="tool-button" onclick="setTool('eraser')" id="eraserBtn">🧽 Eraser</button>
            <button class="tool-button" onclick="setTool('rectangle')" id="rectBtn">▭ Rectangle</button>
            <button class="tool-button" onclick="setTool('circle')" id="circleBtn">○ Circle</button>
            <button class="tool-button" onclick="clearCanvas()">🗑️ Clear</button>

            <div class="color-picker">
                <span>Color:</span>
                <div class="color-option" style="background: #000;" onclick="setColor('#000')" id="colorBlack"></div>
                <div class="color-option" style="background: #f00;" onclick="setColor('#f00')" id="colorRed"></div>
                <div class="color-option" style="background: #0f0;" onclick="setColor('#0f0')" id="colorGreen"></div>
                <div class="color-option" style="background: #00f;" onclick="setColor('#00f')" id="colorBlue"></div>
                <div class="color-option" style="background: #ff0;" onclick="setColor('#ff0')" id="colorYellow"></div>
            </div>

            <div style="margin-left: auto;">
                <label>Size: <input type="range" id="brushSize" min="1" max="20" value="2" onchange="setBrushSize(this.value)"></label>
                <span id="sizeValue">2px</span>
            </div>
        </div>

        <canvas id="drawingCanvas" width="800" height="600"></canvas>
    </div>

    <script>
        const canvas = document.getElementById('drawingCanvas');
        const ctx = canvas.getContext('2d');
        let isDrawing = false;
        let currentTool = 'pen';
        let currentColor = '#000';
        let brushSize = 2;
        let startX, startY;

        // Set canvas size
        function resizeCanvas() {
            const container = canvas.parentElement;
            const containerWidth = container.clientWidth - 40;
            canvas.width = Math.min(containerWidth, 800);
            canvas.height = 600;
            loadCanvasState();
        }

        async function saveCanvasState() {
            try {
                const imageData = canvas.toDataURL();
                await window.SymposiumAPI.saveData('canvas_state', {
                    imageData,
                    timestamp: new Date().toISOString()
                });
            } catch (error) {
                console.error('Failed to save canvas state:', error);
            }
        }

        async function loadCanvasState() {
            try {
                const state = await window.SymposiumAPI.loadData('canvas_state');
                if (state && state.imageData) {
                    const img = new Image();
                    img.onload = () => {
                        ctx.clearRect(0, 0, canvas.width, canvas.height);
                        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                    };
                    img.src = state.imageData;
                }
            } catch (error) {
                console.error('Failed to load canvas state:', error);
            }
        }

        function setTool(tool) {
            currentTool = tool;
            document.querySelectorAll('.tool-button').forEach(btn => btn.classList.remove('active'));
            document.getElementById(tool + 'Btn').classList.add('active');

            if (tool === 'eraser') {
                canvas.style.cursor = 'grab';
            } else {
                canvas.style.cursor = 'crosshair';
            }
        }

        function setColor(color) {
            currentColor = color;
            document.querySelectorAll('.color-option').forEach(opt => opt.classList.remove('active'));
            // Find the color option that matches
            document.querySelectorAll('.color-option').forEach(opt => {
                if (opt.style.backgroundColor === color) {
                    opt.classList.add('active');
                }
            });
        }

        function setBrushSize(size) {
            brushSize = parseInt(size);
            document.getElementById('sizeValue').textContent = size + 'px';
        }

        function clearCanvas() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            saveCanvasState();
        }

        // Drawing functions
        function startDrawing(e) {
            isDrawing = true;
            const rect = canvas.getBoundingClientRect();
            startX = e.clientX - rect.left;
            startY = e.clientY - rect.top;

            if (currentTool === 'pen' || currentTool === 'eraser') {
                ctx.beginPath();
                ctx.moveTo(startX, startY);
            }
        }

        function draw(e) {
            if (!isDrawing) return;

            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            ctx.strokeStyle = currentTool === 'eraser' ? '#fff' : currentColor;
            ctx.lineWidth = brushSize;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            if (currentTool === 'pen' || currentTool === 'eraser') {
                ctx.lineTo(x, y);
                ctx.stroke();
            }
        }

        function stopDrawing(e) {
            if (!isDrawing) return;
            isDrawing = false;

            if (currentTool === 'rectangle') {
                const rect = canvas.getBoundingClientRect();
                const endX = e.clientX - rect.left;
                const endY = e.clientY - rect.top;

                ctx.strokeStyle = currentColor;
                ctx.lineWidth = brushSize;
                ctx.strokeRect(startX, startY, endX - startX, endY - startY);
            } else if (currentTool === 'circle') {
                const rect = canvas.getBoundingClientRect();
                const endX = e.clientX - rect.left;
                const endY = e.clientY - rect.top;

                const radius = Math.sqrt(Math.pow(endX - startX, 2) + Math.pow(endY - startY, 2));

                ctx.strokeStyle = currentColor;
                ctx.lineWidth = brushSize;
                ctx.beginPath();
                ctx.arc(startX, startY, radius, 0, 2 * Math.PI);
                ctx.stroke();
            }

            saveCanvasState();
        }

        // Event listeners
        canvas.addEventListener('mousedown', startDrawing);
        canvas.addEventListener('mousemove', draw);
        canvas.addEventListener('mouseup', stopDrawing);
        canvas.addEventListener('mouseout', stopDrawing);

        // Touch support
        canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            const mouseEvent = new MouseEvent('mousedown', {
                clientX: touch.clientX,
                clientY: touch.clientY
            });
            canvas.dispatchEvent(mouseEvent);
        });

        canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            const mouseEvent = new MouseEvent('mousemove', {
                clientX: touch.clientX,
                clientY: touch.clientY
            });
            canvas.dispatchEvent(mouseEvent);
        });

        canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            const mouseEvent = new MouseEvent('mouseup');
            canvas.dispatchEvent(mouseEvent);
        });

        // Initialize
        window.addEventListener('resize', resizeCanvas);
        resizeCanvas();
        setColor('#000');
    </script>
</body>
</html>
```

## 📊 Scenario 4: Data Visualization Dashboard

### Overview
Create an interactive dashboard that demonstrates data visualization, real-time updates, and complex state management.

### Implementation Steps

#### 1. Create Dashboard Content Block
```javascript
// POST /api/content-blocks
{
  "name": "Analytics Dashboard",
  "htmlContent": `...`, // Dashboard HTML
  "markdownNotes": "# Analytics Dashboard\n\nInteractive data visualization with charts and real-time metrics.",
  "userId": "demo-user"
}
```

#### 2. Dashboard with Charts and Metrics
```html
<!DOCTYPE html>
<html>
<head>
    <title>Analytics Dashboard</title>
    <style>
        .dashboard {
            max-width: 1200px;
            margin: 0 auto;
            padding: 20px;
            background: white;
            border-radius: 10px;
        }
        .metrics-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }
        .metric-card {
            background: linear-gradient(135deg, #667eea, #764ba2);
            color: white;
            padding: 20px;
            border-radius: 10px;
            text-align: center;
        }
        .metric-value {
            font-size: 2.5rem;
            font-weight: bold;
            margin-bottom: 5px;
        }
        .metric-label {
            font-size: 0.9rem;
            opacity: 0.9;
        }
        .chart-container {
            background: #f8f9fa;
            border-radius: 10px;
            padding: 20px;
            margin-bottom: 20px;
        }
        .chart-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 20px;
        }
        .chart-controls {
            display: flex;
            gap: 10px;
        }
        .time-selector {
            padding: 5px 10px;
            border: 1px solid #ddd;
            border-radius: 5px;
        }
        canvas {
            max-width: 100%;
            height: 300px;
        }
    </style>
</head>
<body>
    <div class="dashboard">
        <h1>📊 Analytics Dashboard</h1>

        <div class="metrics-grid">
            <div class="metric-card">
                <div class="metric-value" id="totalUsers">0</div>
                <div class="metric-label">Total Users</div>
            </div>
            <div class="metric-card">
                <div class="metric-value" id="activeSessions">0</div>
                <div class="metric-label">Active Sessions</div>
            </div>
            <div class="metric-card">
                <div class="metric-value" id="pageViews">0</div>
                <div class="metric-label">Page Views</div>
            </div>
            <div class="metric-card">
                <div class="metric-value" id="conversionRate">0%</div>
                <div class="metric-label">Conversion Rate</div>
            </div>
        </div>

        <div class="chart-container">
            <div class="chart-header">
                <h2>User Activity Over Time</h2>
                <div class="chart-controls">
                    <select class="time-selector" id="timeRange">
                        <option value="7d">Last 7 days</option>
                        <option value="30d">Last 30 days</option>
                        <option value="90d">Last 90 days</option>
                    </select>
                    <button onclick="refreshData()">🔄 Refresh</button>
                </div>
            </div>
            <canvas id="activityChart"></canvas>
        </div>

        <div class="chart-container">
            <div class="chart-header">
                <h2>Traffic Sources</h2>
            </div>
            <canvas id="trafficChart"></canvas>
        </div>
    </div>

    <script>
        let activityChart, trafficChart;
        let currentData = {
            totalUsers: 0,
            activeSessions: 0,
            pageViews: 0,
            conversionRate: 0,
            activityData: [],
            trafficData: {}
        };

        async function loadDashboardData() {
            try {
                const data = await window.SymposiumAPI.loadData('dashboard_data');
                if (data) {
                    currentData = { ...currentData, ...data };
                    updateMetrics();
                    updateCharts();
                } else {
                    // Generate sample data
                    await generateSampleData();
                }
            } catch (error) {
                console.error('Failed to load dashboard data:', error);
                await generateSampleData();
            }
        }

        async function generateSampleData() {
            // Generate realistic sample data
            currentData = {
                totalUsers: Math.floor(Math.random() * 10000) + 5000,
                activeSessions: Math.floor(Math.random() * 500) + 100,
                pageViews: Math.floor(Math.random() * 50000) + 10000,
                conversionRate: Math.floor(Math.random() * 10) + 2,
                activityData: generateActivityData(),
                trafficData: {
                    'Direct': Math.floor(Math.random() * 40) + 20,
                    'Search': Math.floor(Math.random() * 30) + 15,
                    'Social': Math.floor(Math.random() * 20) + 10,
                    'Email': Math.floor(Math.random() * 15) + 5,
                    'Referral': Math.floor(Math.random() * 10) + 5
                }
            };

            await saveDashboardData();
            updateMetrics();
            updateCharts();
        }

        async function saveDashboardData() {
            try {
                await window.SymposiumAPI.saveData('dashboard_data', currentData);
            } catch (error) {
                console.error('Failed to save dashboard data:', error);
            }
        }

        function updateMetrics() {
            document.getElementById('totalUsers').textContent = currentData.totalUsers.toLocaleString();
            document.getElementById('activeSessions').textContent = currentData.activeSessions.toLocaleString();
            document.getElementById('pageViews').textContent = currentData.pageViews.toLocaleString();
            document.getElementById('conversionRate').textContent = currentData.conversionRate + '%';
        }

        function generateActivityData() {
            const data = [];
            const days = 30;
            for (let i = days - 1; i >= 0; i--) {
                const date = new Date();
                date.setDate(date.getDate() - i);
                data.push({
                    date: date.toISOString().split('T')[0],
                    users: Math.floor(Math.random() * 500) + 100,
                    sessions: Math.floor(Math.random() * 800) + 200,
                    pageViews: Math.floor(Math.random() * 2000) + 500
                });
            }
            return data;
        }

        function updateCharts() {
            // Simple chart implementation (in a real app, you'd use Chart.js or similar)
            updateActivityChart();
            updateTrafficChart();
        }

        function updateActivityChart() {
            const canvas = document.getElementById('activityChart');
            const ctx = canvas.getContext('2d');

            // Clear canvas
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // Simple bar chart implementation
            const data = currentData.activityData.slice(-14); // Last 14 days
            const barWidth = canvas.width / data.length;
            const maxValue = Math.max(...data.map(d => d.users));

            data.forEach((item, index) => {
                const barHeight = (item.users / maxValue) * (canvas.height - 40);
                const x = index * barWidth;
                const y = canvas.height - barHeight - 20;

                // Draw bar
                ctx.fillStyle = '#667eea';
                ctx.fillRect(x + 2, y, barWidth - 4, barHeight);

                // Draw label
                ctx.fillStyle = '#666';
                ctx.font = '10px Arial';
                ctx.textAlign = 'center';
                ctx.fillText(item.date.split('-')[2], x + barWidth / 2, canvas.height - 5);
            });
        }

        function updateTrafficChart() {
            const canvas = document.getElementById('trafficChart');
            const ctx = canvas.getContext('2d');

            // Clear canvas
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // Simple pie chart implementation
            const data = currentData.trafficData;
            const colors = ['#667eea', '#764ba2', '#f093fb', '#f5576c', '#4facfe'];
            const total = Object.values(data).reduce((sum, value) => sum + value, 0);

            let startAngle = 0;
            let colorIndex = 0;

            Object.entries(data).forEach(([source, value]) => {
                const sliceAngle = (value / total) * 2 * Math.PI;

                // Draw slice
                ctx.beginPath();
                ctx.moveTo(canvas.width / 2, canvas.height / 2);
                ctx.arc(canvas.width / 2, canvas.height / 2, 80, startAngle, startAngle + sliceAngle);
                ctx.closePath();
                ctx.fillStyle = colors[colorIndex % colors.length];
                ctx.fill();

                // Draw label
                const labelAngle = startAngle + sliceAngle / 2;
                const labelX = canvas.width / 2 + Math.cos(labelAngle) * 100;
                const labelY = canvas.height / 2 + Math.sin(labelAngle) * 100;

                ctx.fillStyle = '#333';
                ctx.font = '12px Arial';
                ctx.textAlign = 'center';
                ctx.fillText(source, labelX, labelY);

                startAngle += sliceAngle;
                colorIndex++;
            });
        }

        async function refreshData() {
            await generateSampleData();
        }

        // Time range selector
        document.getElementById('timeRange').addEventListener('change', (e) => {
            // In a real implementation, this would fetch data for the selected time range
            console.log('Time range changed to:', e.target.value);
        });

        // Initialize
        loadDashboardData();
    </script>
</body>
</html>
```

## 🧪 Testing Scenarios

### Automated Testing
```bash
# Test content block creation
curl -X POST http://localhost:8000/api/content-blocks \
  -H "Content-Type: application/json" \
  -d '{"name": "Test Block", "htmlContent": "<div>Test</div>", "userId": "test-user"}'

# Test isolate creation
curl -X POST http://localhost:8000/api/isolates \
  -H "Content-Type: application/json" \
  -d '{"contentBlockId": 1, "htmlContent": "<div>Test</div>"}'

# Test data persistence
curl -X POST http://localhost:8000/api/content-blocks/1/data \
  -H "Content-Type: application/json" \
  -d '{"key": "test", "value": {"data": "test"}}'

# Test system health
curl http://localhost:8000/api/health
```

### Performance Testing
```bash
# Load testing with multiple concurrent requests
for i in {1..10}; do
  curl -X POST http://localhost:8000/api/content-blocks \
    -H "Content-Type: application/json" \
    -d '{"name": "Load Test '$i'", "htmlContent": "<div>Test</div>", "userId": "load-test"}' &
done

# Memory usage monitoring
curl http://localhost:8000/api/system/stats
```

## 🚀 Advanced Scenarios

### Scenario 5: Real-time Collaboration
- WebSocket integration for live updates
- Conflict resolution for concurrent edits
- User presence indicators
- Change history and rollback

### Scenario 6: Multi-tenant Applications
- Workspace isolation
- User permission management
- Resource quotas and limits
- Billing and usage tracking

### Scenario 7: API Integration
- External service connections
- Data import/export capabilities
- Third-party authentication
- Webhook notifications

---

These demo scenarios showcase the full capabilities of the Symposium platform, from simple interactive widgets to complex collaborative applications. Each scenario demonstrates different aspects of the platform's architecture and can serve as a starting point for building more sophisticated applications.
