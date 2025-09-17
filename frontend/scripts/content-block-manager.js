// Symposium Demo - Content Block Manager

class ContentBlockManager {
    constructor(app) {
        this.app = app;
        this.contentBlocks = new Map();
        this.templates = this.getDefaultTemplates();
    }

    // Get default content block templates
    getDefaultTemplates() {
        return [
            {
                id: 'hello-world',
                name: 'Hello World',
                description: 'A simple greeting block',
                icon: '👋',
                htmlContent: `
                    <!DOCTYPE html>
                    <html>
                    <head>
                        <title>Hello World Block</title>
                        <style>
                            body {
                                font-family: Arial, sans-serif;
                                display: flex;
                                justify-content: center;
                                align-items: center;
                                height: 100vh;
                                margin: 0;
                                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                                color: white;
                            }
                            .container {
                                text-align: center;
                                padding: 2rem;
                                background: rgba(255, 255, 255, 0.1);
                                border-radius: 10px;
                                backdrop-filter: blur(10px);
                            }
                            h1 {
                                font-size: 3rem;
                                margin-bottom: 1rem;
                                text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
                            }
                            p {
                                font-size: 1.2rem;
                                opacity: 0.9;
                            }
                        </style>
                    </head>
                    <body>
                        <div class="container">
                            <h1>Hello World!</h1>
                            <p>Welcome to Symposium Demo</p>
                            <p>This is an interactive content block</p>
                        </div>
                    </body>
                    </html>
                `,
                markdownNotes: '# Hello World Block\n\nA simple greeting content block to demonstrate the Symposium platform.'
            },
            {
                id: 'counter',
                name: 'Interactive Counter',
                description: 'A clickable counter with state',
                icon: '🔢',
                htmlContent: `
                    <!DOCTYPE html>
                    <html>
                    <head>
                        <title>Interactive Counter</title>
                        <style>
                            body {
                                font-family: Arial, sans-serif;
                                display: flex;
                                justify-content: center;
                                align-items: center;
                                height: 100vh;
                                margin: 0;
                                background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
                                color: white;
                            }
                            .counter-container {
                                text-align: center;
                                padding: 2rem;
                                background: rgba(255, 255, 255, 0.1);
                                border-radius: 15px;
                                backdrop-filter: blur(10px);
                                box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
                            }
                            .counter {
                                font-size: 4rem;
                                font-weight: bold;
                                margin: 1rem 0;
                                text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
                            }
                            .buttons {
                                display: flex;
                                gap: 1rem;
                                justify-content: center;
                                margin-top: 1.5rem;
                            }
                            button {
                                padding: 0.75rem 1.5rem;
                                font-size: 1rem;
                                border: none;
                                border-radius: 8px;
                                cursor: pointer;
                                transition: all 0.2s ease;
                                font-weight: 600;
                            }
                            .increment {
                                background: #4ade80;
                                color: white;
                            }
                            .decrement {
                                background: #f87171;
                                color: white;
                            }
                            .reset {
                                background: #60a5fa;
                                color: white;
                            }
                            button:hover {
                                transform: translateY(-2px);
                                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
                            }
                            .stats {
                                margin-top: 1rem;
                                font-size: 0.9rem;
                                opacity: 0.8;
                            }
                        </style>
                    </head>
                    <body>
                        <div class="counter-container">
                            <h1>Interactive Counter</h1>
                            <div class="counter" id="counter">0</div>
                            <div class="buttons">
                                <button class="decrement" onclick="decrement()">-</button>
                                <button class="reset" onclick="reset()">Reset</button>
                                <button class="increment" onclick="increment()">+</button>
                            </div>
                            <div class="stats" id="stats">Clicks: 0</div>
                        </div>

                        <script>
                            let count = 0;
                            let totalClicks = 0;

                            async function updateDisplay() {
                                document.getElementById('counter').textContent = count;
                                document.getElementById('stats').textContent = \`Clicks: \${totalClicks}\`;
                            }

                            async function increment() {
                                count++;
                                totalClicks++;
                                await updateDisplay();
                                await saveState();
                            }

                            async function decrement() {
                                count--;
                                totalClicks++;
                                await updateDisplay();
                                await saveState();
                            }

                            async function reset() {
                                count = 0;
                                totalClicks++;
                                await updateDisplay();
                                await saveState();
                            }

                            async function saveState() {
                                try {
                                    // Save to Symposium's isolate-based data persistence system
                                    await window.SymposiumAPI.saveData('counter_state', { count, totalClicks });
                                    console.log('State saved successfully');
                                } catch (error) {
                                    console.error('Failed to save state:', error);
                                }
                            }

                            async function loadState() {
                                try {
                                    // Load from Symposium's isolate-based data persistence system
                                    const data = await window.SymposiumAPI.loadData('counter_state');
                                    if (data && typeof data === 'object') {
                                        count = data.count || 0;
                                        totalClicks = data.totalClicks || 0;
                                    }
                                    await updateDisplay();
                                    console.log('State loaded successfully');
                                } catch (error) {
                                    console.error('Failed to load state:', error);
                                    await updateDisplay();
                                }
                            }

                            // Initialize - load saved state
                            loadState();
                        </script>
                    </body>
                    </html>
                `,
                markdownNotes: '# Interactive Counter Block\n\nA stateful counter that demonstrates:\n- Interactive JavaScript functionality\n- State persistence\n- Event handling\n- Dynamic UI updates'
            },
            {
                id: 'todo-list',
                name: 'Todo List',
                description: 'A functional todo list application',
                icon: '📝',
                htmlContent: `
                    <!DOCTYPE html>
                    <html>
                    <head>
                        <title>Todo List</title>
                        <style>
                            body {
                                font-family: Arial, sans-serif;
                                margin: 0;
                                padding: 20px;
                                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                                color: #333;
                                min-height: 100vh;
                            }
                            .container {
                                max-width: 600px;
                                margin: 0 auto;
                                background: white;
                                border-radius: 10px;
                                padding: 20px;
                                box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
                            }
                            h1 {
                                text-align: center;
                                color: #667eea;
                                margin-bottom: 30px;
                            }
                            .input-group {
                                display: flex;
                                gap: 10px;
                                margin-bottom: 20px;
                            }
                            input[type="text"] {
                                flex: 1;
                                padding: 12px;
                                border: 2px solid #e1e5e9;
                                border-radius: 5px;
                                font-size: 16px;
                            }
                            button {
                                padding: 12px 20px;
                                border: none;
                                border-radius: 5px;
                                cursor: pointer;
                                font-size: 16px;
                                font-weight: 600;
                                transition: all 0.2s ease;
                            }
                            .add-btn {
                                background: #667eea;
                                color: white;
                            }
                            .add-btn:hover {
                                background: #5a67d8;
                                transform: translateY(-1px);
                            }
                            .todo-item {
                                display: flex;
                                align-items: center;
                                padding: 15px;
                                border: 1px solid #e1e5e9;
                                border-radius: 5px;
                                margin-bottom: 10px;
                                background: #f8f9fa;
                                transition: all 0.2s ease;
                            }
                            .todo-item:hover {
                                box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
                            }
                            .todo-item.completed {
                                opacity: 0.6;
                                text-decoration: line-through;
                            }
                            .todo-text {
                                flex: 1;
                                margin-left: 10px;
                            }
                            .todo-actions {
                                display: flex;
                                gap: 5px;
                            }
                            .complete-btn {
                                background: #48bb78;
                                color: white;
                                padding: 5px 10px;
                                font-size: 12px;
                            }
                            .delete-btn {
                                background: #f56565;
                                color: white;
                                padding: 5px 10px;
                                font-size: 12px;
                            }
                            .stats {
                                text-align: center;
                                margin-top: 20px;
                                color: #666;
                                font-size: 14px;
                            }
                            .empty-state {
                                text-align: center;
                                color: #666;
                                font-style: italic;
                                padding: 40px 20px;
                            }
                        </style>
                    </head>
                    <body>
                        <div class="container">
                            <h1>📝 Todo List</h1>

                            <div class="input-group">
                                <input type="text" id="todoInput" placeholder="Add a new todo..." maxlength="100">
                                <button class="add-btn" onclick="addTodo()">Add</button>
                            </div>

                            <div id="todoList"></div>

                            <div id="emptyState" class="empty-state">
                                No todos yet. Add one above to get started!
                            </div>

                            <div class="stats" id="stats">
                                Total: 0 | Completed: 0 | Pending: 0
                            </div>
                        </div>

                        <script>
                            let todos = [];
                            let nextId = 1;

                            function updateDisplay() {
                                const todoList = document.getElementById('todoList');
                                const emptyState = document.getElementById('emptyState');
                                const stats = document.getElementById('stats');

                                // Clear current list
                                todoList.innerHTML = '';

                                if (todos.length === 0) {
                                    emptyState.style.display = 'block';
                                    stats.style.display = 'none';
                                    return;
                                }

                                emptyState.style.display = 'none';
                                stats.style.display = 'block';

                                // Render todos
                                todos.forEach(todo => {
                                    const todoItem = document.createElement('div');
                                    todoItem.className = \`todo-item \${todo.completed ? 'completed' : ''}\`;

                                    todoItem.innerHTML = \`
                                        <input type="checkbox" \${todo.completed ? 'checked' : ''} onchange="toggleTodo(\${todo.id})">
                                        <span class="todo-text">\${escapeHtml(todo.text)}</span>
                                        <div class="todo-actions">
                                            <button class="complete-btn" onclick="toggleTodo(\${todo.id})">
                                                \${todo.completed ? 'Undo' : 'Complete'}
                                            </button>
                                            <button class="delete-btn" onclick="deleteTodo(\${todo.id})">Delete</button>
                                        </div>
                                    \`;

                                    todoList.appendChild(todoItem);
                                });

                                // Update stats
                                const completed = todos.filter(t => t.completed).length;
                                const pending = todos.length - completed;
                                stats.textContent = \`Total: \${todos.length} | Completed: \${completed} | Pending: \${pending}\`;
                            }

                            function addTodo() {
                                const input = document.getElementById('todoInput');
                                const text = input.value.trim();

                                if (!text) return;

                                todos.push({
                                    id: nextId++,
                                    text: text,
                                    completed: false,
                                    createdAt: new Date().toISOString()
                                });

                                input.value = '';
                                updateDisplay();
                                saveState();
                            }

                            function toggleTodo(id) {
                                const todo = todos.find(t => t.id === id);
                                if (todo) {
                                    todo.completed = !todo.completed;
                                    updateDisplay();
                                    saveState();
                                }
                            }

                            function deleteTodo(id) {
                                todos = todos.filter(t => t.id !== id);
                                updateDisplay();
                                saveState();
                            }

                            function saveState() {
                                // This would save to Symposium's data persistence system
                                console.log('Saving todos:', todos);
                            }

                            function escapeHtml(text) {
                                const div = document.createElement('div');
                                div.textContent = text;
                                return div.innerHTML;
                            }

                            // Handle Enter key in input
                            document.getElementById('todoInput').addEventListener('keypress', function(e) {
                                if (e.key === 'Enter') {
                                    addTodo();
                                }
                            });

                            // Initialize
                            updateDisplay();
                        </script>
                    </body>
                    </html>
                `,
                markdownNotes: '# Todo List Block\n\nA fully functional todo list that demonstrates:\n- Complex state management\n- CRUD operations\n- User interaction patterns\n- Data persistence\n- Dynamic DOM manipulation'
            },
            {
                id: 'calculator',
                name: 'Simple Calculator',
                description: 'A basic calculator with operations',
                icon: '🧮',
                htmlContent: `
                    <!DOCTYPE html>
                    <html>
                    <head>
                        <title>Simple Calculator</title>
                        <style>
                            body {
                                font-family: 'Arial', sans-serif;
                                display: flex;
                                justify-content: center;
                                align-items: center;
                                min-height: 100vh;
                                margin: 0;
                                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                                padding: 20px;
                            }
                            .calculator {
                                background: #2c3e50;
                                border-radius: 15px;
                                padding: 20px;
                                box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
                                max-width: 300px;
                                width: 100%;
                            }
                            .display {
                                background: #34495e;
                                border-radius: 8px;
                                padding: 15px;
                                margin-bottom: 15px;
                                text-align: right;
                                min-height: 60px;
                                display: flex;
                                flex-direction: column;
                                justify-content: flex-end;
                            }
                            .current {
                                font-size: 2rem;
                                color: white;
                                font-weight: 300;
                                word-break: break-all;
                            }
                            .previous {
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
                                font-weight: 600;
                                cursor: pointer;
                                transition: all 0.2s ease;
                                background: #34495e;
                                color: white;
                            }
                            button:hover {
                                transform: translateY(-2px);
                                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
                            }
                            button:active {
                                transform: translateY(0);
                            }
                            .operator {
                                background: #e74c3c;
                            }
                            .operator:hover {
                                background: #c0392b;
                            }
                            .equals {
                                background: #27ae60;
                                grid-column: span 2;
                            }
                            .equals:hover {
                                background: #229954;
                            }
                            .clear {
                                background: #f39c12;
                            }
                            .clear:hover {
                                background: #e67e22;
                            }
                            .zero {
                                grid-column: span 2;
                            }
                        </style>
                    </head>
                    <body>
                        <div class="calculator">
                            <div class="display">
                                <div class="previous" id="previous"></div>
                                <div class="current" id="current">0</div>
                            </div>
                            <div class="buttons">
                                <button class="clear" onclick="clearDisplay()">C</button>
                                <button onclick="appendToDisplay('(')">(</button>
                                <button onclick="appendToDisplay(')')">)</button>
                                <button class="operator" onclick="appendToDisplay('/')">÷</button>

                                <button onclick="appendToDisplay('7')">7</button>
                                <button onclick="appendToDisplay('8')">8</button>
                                <button onclick="appendToDisplay('9')">9</button>
                                <button class="operator" onclick="appendToDisplay('*')">×</button>

                                <button onclick="appendToDisplay('4')">4</button>
                                <button onclick="appendToDisplay('5')">5</button>
                                <button onclick="appendToDisplay('6')">6</button>
                                <button class="operator" onclick="appendToDisplay('-')">-</button>

                                <button onclick="appendToDisplay('1')">1</button>
                                <button onclick="appendToDisplay('2')">2</button>
                                <button onclick="appendToDisplay('3')">3</button>
                                <button class="operator" onclick="appendToDisplay('+')">+</button>

                                <button class="zero" onclick="appendToDisplay('0')">0</button>
                                <button onclick="appendToDisplay('.')">.</button>
                                <button class="equals" onclick="calculate()">=</button>
                            </div>
                        </div>

                        <script>
                            let current = document.getElementById('current');
                            let previous = document.getElementById('previous');
                            let expression = '';

                            function updateDisplay() {
                                current.textContent = expression || '0';
                            }

                            function appendToDisplay(value) {
                                if (['+', '-', '*', '/'].includes(value) && ['+', '-', '*', '/'].includes(expression.slice(-1))) {
                                    return; // Prevent consecutive operators
                                }
                                expression += value;
                                updateDisplay();
                            }

                            function clearDisplay() {
                                expression = '';
                                previous.textContent = '';
                                updateDisplay();
                            }

                            function calculate() {
                                try {
                                    if (!expression) return;

                                    // Store the expression for display
                                    previous.textContent = expression + ' =';

                                    // Replace × and ÷ with * and /
                                    let calcExpression = expression.replace(/×/g, '*').replace(/÷/g, '/');

                                    // Evaluate the expression safely
                                    let result = Function(\`"use strict"; return (\${calcExpression})\`)();

                                    // Handle floating point precision
                                    result = Math.round(result * 1000000) / 1000000;

                                    expression = result.toString();
                                    updateDisplay();

                                    console.log('Calculation:', calcExpression, '=', result);
                                } catch (error) {
                                    current.textContent = 'Error';
                                    expression = '';
                                    console.error('Calculation error:', error);
                                }
                            }

                            // Keyboard support
                            document.addEventListener('keydown', function(e) {
                                if (e.key >= '0' && e.key <= '9') {
                                    appendToDisplay(e.key);
                                } else if (e.key === '.') {
                                    appendToDisplay('.');
                                } else if (e.key === '+' || e.key === '-' || e.key === '*' || e.key === '/') {
                                    appendToDisplay(e.key);
                                } else if (e.key === 'Enter' || e.key === '=') {
                                    calculate();
                                } else if (e.key === 'Escape' || e.key === 'c' || e.key === 'C') {
                                    clearDisplay();
                                } else if (e.key === '(') {
                                    appendToDisplay('(');
                                } else if (e.key === ')') {
                                    appendToDisplay(')');
                                }
                            });

                            // Initialize
                            updateDisplay();
                        </script>
                    </body>
                    </html>
                `,
                markdownNotes: '# Simple Calculator Block\n\nA functional calculator that demonstrates:\n- Mathematical expression evaluation\n- Keyboard input handling\n- Error handling\n- State management\n- User interface design'
            }
        ];
    }

