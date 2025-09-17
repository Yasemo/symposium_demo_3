# Symposium Content Block Developer Guide

## Overview

Symposium uses a stateless, cloud-native architecture where content blocks are rendered server-side using ephemeral workers. This guide will help you create content blocks that work seamlessly with the Symposium platform.

## SymposiumAPI Reference

The `SymposiumAPI` is automatically injected into every content block and provides methods for data persistence and communication.

### Core Methods

#### `saveData(key, value)`
Saves data to persistent storage.

```javascript
// Save simple values
await SymposiumAPI.saveData('counter', 42);
await SymposiumAPI.saveData('username', 'john_doe');

// Save complex objects
await SymposiumAPI.saveData('settings', {
    theme: 'dark',
    notifications: true,
    language: 'en'
});

// Save arrays
await SymposiumAPI.saveData('todos', [
    { id: 1, text: 'Learn Symposium', completed: false },
    { id: 2, text: 'Build awesome content', completed: true }
]);
```

**Parameters:**
- `key` (string): Unique identifier for the data
- `value` (any): Data to save (objects, arrays, primitives)

**Returns:** Promise that resolves when data is saved

#### `loadData(key)`
Loads data from persistent storage.

```javascript
// Load and use data
const counter = await SymposiumAPI.loadData('counter');
if (counter !== null) {
    document.getElementById('counter').textContent = counter;
}

// Load complex objects
const settings = await SymposiumAPI.loadData('settings');
if (settings) {
    applyTheme(settings.theme);
    toggleNotifications(settings.notifications);
}

// Load arrays
const todos = await SymposiumAPI.loadData('todos');
if (Array.isArray(todos)) {
    renderTodos(todos);
} else {
    // Handle case where no data exists yet
    renderTodos([]);
}
```

**Parameters:**
- `key` (string): Unique identifier for the data

**Returns:** Promise that resolves to the saved data, or `null` if no data exists

### Error Handling

Always wrap API calls in try-catch blocks:

```javascript
async function saveUserData() {
    try {
        await SymposiumAPI.saveData('user_preferences', preferences);
        showMessage('Settings saved successfully!', 'success');
    } catch (error) {
        console.error('Failed to save:', error);
        showMessage('Failed to save settings', 'error');
    }
}

async function loadUserData() {
    try {
        const data = await SymposiumAPI.loadData('user_preferences');
        return data || getDefaultPreferences();
    } catch (error) {
        console.error('Failed to load:', error);
        return getDefaultPreferences();
    }
}
```

## Content Block Structure

### Basic HTML Template

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>My Content Block</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            padding: 20px;
            margin: 0;
        }
        /* Your styles here */
    </style>
</head>
<body>
    <div class="container">
        <!-- Your content here -->
    </div>

    <script>
        // Your JavaScript here
        // SymposiumAPI is automatically available
    </script>
</body>
</html>
```

### Initialization Pattern

```javascript
// Wait for DOM to be ready
document.addEventListener('DOMContentLoaded', async () => {
    await initializeContentBlock();
});

async function initializeContentBlock() {
    try {
        // Load saved data
        const savedData = await SymposiumAPI.loadData('app_state');
        
        // Initialize with saved data or defaults
        if (savedData) {
            restoreState(savedData);
        } else {
            initializeDefaults();
        }
        
        // Set up event listeners
        setupEventListeners();
        
        console.log('Content block initialized successfully');
    } catch (error) {
        console.error('Initialization failed:', error);
        showError('Failed to initialize content block');
    }
}
```

## Common Patterns

### 1. Counter with Persistence

```javascript
let counter = 0;

async function loadCounter() {
    try {
        const saved = await SymposiumAPI.loadData('counter');
        counter = saved || 0;
        updateDisplay();
    } catch (error) {
        console.error('Failed to load counter:', error);
        counter = 0;
        updateDisplay();
    }
}

async function saveCounter() {
    try {
        await SymposiumAPI.saveData('counter', counter);
    } catch (error) {
        console.error('Failed to save counter:', error);
    }
}

function increment() {
    counter++;
    updateDisplay();
    saveCounter();
}

function updateDisplay() {
    document.getElementById('counter').textContent = counter;
}

// Initialize
loadCounter();
```

### 2. Todo List with Array Handling

```javascript
let todos = [];

async function loadTodos() {
    try {
        const saved = await SymposiumAPI.loadData('todos');
        todos = Array.isArray(saved) ? saved : [];
        renderTodos();
    } catch (error) {
        console.error('Failed to load todos:', error);
        todos = [];
        renderTodos();
    }
}

