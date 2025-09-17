// Symposium Demo - Main Application Script

class SymposiumApp {
    constructor() {
        this.contentBlocks = [];
        this.currentUserId = 'demo-user';
        this.isLoading = false;
        this.connectionStatus = 'connecting';

        this.initializeElements();
        this.bindEvents();
        this.initializeApp();
    }

    // Initialize DOM elements
    initializeElements() {
        this.elements = {
            // Main UI elements
            loadingState: document.getElementById('loadingState'),
            errorState: document.getElementById('errorState'),
            emptyState: document.getElementById('emptyState'),
            contentBlocksGrid: document.getElementById('contentBlocksGrid'),

            // Buttons
            createBlockBtn: document.getElementById('createBlockBtn'),
            refreshBtn: document.getElementById('refreshBtn'),
            retryBtn: document.getElementById('retryBtn'),
            createFirstBlockBtn: document.getElementById('createFirstBlockBtn'),

            // Status elements
            statusText: document.getElementById('statusText'),
            blockCount: document.getElementById('blockCount'),
            connectionIndicator: document.getElementById('connectionIndicator'),
            connectionText: document.getElementById('connectionText'),
            errorMessage: document.getElementById('errorMessage'),

            // Modal container
            modalContainer: document.getElementById('modalContainer')
        };
    }