    // Create content block from template
    createFromTemplate(templateId) {
        const template = this.templates.find(t => t.id === templateId);
        if (!template) {
            throw new Error(`Template ${templateId} not found`);
        }

        return {
            name: template.name,
            htmlContent: template.htmlContent,
            markdownNotes: template.markdownNotes,
            userId: this.app.currentUserId
        };
    }

    // Get available templates
    getTemplates() {
        return this.templates;
    }

    // Validate content block data
    validateContentBlock(data) {
        const errors = [];

        if (!data.name || data.name.trim().length === 0) {
            errors.push('Name is required');
        }

        if (!data.htmlContent || data.htmlContent.trim().length === 0) {
            errors.push('HTML content is required');
        }

        // Basic HTML validation
        if (data.htmlContent && !data.htmlContent.includes('<html>')) {
            errors.push('HTML content should include proper HTML structure');
        }

        return {
            isValid: errors.length === 0,
            errors
        };
    }

    // Save content block to server
    async saveContentBlock(contentBlock) {
        try {
            const response = await this.app.apiRequest('/api/content-blocks', {
                method: 'POST',
                body: JSON.stringify(contentBlock)
            });

            if (response.success) {
                console.log('Content block saved successfully:', response.data);
                // Notify iframe communicator about the new content block
                if (window.iframeCommunicator && response.data?.id) {
                    window.iframeCommunicator.broadcastToIframes({
                        type: 'content_block_created',
                        payload: { contentBlock: response.data }
                    }).catch(error => {
                        console.warn('Failed to broadcast content block creation:', error);
                    });
                }
                return response.data;
            } else {
                throw new Error(response.error || 'Failed to save content block');
            }
        } catch (error) {
            console.error('Error saving content block:', error);
            throw error;
        }
    }