async function saveTodos() {
    try {
        await SymposiumAPI.saveData('todos', todos);
    } catch (error) {
        console.error('Failed to save todos:', error);
    }
}

function addTodo(text) {
    const todo = {
        id: Date.now(),
        text: text,
        completed: false,
        createdAt: new Date().toISOString()
    };
    
    todos.push(todo);
    renderTodos();
    saveTodos();
}

function toggleTodo(id) {
    const todo = todos.find(t => t.id === id);
    if (todo) {
        todo.completed = !todo.completed;
        renderTodos();
        saveTodos();
    }
}

function renderTodos() {
    const container = document.getElementById('todos');
    container.innerHTML = todos.map(todo => `
        <div class="todo ${todo.completed ? 'completed' : ''}">
            <input type="checkbox" 
                   ${todo.completed ? 'checked' : ''} 
                   onchange="toggleTodo(${todo.id})">
            <span>${escapeHtml(todo.text)}</span>
        </div>
    `).join('');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Initialize
loadTodos();
```

### 3. Settings/Configuration

```javascript
const defaultSettings = {
    theme: 'light',
    fontSize: 14,
    autoSave: true,
    notifications: true
};

let settings = { ...defaultSettings };

async function loadSettings() {
    try {
        const saved = await SymposiumAPI.loadData('settings');
        settings = { ...defaultSettings, ...saved };
        applySettings();
    } catch (error) {
        console.error('Failed to load settings:', error);
        settings = { ...defaultSettings };
        applySettings();
    }
}

async function saveSettings() {
    try {
        await SymposiumAPI.saveData('settings', settings);
    } catch (error) {
        console.error('Failed to save settings:', error);
    }
}

function updateSetting(key, value) {
    settings[key] = value;
    applySettings();
    saveSettings();
}

function applySettings() {
    document.body.className = `theme-${settings.theme}`;
    document.body.style.fontSize = `${settings.fontSize}px`;
    // Apply other settings...
}

// Initialize
loadSettings();
```

## Best Practices

### 1. Always Handle Null/Undefined Data

```javascript
// Good
const data = await SymposiumAPI.loadData('myData');
const items = Array.isArray(data) ? data : [];

// Bad
const data = await SymposiumAPI.loadData('myData');
data.forEach(item => { /* This will crash if data is null */ });
```

### 2. Provide Loading States

```javascript
async function loadData() {
    showLoading(true);
    try {
        const data = await SymposiumAPI.loadData('myData');
        processData(data);
    } catch (error) {
        showError('Failed to load data');
    } finally {
        showLoading(false);
    }
}

function showLoading(isLoading) {
    const loader = document.getElementById('loader');
    const content = document.getElementById('content');
    
    if (isLoading) {
        loader.style.display = 'block';
        content.style.display = 'none';
    } else {
        loader.style.display = 'none';
        content.style.display = 'block';
    }
}
```

### 3. Debounce Frequent Saves

```javascript
let saveTimeout;

function debouncedSave(data) {
    clearTimeout(saveTimeout);
    saveTimeout = setTimeout(async () => {
        try {
            await SymposiumAPI.saveData('myData', data);
        } catch (error) {
            console.error('Save failed:', error);
        }
    }, 500); // Save 500ms after last change
}

// Use when user types or makes frequent changes
function onInputChange(value) {
    updateUI(value);
    debouncedSave(getCurrentState());
}
```

### 4. Validate Data Before Saving

```javascript
function validateTodo(todo) {
    return todo && 
           typeof todo.text === 'string' && 
           todo.text.trim().length > 0 &&
           typeof todo.completed === 'boolean';
}

async function saveTodos(todos) {
    // Validate all todos before saving
    const validTodos = todos.filter(validateTodo);
    
    if (validTodos.length !== todos.length) {
        console.warn('Some todos were invalid and removed');
    }
    
    await SymposiumAPI.saveData('todos', validTodos);
}
```

## Troubleshooting

### Common Issues

#### 1. "todos.forEach is not a function"
**Cause:** Loaded data is null or not an array
**Solution:** Always check data type before using array methods

```javascript
// Wrong
const todos = await SymposiumAPI.loadData('todos');
todos.forEach(todo => renderTodo(todo)); // Crashes if todos is null

// Right
const todos = await SymposiumAPI.loadData('todos');
if (Array.isArray(todos)) {
    todos.forEach(todo => renderTodo(todo));
} else {
    console.log('No todos found, starting with empty list');
    renderTodos([]);
}
```

#### 2. Data Not Persisting
**Cause:** Not awaiting save operations or errors in save
**Solution:** Always await saves and handle errors

```javascript
// Wrong
SymposiumAPI.saveData('data', value); // Not awaited

// Right
try {
    await SymposiumAPI.saveData('data', value);
    console.log('Data saved successfully');
} catch (error) {
    console.error('Save failed:', error);
    showError('Failed to save data');
}
```

#### 3. "Cannot read properties of undefined"
**Cause:** Accessing properties on null/undefined data
**Solution:** Use optional chaining or null checks

```javascript
// Wrong
const name = user.profile.name; // Crashes if user or profile is null

// Right
const name = user?.profile?.name || 'Unknown';
// Or
const name = (user && user.profile) ? user.profile.name : 'Unknown';
```

#### 4. Content Block Not Loading
**Cause:** JavaScript errors preventing initialization
**Solution:** Check browser console for errors and add error handling

```javascript
window.addEventListener('error', (event) => {
    console.error('Global error:', event.error);
    showError('Something went wrong. Please refresh the page.');
});

window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
    showError('Failed to load data. Please try again.');
});
```

## Template Examples

### Basic Counter Template

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Counter</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            padding: 20px;
            text-align: center;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            min-height: 100vh;
            margin: 0;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .container {
            background: rgba(255, 255, 255, 0.1);
            padding: 30px;
            border-radius: 10px;
            backdrop-filter: blur(10px);
        }
        .counter {
            font-size: 3em;
            margin: 20px 0;
            font-weight: bold;
        }
        button {
            background: rgba(255, 255, 255, 0.2);
            color: white;
            border: 1px solid rgba(255, 255, 255, 0.3);
            padding: 10px 20px;
            border-radius: 5px;
            cursor: pointer;
            margin: 5px;
            font-size: 16px;
        }
        button:hover {
            background: rgba(255, 255, 255, 0.3);
        }
        .status {
            margin: 10px 0;
            padding: 10px;
            border-radius: 5px;
            font-size: 14px;
        }
        .status.success { background: rgba(34, 197, 94, 0.8); }
        .status.error { background: rgba(239, 68, 68, 0.8); }
    </style>
</head>
<body>
    <div class="container">
        <h1>🔢 Counter</h1>
        <div class="counter" id="counter">0</div>
        <div>
            <button onclick="decrement()">-</button>
            <button onclick="reset()">Reset</button>
            <button onclick="increment()">+</button>
        </div>
        <div id="status" class="status" style="display: none;"></div>
    </div>

    <script>
        let counter = 0;

        async function loadCounter() {
            try {
                const saved = await SymposiumAPI.loadData('counter');
                counter = (typeof saved === 'number') ? saved : 0;
                updateDisplay();
                showStatus('Counter loaded successfully', 'success');
            } catch (error) {
                console.error('Failed to load counter:', error);
                counter = 0;
                updateDisplay();
                showStatus('Failed to load saved counter', 'error');
            }
        }

        async function saveCounter() {
            try {
                await SymposiumAPI.saveData('counter', counter);
                showStatus('Counter saved!', 'success');
            } catch (error) {
                console.error('Failed to save counter:', error);
                showStatus('Failed to save counter', 'error');
            }
        }

        function increment() {
            counter++;
            updateDisplay();
            saveCounter();
        }

        function decrement() {
            counter--;
            updateDisplay();
            saveCounter();
        }

        function reset() {
            counter = 0;
            updateDisplay();
            saveCounter();
        }

        function updateDisplay() {
            document.getElementById('counter').textContent = counter;
        }

        function showStatus(message, type) {
            const status = document.getElementById('status');
            status.textContent = message;
            status.className = `status ${type}`;
            status.style.display = 'block';
            
            setTimeout(() => {
                status.style.display = 'none';
            }, 3000);
        }

        // Initialize when page loads
        document.addEventListener('DOMContentLoaded', loadCounter);
    </script>
</body>
</html>
```