    // Bind event listeners
    bindEvents() {
        // Button events
        this.elements.createBlockBtn?.addEventListener('click', () => this.showCreateBlockModal());
        this.elements.refreshBtn?.addEventListener('click', () => this.loadContentBlocks());
        this.elements.retryBtn?.addEventListener('click', () => this.loadContentBlocks());
        this.elements.createFirstBlockBtn?.addEventListener('click', () => this.showCreateBlockModal());

        // Keyboard events
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeModal();
            }
        });

        // Window events
        window.addEventListener('online', () => this.updateConnectionStatus(true));
        window.addEventListener('offline', () => this.updateConnectionStatus(false));
    }

    // Initialize the application
    async initializeApp() {
        console.log('Initializing Symposium Demo App...');
        this.updateStatus('Initializing...');
        this.updateConnectionStatus(navigator.onLine);

        // Ensure iframe communicator is initialized
        if (!window.iframeCommunicator) {
            console.log('Initializing iframe communicator...');
            try {
                window.iframeCommunicator = new IframeCommunicator();
                console.log('✅ Iframe communicator initialized successfully');
            } catch (error) {
                console.error('❌ Failed to initialize iframe communicator:', error);
                // Create a basic fallback communicator
                window.iframeCommunicator = {
                    registerHandler: () => {},
                    sendToIframe: () => Promise.resolve()
                };
                console.log('⚠️ Using fallback iframe communicator');
            }
        }

        try {
            await this.loadContentBlocks();
            this.updateStatus('Ready');
        } catch (error) {
            console.error('Failed to initialize app:', error);
            this.showError('Failed to initialize application');
        }
    }

    // Load content blocks from API
    async loadContentBlocks() {
        if (this.isLoading) {
            console.log('Already loading content blocks, skipping...');
            return;
        }

        console.log('🔄 Starting to load content blocks...');
        this.isLoading = true;
        this.showLoadingState();

        try {
            console.log('📡 Making API request to /api/content-blocks');
            const response = await this.apiRequest('/api/content-blocks', {
                method: 'GET'
            });

            console.log('📦 API Response received:', response);

            if (response && response.success) {
                console.log('✅ API response successful, processing data...');
                this.contentBlocks = Array.isArray(response.data) ? response.data : [];
                console.log(`📊 Found ${this.contentBlocks.length} content blocks:`, this.contentBlocks);

                console.log('🎨 Rendering content blocks...');
                this.renderContentBlocks();
                this.updateBlockCount();

                console.log(`✅ Successfully loaded and rendered ${this.contentBlocks.length} content blocks`);
                this.updateStatus('Content blocks loaded successfully');
            } else {
                console.error('❌ API response unsuccessful:', response);
                throw new Error(response?.error || 'API returned unsuccessful response');
            }
        } catch (error) {
            console.error('💥 Error loading content blocks:', error);
            console.error('Error details:', {
                message: error.message,
                stack: error.stack,
                name: error.name
            });

            // Try to provide more specific error messages
            let errorMessage = 'Failed to load content blocks';
            if (error.message.includes('fetch')) {
                errorMessage = 'Network error: Cannot connect to server';
            } else if (error.message.includes('JSON')) {
                errorMessage = 'Server response error: Invalid JSON response';
            } else if (error.message) {
                errorMessage = `Server error: ${error.message}`;
            }

            this.showError(errorMessage);
        } finally {
            console.log('🏁 Finishing content block loading process');
            this.isLoading = false;

            // Ensure loading state is cleared
            setTimeout(() => {
                this.hideLoadingState();
                console.log('✅ Loading state cleared');
            }, 100);
        }
    }

    // Render content blocks grid
    renderContentBlocks() {
        try {
            console.log('🎨 Starting to render content blocks...');
            const grid = this.elements.contentBlocksGrid;
            if (!grid) {
                console.error('❌ Content blocks grid element not found');
                return;
            }

            // Clear existing content
            grid.innerHTML = '';
            console.log('🧹 Cleared existing content from grid');

            if (!Array.isArray(this.contentBlocks)) {
                console.error('❌ Content blocks is not an array:', this.contentBlocks);
                throw new Error('Content blocks data is not in expected format');
            }

            if (this.contentBlocks.length === 0) {
                console.log('📭 No content blocks to display, showing empty state');
                this.showEmptyState();
                return;
            }

            console.log(`📊 Rendering ${this.contentBlocks.length} content blocks`);
            this.hideEmptyState();
            this.hideErrorState();

            // Create content block cards
            let renderedCount = 0;
            this.contentBlocks.forEach((block, index) => {
                try {
                    console.log(`🎴 Creating card for block ${index + 1}:`, block.name || 'Unnamed');
                    const card = this.createContentBlockCard(block);
                    if (card) {
                        grid.appendChild(card);
                        renderedCount++;
                        console.log(`✅ Card ${index + 1} rendered successfully`);
                    } else {
                        console.warn(`⚠️ Card ${index + 1} creation returned null`);
                    }
                } catch (cardError) {
                    console.error(`💥 Error creating card for block ${index + 1}:`, cardError);
                    // Continue with other cards
                }
            });

            console.log(`✅ Successfully rendered ${renderedCount} out of ${this.contentBlocks.length} content blocks`);

        } catch (error) {
            console.error('💥 Error in renderContentBlocks:', error);
            console.error('Error details:', {
                message: error.message,
                stack: error.stack,
                contentBlocks: this.contentBlocks
            });

            // Show error state instead of leaving loading
            this.showError(`Failed to render content blocks: ${error.message}`);
        }
    }

    // Create a content block card element
    createContentBlockCard(block) {
        console.log('Creating card for block:', block);

        // Validate block data
        if (!block || typeof block !== 'object') {
            console.error('Invalid block data provided to createContentBlockCard:', block);
            return null;
        }

        if (!block.id) {
            console.error('Block missing ID:', block);
            return null;
        }

        const card = document.createElement('div');
        card.className = 'content-block-card';
        card.setAttribute('data-block-id', block.id);

        const lastModified = new Date(block.updated_at).toLocaleDateString();
        const previewText = block.html_content ?
            'Interactive content available' :
            'No content yet';

        // Use proper string interpolation to avoid undefined values
        const blockId = block.id;
        const blockName = this.escapeHtml(block.name || 'Unnamed Block');

        card.innerHTML = `
            <div class="content-block-header">
                <h3 class="content-block-title">${blockName}</h3>
                <div class="content-block-meta">
                    <span>Last modified: ${lastModified}</span>
                    <span>ID: ${blockId}</span>
                </div>
            </div>
            <div class="content-block-preview ${block.html_content ? 'has-content' : ''}">
                <span>${previewText}</span>
            </div>
            <div class="content-block-actions">
                <button class="btn btn-secondary btn-sm" onclick="app.editContentBlock('${blockId}')">
                    Edit
                </button>
                <button class="btn btn-danger btn-sm" onclick="app.confirmDeleteContentBlock('${blockId}', '${blockName.replace(/'/g, "\\'")}')">
                    Delete
                </button>
                <button class="btn btn-primary btn-sm" onclick="app.openContentBlock('${blockId}')">
                    Open
                </button>
            </div>
        `;

        // Add click handler for the card
        card.addEventListener('click', (e) => {
            // Don't trigger if clicking on buttons
            if (e.target.closest('.btn')) return;
            console.log('Card clicked, opening block:', blockId);
            this.openContentBlock(blockId);
        });

        console.log('Successfully created card for block:', blockId);
        return card;
    }

    // Show create block modal
    showCreateBlockModal() {
        const modalHtml = `
            <div class="modal-content create-block-modal">
                <div class="modal-header">
                    <div>
                        <h2 class="modal-title">Create New Content Block</h2>
                        <p class="modal-subtitle">Build an interactive content block</p>
                    </div>
                    <button class="modal-close" onclick="app.closeModal()">&times;</button>
                </div>
                <div class="modal-body">
                    <form class="create-block-form" id="createBlockForm">
                        <div class="form-group">
                            <label class="form-label" for="blockName">Block Name</label>
                            <input
                                type="text"
                                id="blockName"
                                name="name"
                                class="form-input"
                                placeholder="Enter a name for your content block"
                                required
                            >
                        </div>

                        <div class="form-group">
                            <label class="form-label" for="blockContent">HTML Content</label>
                            <textarea
                                id="blockContent"
                                name="htmlContent"
                                class="form-textarea"
                                placeholder="<div>Hello World!</div>"
                                rows="8"
                                required
                            ><!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Counter Demo</title>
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
            max-width: 400px;
            width: 100%;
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
            transition: all 0.3s ease;
        }
        button:hover {
            background: rgba(255, 255, 255, 0.3);
        }
        .status {
            margin: 15px 0;
            padding: 10px;
            border-radius: 5px;
            font-size: 14px;
            min-height: 20px;
        }
        .status.success { background: rgba(34, 197, 94, 0.8); }
        .status.error { background: rgba(239, 68, 68, 0.8); }
        .status.info { background: rgba(59, 130, 246, 0.8); }
    </style>
</head>
<body>
    <div class="container">
        <h1>🔢 Counter Demo</h1>
        <div class="counter" id="counter">0</div>
        <div>
            <button onclick="decrement()">-</button>
            <button onclick="reset()">Reset</button>
            <button onclick="increment()">+</button>
        </div>
        <div id="status" class="status info">Loading...</div>
    </div>

    <script>
        let counter = 0;

        async function loadCounter() {
            try {
                showStatus('Loading saved counter...', 'info');
                
                // First try to get initial state from worker (for initial render)
                let saved = null;
                if (typeof window !== 'undefined' && window.__SYMPOSIUM_INITIAL_STATE__) {
                    saved = window.__SYMPOSIUM_INITIAL_STATE__.counter;
                    console.log('Loaded counter from initial state:', saved);
                }
                
                // If no initial state, try loading via API (for interactions)
                if (saved === null || saved === undefined) {
                    saved = await SymposiumAPI.loadData('counter');
                    console.log('Loaded counter via API:', saved);
                }
                
                // Handle the case where no data exists yet
                counter = (typeof saved === 'number') ? saved : 0;
                updateDisplay();
                showStatus('Counter loaded successfully!', 'success');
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
            status.className = 'status ' + type;
            
            // Auto-hide success messages after 3 seconds
            if (type === 'success') {
                setTimeout(() => {
                    status.textContent = 'Ready';
                    status.className = 'status info';
                }, 3000);
            }
        }

        // Initialize when page loads
        document.addEventListener('DOMContentLoaded', loadCounter);
    </script>
</body>
</html></textarea>
                        </div>

                        <div class="form-group">
                            <label class="form-label" for="blockNotes">Markdown Notes (Optional)</label>
                            <textarea
                                id="blockNotes"
                                name="markdownNotes"
                                class="form-textarea"
                                placeholder="# Notes about this content block"
                                rows="4"
                            ></textarea>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="app.closeModal()">Cancel</button>
                    <button class="btn btn-primary" onclick="app.createContentBlock()">Create Block</button>
                </div>
            </div>
        `;

        this.showModal(modalHtml);
    }

    // Create a new content block
    async createContentBlock() {
        const form = document.getElementById('createBlockForm');
        if (!form) return;

        const formData = new FormData(form);
        const blockData = {
            name: formData.get('name')?.toString().trim(),
            htmlContent: formData.get('htmlContent')?.toString().trim(),
            markdownNotes: formData.get('markdownNotes')?.toString().trim(),
            userId: this.currentUserId
        };

        if (!blockData.name || !blockData.htmlContent) {
            this.showFormError('Please fill in all required fields');
            return;
        }

        try {
            this.updateStatus('Creating content block...');
            const response = await this.apiRequest('/api/content-blocks', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(blockData)
            });

            if (response.success) {
                // Create isolate for the new content block
                try {
                    const isolateResponse = await this.apiRequest('/api/isolates', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            contentBlockId: response.data.id,
                            htmlContent: blockData.htmlContent
                        })
                    });

                    if (isolateResponse.success) {
                        console.log('Isolate created successfully for content block:', response.data.id);
                    } else {
                        console.warn('Failed to create isolate for content block:', isolateResponse.error);
                    }
                } catch (isolateError) {
                    console.warn('Error creating isolate (content block will still work):', isolateError);
                }

                this.closeModal();
                await this.loadContentBlocks();

                // Automatically open the newly created content block
                console.log('Automatically opening newly created content block:', response.data.id);
                await this.openContentBlock(response.data.id);

                this.updateStatus('Content block created and opened successfully');
            } else {
                throw new Error(response.error || 'Failed to create content block');
            }
        } catch (error) {
            console.error('Error creating content block:', error);
            this.showFormError(error.message || 'Failed to create content block');
        }
    }

    // Open a content block in modal with stateless rendering
    async openContentBlock(blockId) {
        console.log('Opening content block with ID:', blockId);
        console.log('Available content blocks:', this.contentBlocks);

        if (!blockId || blockId === 'undefined') {
            console.error('Invalid blockId provided:', blockId);
            this.showError('Invalid content block ID');
            return;
        }

        const block = this.contentBlocks.find(b => b.id === blockId);
        if (!block) {
            console.error('Content block not found for ID:', blockId);
            console.log('Available block IDs:', this.contentBlocks.map(b => b.id));
            this.showError('Content block not found');
            return;
        }

        console.log('Found content block:', block);

        try {
            // Get rendered HTML from stateless renderer
            console.log('🔄 Requesting rendered HTML for content block:', blockId);
            const renderResponse = await this.apiRequest(`/api/content-blocks/${blockId}/render`);
            
            if (!renderResponse.success) {
                throw new Error(renderResponse.error || 'Failed to render content block');
            }

            const renderedHtml = renderResponse.html;
            console.log('✅ Received rendered HTML, length:', renderedHtml.length);
            console.log('🔍 HTML preview:', renderedHtml.substring(0, 200) + '...');

            // Prepare iframe content
            const iframeContent = this.prepareStatelessIframeContent(renderedHtml, blockId);
            console.log('🔧 Prepared iframe content, length:', iframeContent.length);
            console.log('🔍 Iframe content preview:', iframeContent.substring(0, 200) + '...');

            // For srcdoc, we need to escape HTML entities but preserve the structure
            const escapedContent = iframeContent
                .replace(/&/g, '&amp;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
            
            console.log('🔒 Escaped content for srcdoc, length:', escapedContent.length);
            console.log('🔍 Escaped preview:', escapedContent.substring(0, 200) + '...');

            const modalHtml = `
                <div class="modal-content content-block-modal">
                    <div class="modal-header">
                        <div>
                            <h2 class="modal-title">${this.escapeHtml(block.name)}</h2>
                            <p class="modal-subtitle">Content Block #${block.id} (Stateless)</p>
                        </div>
                        <button class="modal-close" onclick="app.closeModal()">&times;</button>
                    </div>
                    <div class="modal-body">
                        <div class="content-block-iframe-container">
                            <div class="content-block-loading" id="iframeLoading">
                                <div class="loading-spinner"></div>
                                <span>Loading content block...</span>
                            </div>
                            <iframe
                                class="content-block-iframe"
                                id="contentBlockIframe_${blockId}"
                                srcdoc="${escapedContent}"
                                sandbox="allow-scripts allow-same-origin allow-forms"
                                onload="app.onIframeLoad(${blockId})"
                                data-block-id="${blockId}"
                            ></iframe>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <div class="modal-actions-left">
                            <button class="btn btn-outline" onclick="app.refreshStatelessIframe(${blockId})">
                                <span class="btn-icon">↻</span>
                                Refresh
                            </button>
                        </div>
                        <div class="modal-actions-right">
                            <button class="btn btn-secondary" onclick="app.closeModal()">Close</button>
                            <button class="btn btn-primary" onclick="app.editContentBlock(${blockId})">Edit</button>
                        </div>
                    </div>
                </div>
            `;

            this.showModal(modalHtml);

            // Set up stateless iframe communication
            this.setupStatelessIframeCommunication(blockId);

        } catch (error) {
            console.error('❌ Failed to open content block:', error);
            this.showError(`Failed to open content block: ${error.message}`);
        }
    }

    // Prepare iframe content - Symposium API is provided by iframe-communication.js
    prepareIframeContent(htmlContent, blockId, existingData) {
        console.log('🔧 Preparing iframe content for block:', blockId);
        console.log('📏 HTML content length:', htmlContent?.length || 0);
        console.log('📦 Existing data keys:', Object.keys(existingData || {}));

        // Validate inputs
        if (!htmlContent || typeof htmlContent !== 'string') {
            console.error('Invalid HTML content provided:', htmlContent);
            return this.createFallbackHtmlContent(blockId, existingData);
        }

        // Ensure we have a complete HTML document
        let processedHtml = htmlContent.trim();

        // If content doesn't have basic HTML structure, wrap it
        if (!processedHtml.includes('<html') && !processedHtml.includes('<body')) {
            console.log('Content appears to be HTML fragment, wrapping in full HTML document');
            processedHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Content Block</title>
    <style>
        body { margin: 0; padding: 20px; font-family: Arial, sans-serif; }
    </style>
</head>
<body>
    ${processedHtml}
</body>
</html>`;
        }

        // Inject iframe communication setup and initialization script
        const initScript = `
            <script>
                console.log('🔧 [IFRAME] Content block initialization script starting...');

                // Store existing data for the iframe communication system
                const existingData = ${JSON.stringify(existingData || {})};
                if (Object.keys(existingData).length > 0) {
                    console.log('📦 [IFRAME] Loaded existing data:', existingData);
                    // Make data available to the iframe communication system
                    window.existingBlockData = existingData;
                }

                // Set block ID for communication
                window.contentBlockId = '${blockId}';

                // Iframe Communication Setup (minimal version for content blocks)
                window.pendingRequests = new Map();

                // SymposiumAPI for content blocks - routes through isolate system
                window.SymposiumAPI = {
                    saveData: async function(collection, data) {
                        console.log('[IFRAME] saveData called:', collection, data);
                        return this.sendMessage('save_data', { collection, data });
                    },
                    loadData: async function(collection) {
                        console.log('[IFRAME] loadData called:', collection);
                        return this.sendMessage('load_data', { collection });
                    },
                    executeCode: async function(code, context) {
                        console.log('[IFRAME] executeCode called:', code.substring(0, 50) + '...');
                        return this.sendMessage('execute_code', { code, context });
                    },
                    sendMessage: function(type, payload) {
                        const requestId = 'req_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);

                        return new Promise((resolve, reject) => {
                            const timeout = setTimeout(() => {
                                window.pendingRequests.delete(requestId);
                                reject(new Error('Request timeout'));
                            }, 10000); // Increased timeout for isolate operations

                            window.pendingRequests.set(requestId, (response) => {
                                clearTimeout(timeout);
                                if (response.success) {
                                    resolve(response.result);
                                } else {
                                    reject(new Error(response.error || 'Request failed'));
                                }
                            });

                            const fullPayload = {
                                ...payload,
                                blockId: window.contentBlockId
                            };

                            console.log('[IFRAME] Sending message to parent:', type, fullPayload);

                            window.parent.postMessage({
                                type,
                                payload: fullPayload,
                                requestId
                            }, window.location.origin);
                        });
                    },
                    log: function(message, level = 'info') {
                        console.log('[IFRAME]', message);
                        this.sendMessage('log', { message, level }).catch(() => {});
                    }
                };

                // Message listener for parent communication
                window.addEventListener('message', (event) => {
                    if (event.origin !== window.location.origin) {
                        console.warn('Ignoring message from unknown origin:', event.origin);
                        return;
                    }

                    const message = event.data;

                    // Handle response to pending request
                    if (message.requestId && window.pendingRequests.has(message.requestId)) {
                        const resolver = window.pendingRequests.get(message.requestId);
                        window.pendingRequests.delete(message.requestId);
                        resolver(message);
                        return;
                    }

                    // Handle new request
                    if (message.type) {
                        console.log('[IFRAME] Received message:', message.type, message);

                        // Handle initialization message
                        if (message.type === 'initialize') {
                            console.log('[IFRAME] Initialization message received');
                            if (event.source) {
                                event.source.postMessage({
                                    success: true,
                                    requestId: message.requestId,
                                    result: { initialized: true, blockId: window.contentBlockId }
                                }, event.origin);
                            }
                        }
                    }
                });

                console.log('✅ [IFRAME] Content block ${blockId} communication setup complete');
            </script>
        `;

        try {
            // Insert the initialization script before the closing body tag
            if (processedHtml.includes('</body>')) {
                return processedHtml.replace('</body>', initScript + '</body>');
            } else if (processedHtml.includes('</html>')) {
                return processedHtml.replace('</html>', initScript + '</html>');
            } else {
                // If no closing tags found, append to the end
                console.warn('No closing body/html tag found, appending script to end');
                return processedHtml + initScript;
            }
        } catch (error) {
            console.error('Error preparing iframe content:', error);
            return this.createFallbackHtmlContent(blockId, existingData);
        }
    }

    // Create fallback HTML content when the original content is invalid
    createFallbackHtmlContent(blockId, existingData) {
        console.log('Creating fallback HTML content for block:', blockId);
        return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Content Block - Error</title>
    <style>
        body {
            margin: 0;
            padding: 20px;
            font-family: Arial, sans-serif;
            background: #f5f5f5;
            color: #333;
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
        }
        .error-container {
            background: white;
            padding: 30px;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            text-align: center;
            max-width: 400px;
        }
        .error-icon {
            font-size: 48px;
            color: #ff6b6b;
            margin-bottom: 20px;
        }
        h2 {
            margin: 0 0 10px 0;
            color: #333;
        }
        p {
            margin: 0 0 20px 0;
            color: #666;
        }
    </style>
</head>
<body>
    <div class="error-container">
        <div class="error-icon">⚠️</div>
        <h2>Content Block Error</h2>
        <p>This content block appears to have invalid HTML content. Please edit the block to fix the issue.</p>
        <p><strong>Block ID:</strong> ${blockId}</p>
    </div>

    <script>
        // Symposium API for iframe communication (fallback)
        window.SymposiumAPI = {
            saveData: async function(collection, data) {
                console.log('Fallback API: saveData called with', collection, data);
                return { success: true };
            },
            loadData: async function(collection) {
                console.log('Fallback API: loadData called with', collection);
                return ${JSON.stringify(existingData || {})};
            },
            sendMessage: function(type, payload) {
                console.log('Fallback API: sendMessage called with', type, payload);
                return Promise.resolve({ success: true });
            },
            log: function(message, level = 'info') {
                console.log('[FALLBACK API]', message);
            }
        };

        console.log('Fallback Symposium API initialized for content block ${blockId}');
    </script>
</body>
</html>`;
    }

    // Set up iframe communication
    setupIframeCommunication(blockId) {
        const iframeId = `contentBlockIframe_${blockId}`;

        // Register handlers for this content block - route through isolate system
        if (window.iframeCommunicator) {
            window.iframeCommunicator.registerHandler(`save_data_${blockId}`, async (message) => {
                try {
                    console.log(`[ISOLATE ROUTE] save_data for block ${blockId}:`, message.payload);
                    const { collection, data } = message.payload;

                    // Route through isolate API
                    const isolateResponse = await this.apiRequest(`/api/isolates/execute/${blockId}`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            type: 'save_data',
                            payload: { collection, data },
                            requestId: message.requestId
                        })
                    });

                    if (isolateResponse.success) {
                        console.log(`[ISOLATE ROUTE] save_data successful for block ${blockId}`);
                        return { success: true, result: isolateResponse.result };
                    } else {
                        throw new Error(isolateResponse.error || 'Isolate operation failed');
                    }
                } catch (error) {
                    console.error(`[ISOLATE ROUTE] Failed to save data for block ${blockId}:`, error);
                    return { success: false, error: error.message };
                }
            });

            window.iframeCommunicator.registerHandler(`load_data_${blockId}`, async (message) => {
                try {
                    console.log(`[ISOLATE ROUTE] load_data for block ${blockId}:`, message.payload);
                    const { collection } = message.payload;

                    // Route through isolate API
                    const isolateResponse = await this.apiRequest(`/api/isolates/execute/${blockId}`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            type: 'load_data',
                            payload: { collection },
                            requestId: message.requestId
                        })
                    });

                    if (isolateResponse.success) {
                        console.log(`[ISOLATE ROUTE] load_data successful for block ${blockId}`);
                        return { success: true, data: isolateResponse.result };
                    } else {
                        throw new Error(isolateResponse.error || 'Isolate operation failed');
                    }
                } catch (error) {
                    console.error(`[ISOLATE ROUTE] Failed to load data for block ${blockId}:`, error);
                    return { success: false, data: {}, error: error.message };
                }
            });

            window.iframeCommunicator.registerHandler(`execute_code_${blockId}`, async (message) => {
                try {
                    console.log(`[ISOLATE ROUTE] execute_code for block ${blockId}:`, message.payload);
                    const { code, context } = message.payload;

                    // Route through isolate API
                    const isolateResponse = await this.apiRequest(`/api/isolates/execute/${blockId}`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            type: 'execute_code',
                            payload: { code, context },
                            requestId: message.requestId
                        })
                    });

                    if (isolateResponse.success) {
                        console.log(`[ISOLATE ROUTE] execute_code successful for block ${blockId}`);
                        return { success: true, result: isolateResponse.result };
                    } else {
                        throw new Error(isolateResponse.error || 'Isolate operation failed');
                    }
                } catch (error) {
                    console.error(`[ISOLATE ROUTE] Failed to execute code for block ${blockId}:`, error);
                    return { success: false, error: error.message };
                }
            });

            window.iframeCommunicator.registerHandler(`log_${blockId}`, async (message) => {
                const { message: logMessage, level } = message.payload;
                console.log(`[ContentBlock ${blockId}] ${logMessage}`);
                return { success: true };
            });
        }
    }

    // Handle iframe load event
    onIframeLoad(blockId) {
        const loading = document.getElementById('iframeLoading');
        if (loading) {
            loading.style.display = 'none';
        }

        console.log(`✅ Content block ${blockId} iframe loaded successfully (stateless mode)`);
        
        // For stateless iframes, no initialization message is needed
        // The iframe is already fully functional with the injected SymposiumAPI
        console.log(`🎯 Stateless iframe for block ${blockId} is ready for interactions`);
    }

    // Refresh iframe content
    refreshIframe(blockId) {
        const iframe = document.getElementById(`contentBlockIframe_${blockId}`);
        if (iframe) {
            const block = this.contentBlocks.find(b => b.id === blockId);
            if (block) {
                // Reload the iframe with fresh content
                iframe.srcdoc = this.escapeHtml(this.prepareIframeContent(block.html_content, blockId, {}));
                console.log(`Refreshed iframe for content block ${blockId}`);
            }
        }
    }

    // Send message to specific iframe
    async sendMessageToIframe(iframeId, type, payload) {
        if (window.iframeCommunicator) {
            return await window.iframeCommunicator.sendToIframe(iframeId, { type, payload });
        } else {
            throw new Error('Iframe communicator not available');
        }
    }

    // Save content block data
    async saveContentBlockData(blockId, key, value) {
        try {
            const response = await this.apiRequest(`/api/content-blocks/${blockId}/data`, {
                method: 'POST',
                body: JSON.stringify({ key, value })
            });

            if (!response.success) {
                throw new Error(response.error || 'Failed to save data');
            }

            console.log(`Saved data for content block ${blockId}, key: ${key}`);
            return response;
        } catch (error) {
            console.error('Error saving content block data:', error);
            throw error;
        }
    }

    // Load content block data
    async loadContentBlockData(blockId, key) {
        try {
            const response = await this.apiRequest(`/api/content-blocks/${blockId}/data`);

            if (response.success) {
                const data = response.data;
                if (key) {
                    return data[key] || null;
                }
                return data;
            } else {
                throw new Error(response.error || 'Failed to load data');
            }
        } catch (error) {
            console.error('Error loading content block data:', error);
            throw error;
        }
    }

    // Confirm delete content block
    confirmDeleteContentBlock(blockId, blockName) {
        console.log('Confirming delete for block:', blockId, blockName);

        const modalHtml = `
            <div class="modal-content delete-confirmation-modal">
                <div class="modal-header">
                    <div>
                        <h2 class="modal-title">Delete Content Block</h2>
                        <p class="modal-subtitle">This action cannot be undone</p>
                    </div>
                    <button class="modal-close" onclick="app.closeModal()">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="delete-confirmation">
                        <div class="delete-icon">🗑️</div>
                        <p>Are you sure you want to delete the content block <strong>"${this.escapeHtml(blockName)}"</strong>?</p>
                        <p class="delete-warning">This will permanently delete the content block and all its associated data. This action cannot be undone.</p>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="app.closeModal()">Cancel</button>
                    <button class="btn btn-danger" onclick="app.deleteContentBlock('${blockId}')">
                        Delete Block
                    </button>
                </div>
            </div>
        `;

        this.showModal(modalHtml);
    }

    // Delete content block
    async deleteContentBlock(blockId) {
        console.log('Deleting content block:', blockId);

        if (!blockId || blockId === 'undefined') {
            console.error('Invalid blockId for deletion:', blockId);
            this.showError('Invalid content block ID');
            return;
        }

        try {
            this.updateStatus('Deleting content block...');

            const response = await this.apiRequest(`/api/content-blocks/${blockId}`, {
                method: 'DELETE'
            });

        if (response.success) {
            console.log('Successfully deleted content block:', blockId);
            console.log('Current content blocks before filtering:', this.contentBlocks.map(b => ({ id: b.id, name: b.name })));

            this.closeModal();

            // Remove from local content blocks array
            // Ensure type consistency for comparison
            const blockIdNum = parseInt(blockId);
            const blockIdStr = blockId.toString();

            console.log('Filtering with blockId:', blockId, 'blockIdNum:', blockIdNum, 'blockIdStr:', blockIdStr);

            const originalCount = this.contentBlocks.length;
            this.contentBlocks = this.contentBlocks.filter(block => {
                const blockIdMatch = block.id === blockIdNum || block.id === blockIdStr || block.id == blockId;
                console.log('Comparing block.id:', block.id, 'with blockId:', blockId, 'match:', blockIdMatch);
                return !blockIdMatch;
            });

            console.log('Content blocks after filtering:', this.contentBlocks.map(b => ({ id: b.id, name: b.name })));
            console.log('Removed', originalCount - this.contentBlocks.length, 'blocks');

            // Re-render the grid
            console.log('Re-rendering content blocks grid...');
            this.renderContentBlocks();
            this.updateBlockCount();

            this.updateStatus('Content block deleted successfully');
        } else {
            throw new Error(response.error || 'Failed to delete content block');
        }
        } catch (error) {
            console.error('Error deleting content block:', error);
            this.showError(error.message || 'Failed to delete content block');
        }
    }

    // Edit content block (placeholder for now)
    editContentBlock(blockId) {
        console.log('Edit content block:', blockId);
        // TODO: Implement edit functionality
        this.showError('Edit functionality coming soon!');
    }

    // Show modal with HTML content
    showModal(htmlContent) {
        const container = this.elements.modalContainer;
        if (!container) return;

        container.innerHTML = htmlContent;
        container.classList.remove('hidden');

        // Focus management
        const closeBtn = container.querySelector('.modal-close');
        if (closeBtn) {
            closeBtn.focus();
        }
    }

    // Close modal
    closeModal() {
        const container = this.elements.modalContainer;
        if (!container) return;

        container.classList.add('closing');

        setTimeout(() => {
            container.classList.add('hidden');
            container.classList.remove('closing');
            container.innerHTML = '';
        }, 200);
    }

    // API request helper
    async apiRequest(endpoint, options = {}) {
        const defaultOptions = {
            headers: {
                'Content-Type': 'application/json'
            }
        };

        const mergedOptions = { ...defaultOptions, ...options };

        try {
            const response = await fetch(endpoint, mergedOptions);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || `HTTP ${response.status}`);
            }

            return data;
        } catch (error) {
            console.error(`API request failed for ${endpoint}:`, error);
            throw error;
        }
    }

    // State management methods
    showLoadingState() {
        this.hideErrorState();
        this.hideEmptyState();
        this.elements.loadingState?.classList.remove('hidden');
        this.elements.contentBlocksGrid?.classList.add('hidden');
    }

    hideLoadingState() {
        this.elements.loadingState?.classList.add('hidden');
        this.elements.contentBlocksGrid?.classList.remove('hidden');
    }

    showErrorState() {
        this.hideLoadingState();
        this.hideEmptyState();
        this.elements.errorState?.classList.remove('hidden');
        this.elements.contentBlocksGrid?.classList.add('hidden');
    }

    hideErrorState() {
        this.elements.errorState?.classList.add('hidden');
    }

    showEmptyState() {
        this.hideLoadingState();
        this.hideErrorState();
        this.elements.emptyState?.classList.remove('hidden');
        this.elements.contentBlocksGrid?.classList.add('hidden');
    }

    hideEmptyState() {
        this.elements.emptyState?.classList.add('hidden');
    }

    showError(message) {
        this.elements.errorMessage.textContent = message;
        this.showErrorState();
        this.updateStatus(`Error: ${message}`);
    }

    showFormError(message) {
        // Find error display element in modal
        const errorElement = document.querySelector('.form-error');
        if (errorElement) {
            errorElement.textContent = message;
            errorElement.style.display = 'block';
        } else {
            // Create error element if it doesn't exist
            const form = document.querySelector('.create-block-form');
            if (form) {
                const errorDiv = document.createElement('div');
                errorDiv.className = 'form-error';
                errorDiv.textContent = message;
                form.appendChild(errorDiv);
            }
        }
    }

    updateStatus(message) {
        if (this.elements.statusText) {
            this.elements.statusText.textContent = message;
        }
    }

    updateBlockCount() {
        if (this.elements.blockCount) {
            this.elements.blockCount.textContent = `${this.contentBlocks.length} block${this.contentBlocks.length !== 1 ? 's' : ''}`;
        }
    }

    updateConnectionStatus(isOnline) {
        this.connectionStatus = isOnline ? 'connected' : 'disconnected';

        const indicator = this.elements.connectionIndicator;
        const text = this.elements.connectionText;

        if (indicator) {
            indicator.className = `status-indicator ${isOnline ? 'connected' : 'disconnected'}`;
        }

        if (text) {
            text.textContent = isOnline ? 'Connected' : 'Disconnected';
        }
    }

    // Prepare stateless iframe content with communication API
    prepareStatelessIframeContent(renderedHtml, blockId) {
        console.log('🔧 Preparing stateless iframe content for block:', blockId);

        // Inject stateless communication API BEFORE any existing scripts
        const communicationScript = `
            <script>
                console.log('🔧 [STATELESS IFRAME] Initializing communication for block ${blockId}');

                // Set block ID for communication
                window.contentBlockId = '${blockId}';

                // Stateless Symposium API - communicates with server for interactions
                window.SymposiumAPI = {
                    async saveData(key, value) {
                        console.log('[STATELESS IFRAME] saveData called:', key, value);
                        return this.interact('save_data', { key, value });
                    },

                    async loadData(key) {
                        console.log('[STATELESS IFRAME] loadData called:', key);
                        return this.interact('load_data', { key });
                    },

                    async interact(type, params) {
                        console.log('[STATELESS IFRAME] interact called:', type, params);
                        
                        try {
                            // Send interaction to parent for server processing
                            const response = await this.sendToParent({
                                type: 'stateless_interact',
                                interaction: { type, params, blockId: window.contentBlockId }
                            });

                            if (response.success && response.html) {
                                // Update the entire document with new HTML
                                document.open();
                                document.write(response.html);
                                document.close();
                            }

                            return response.result || response;
                        } catch (error) {
                            console.error('[STATELESS IFRAME] Interaction failed:', error);
                            throw error;
                        }
                    },

                    sendToParent(message) {
                        return new Promise((resolve, reject) => {
                            const requestId = 'req_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
                            message.requestId = requestId;

                            const timeout = setTimeout(() => {
                                reject(new Error('Request timeout'));
                            }, 10000);

                            const messageHandler = (event) => {
                                if (event.data.requestId === requestId) {
                                    window.removeEventListener('message', messageHandler);
                                    clearTimeout(timeout);
                                    resolve(event.data);
                                }
                            };

                            window.addEventListener('message', messageHandler);
                            window.parent.postMessage(message, '*');
                        });
                    },

                    log: function(message, level = 'info') {
                        console.log('[STATELESS IFRAME]', message);
                    }
                };

                console.log('✅ [STATELESS IFRAME] Communication API initialized for block ${blockId}');
            </script>
        `;

        // Insert communication script AFTER the opening head tag but BEFORE any existing scripts
        if (renderedHtml.includes('<head>')) {
            return renderedHtml.replace('<head>', '<head>' + communicationScript);
        } else if (renderedHtml.includes('<html>')) {
            return renderedHtml.replace('<html>', '<html><head>' + communicationScript + '</head>');
        } else {
            // Fallback: prepend to the entire content
            return communicationScript + renderedHtml;
        }
    }

    // Set up stateless iframe communication
    setupStatelessIframeCommunication(blockId) {
        console.log('🔧 Setting up stateless iframe communication for block:', blockId);

        if (window.iframeCommunicator) {
            // Handle stateless interactions
            window.iframeCommunicator.registerHandler(`stateless_interact_${blockId}`, async (message) => {
                try {
                    console.log(`[STATELESS] Processing interaction for block ${blockId}:`, message);
                    console.log(`[STATELESS] Message structure:`, message);
                    
                    // Extract interaction from message (it's at the top level, not in payload)
                    const interaction = message.interaction;
                    if (!interaction) {
                        console.error(`[STATELESS] No interaction found in message:`, message);
                        return { success: false, error: 'No interaction data provided' };
                    }

                    console.log(`[STATELESS] Extracted interaction:`, interaction);

                    const response = await this.apiRequest(`/api/content-blocks/${blockId}/interact`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify(interaction)
                    });

                    if (response.success) {
                        console.log(`[STATELESS] Interaction successful for block ${blockId}`);
                        return { success: true, html: response.html };
                    } else {
                        throw new Error(response.error || 'Interaction failed');
                    }
                } catch (error) {
                    console.error(`[STATELESS] Interaction failed for block ${blockId}:`, error);
                    return { success: false, error: error.message };
                }
            });

            // Handle generic stateless_interact messages (without block ID suffix)
            window.iframeCommunicator.registerHandler('stateless_interact', async (message) => {
                console.log(`[STATELESS] Generic handler received message:`, message);
                
                // The interaction is at the top level of the message, not in payload
                const interaction = message.interaction;
                if (!interaction) {
                    console.error(`[STATELESS] No interaction in generic message:`, message);
                    return { success: false, error: 'No interaction data provided' };
                }

                const targetBlockId = interaction.blockId;
                console.log(`[STATELESS] Target block ID:`, targetBlockId, 'Current block ID:', blockId);

                if (targetBlockId == blockId) {
                    return await window.iframeCommunicator.messageHandlers.get(`stateless_interact_${blockId}`)(message);
                } else {
                    return { success: false, error: 'Block ID mismatch' };
                }
            });
        }
    }

    // Refresh stateless iframe content
    refreshStatelessIframe(blockId) {
        console.log('🔄 Refreshing stateless iframe for block:', blockId);
        
        // Re-open the content block to get fresh rendered content
        this.openContentBlock(blockId);
    }

    // Utility methods
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Global app instance
let app;

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    app = new SymposiumApp();
    // Make app globally available
    window.app = app;
});

// Also make the class available globally for immediate access
window.SymposiumApp = SymposiumApp;