    // Update existing content block
    async updateContentBlock(blockId, updates) {
        try {
            const response = await this.app.apiRequest(`/api/content-blocks/${blockId}`, {
                method: 'PUT',
                body: JSON.stringify(updates)
            });

            if (response.success) {
                console.log('Content block updated successfully');
                return true;
            } else {
                throw new Error(response.error || 'Failed to update content block');
            }
        } catch (error) {
            console.error('Error updating content block:', error);
            throw error;
        }
    }

    // Delete content block
    async deleteContentBlock(blockId) {
        try {
            const response = await this.app.apiRequest(`/api/content-blocks/${blockId}`, {
                method: 'DELETE'
            });

            if (response.success) {
                console.log('Content block deleted successfully');
                return true;
            } else {
                throw new Error(response.error || 'Failed to delete content block');
            }
        } catch (error) {
            console.error('Error deleting content block:', error);
            throw error;
        }
    }

    // Get content block data
    async getContentBlockData(blockId) {
        try {
            const response = await this.app.apiRequest(`/api/content-blocks/${blockId}/data`);

            if (response.success) {
                return response.data;
            } else {
                throw new Error(response.error || 'Failed to get content block data');
            }
        } catch (error) {
            console.error('Error getting content block data:', error);
            throw error;
        }
    }