### Todo List Template

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Todo List</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            padding: 20px;
            background: #f5f5f5;
            margin: 0;
        }
        .container {
            max-width: 600px;
            margin: 0 auto;
            background: white;
            padding: 30px;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .add-todo {
            display: flex;
            margin-bottom: 20px;
        }
        .add-todo input {
            flex: 1;
            padding: 10px;
            border: 1px solid #ddd;
            border-radius: 5px 0 0 5px;
            font-size: 16px;
        }
        .add-todo button {
            padding: 10px 20px;
            background: #007bff;
            color: white;
            border: none;
            border-radius: 0 5px 5px 0;
            cursor: pointer;
        }
        .todo {
            display: flex;
            align-items: center;
            padding: 10px;
            border-bottom: 1px solid #eee;
        }
        .todo.completed {
            opacity: 0.6;
            text-decoration: line-through;
        }
        .todo input[type="checkbox"] {
            margin-right: 10px;
        }
        .todo-text {
            flex: 1;
        }
        .delete-btn {
            background: #dc3545;
            color: white;
            border: none;
            padding: 5px 10px;
            border-radius: 3px;
            cursor: pointer;
            font-size: 12px;
        }
        .status {
            padding: 10px;
            margin: 10px 0;
            border-radius: 5px;
            text-align: center;
        }
        .status.success { background: #d4edda; color: #155724; }
        .status.error { background: #f8d7da; color: #721c24; }
    </style>
</head>
<body>
    <div class="container">
        <h1>📝 Todo List</h1>
        
        <div class="add-todo">
            <input type="text" id="todoInput" placeholder="Add a new todo..." onkeypress="handleKeyPress(event)">
            <button onclick="addTodo()">Add</button>
        </div>
        
        <div id="status" class="status" style="display: none;"></div>
        
        <div id="todos"></div>
    </div>

    <script>
        let todos = [];

        async function loadTodos() {
            try {
                const saved = await SymposiumAPI.loadData('todos');
                todos = Array.isArray(saved) ? saved : [];
                renderTodos();
                showStatus(`Loaded ${todos.length} todos`, 'success');
            } catch (error) {
                console.error('Failed to load todos:', error);
                todos = [];
                renderTodos();
                showStatus('Failed to load todos', 'error');
            }
        }

        async function saveTodos() {
            try {
                await SymposiumAPI.saveData('todos', todos);
                showStatus('Todos saved!', 'success');
            } catch (error) {
                console.error('Failed to save todos:', error);
                showStatus('Failed to save todos', 'error');
            }
        }

        function addTodo() {
            const input = document.getElementById('todoInput');
            const text = input.value.trim();
            
            if (!text) return;
            
            const todo = {
                id: Date.now(),
                text: text,
                completed: false,
                createdAt: new Date().toISOString()
            };
            
            todos.push(todo);
            input.value = '';
            renderTodos();
            saveTodos();
        }

        function toggleTodo(id) {
            const todo = todos.find(t => t.id === id);
            if (todo) {
                todo.completed = !todo.completed;
                renderTodos();
                saveTodos();
            }
        }

        function deleteTodo(id) {
            todos = todos.filter(t => t.id !== id);
            renderTodos();
            saveTodos();
        }

        function renderTodos() {
            const container = document.getElementById('todos');
            
            if (todos.length === 0) {
                container.innerHTML = '<p style="text-align: center; color: #666;">No todos yet. Add one above!</p>';
                return;
            }
            
            container.innerHTML = todos.map(todo => `
                <div class="todo ${todo.completed ? 'completed' : ''}">
                    <input type="checkbox" 
                           ${todo.completed ? 'checked' : ''} 
                           onchange="toggleTodo(${todo.id})">
                    <span class="todo-text">${escapeHtml(todo.text)}</span>
                    <button class="delete-btn" onclick="deleteTodo(${todo.id})">Delete</button>
                </div>
            `).join('');
        }

        function handleKeyPress(event) {
            if (event.key === 'Enter') {
                addTodo();
            }
        }

        function escapeHtml(text) {
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        }

        function showStatus(message, type) {
            const status = document.getElementById('status');
            status.textContent = message;
            status.className = `status ${type}`;
            status.style.display = 'block';
            
            setTimeout(() => {
                status.style.display = 'none';
            }, 3000);
        }

        // Initialize when page loads
        document.addEventListener('DOMContentLoaded', loadTodos);
    </script>
</body>
</html>
```

## Summary

This guide provides everything you need to create robust, persistent content blocks for Symposium. Remember:

1. **Always handle null/undefined data** from `loadData()`
2. **Use try-catch blocks** around all API calls
3. **Provide user feedback** for loading and error states
4. **Validate data** before saving
5. **Test thoroughly** with different data states

For more examples and advanced patterns, check the `/docs/demo-scenarios.md` file.