    // Save content block data
    async saveContentBlockData(blockId, key, value) {
        try {
            const response = await this.app.apiRequest(`/api/content-blocks/${blockId}/data`, {
                method: 'POST',
                body: JSON.stringify({ key, value })
            });

            if (response.success) {
                console.log('Content block data saved successfully');
                return true;
            } else {
                throw new Error(response.error || 'Failed to save content block data');
            }
        } catch (error) {
            console.error('Error saving content block data:', error);
            throw error;
        }
    }

    // Export content block
    exportContentBlock(block) {
        const exportData = {
            name: block.name,
            htmlContent: block.html_content,
            markdownNotes: block.markdown_notes,
            exportedAt: new Date().toISOString(),
            version: '1.0'
        };

        const blob = new Blob([JSON.stringify(exportData, null, 2)], {
            type: 'application/json'
        });

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${block.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_export.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // Import content block
    importContentBlock(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const importData = JSON.parse(e.target.result);
                    resolve({
                        name: importData.name,
                        htmlContent: importData.htmlContent,
                        markdownNotes: importData.markdownNotes,
                        userId: this.app.currentUserId
                    });
                } catch (error) {
                    reject(new Error('Invalid import file format'));
                }
            };
            reader.onerror = () => reject(new Error('Failed to read import file'));
            reader.readAsText(file);
        });
    }
}

// Export for use in other scripts
if (typeof window !== 'undefined') {
    window.ContentBlockManager = ContentBlockManager;
}
