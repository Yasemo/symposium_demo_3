// Symposium Demo - iframe Communication Library

class IframeCommunicator {
    constructor() {
        this.messageHandlers = new Map();
        this.pendingRequests = new Map();
        this.requestIdCounter = 0;
        this.targetOrigin = window.location.origin;

        this.setupMessageListener();
        console.log('IframeCommunicator initialized');
    }

    // Set up message listener for iframe communication
    setupMessageListener() {
        window.addEventListener('message', (event) => {
            // Security check - only accept messages from same origin
            if (event.origin !== this.targetOrigin) {
                console.warn('Ignoring message from unknown origin:', event.origin);
                return;
            }

            this.handleMessage(event.data, event.source);
        });
    }

    // Handle incoming messages
    async handleMessage(message, source) {
        try {
            console.log('📥 [PARENT] Received message from iframe:', message);
            console.log('📥 [PARENT] Message type:', message.type);
            console.log('📥 [PARENT] Message requestId:', message.requestId);
            console.log('📥 [PARENT] Message success:', message.success);

            // Handle response to pending request
            if (message.requestId && this.pendingRequests.has(message.requestId)) {
                const resolver = this.pendingRequests.get(message.requestId);
                this.pendingRequests.delete(message.requestId);
                resolver(message);
                return;
            }

            // Handle new request
            if (message.type) {
                const response = await this.processMessage(message, source);
                if (response && source) {
                    source.postMessage(response, this.targetOrigin);
                }
            }
        } catch (error) {
            console.error('Error handling message:', error);
            if (source) {
                source.postMessage({
                    success: false,
                    requestId: message.requestId,
                    error: error.message,
                    timestamp: Date.now()
                }, this.targetOrigin);
            }
        }
    }

    // Process message based on type
    async processMessage(message, source) {
        // Route data operations to isolates, UI operations to main app
        const isDataOperation = this.isDataOperation(message.type);

        if (isDataOperation && message.payload?.blockId) {
            // Route to isolate
            return await this.routeToIsolate(message, source);
        } else {
            // Handle in main app
            return await this.handleInMainApp(message, source);
        }
    }

    // Check if message type is a data operation that should go to isolate
    isDataOperation(messageType) {
        const dataOperations = ['save_data', 'load_data', 'execute_code', 'get_runtime_data'];
        return dataOperations.includes(messageType);
    }

    // Route message to appropriate isolate
    async routeToIsolate(message, source) {
        const blockId = message.payload.blockId;

        try {
            // Get isolate for this content block
            const isolateResponse = await this.sendToIsolate(blockId, message);

            return {
                success: true,
                requestId: message.requestId,
                result: isolateResponse,
                timestamp: Date.now()
            };
        } catch (error) {
            console.error(`Failed to route message to isolate for block ${blockId}:`, error);
            return {
                success: false,
                requestId: message.requestId,
                error: error.message,
                timestamp: Date.now()
            };
        }
    }

    // Send message to isolate via API
    async sendToIsolate(blockId, message) {
        // Use existing API to communicate with isolate
        const apiUrl = `/api/isolates/execute/${blockId}`;

        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                type: message.type,
                payload: message.payload,
                requestId: message.requestId
            })
        });

        if (!response.ok) {
            throw new Error(`Isolate API call failed: ${response.status}`);
        }

        const result = await response.json();

        if (!result.success) {
            throw new Error(result.error || 'Isolate operation failed');
        }

        return result.result;
    }

    // Handle message in main app (UI operations)
    async handleInMainApp(message, source) {
        let handlerKey = message.type;

        // If message has a blockId, try block-specific handler first
        if (message.payload && message.payload.blockId) {
            const blockSpecificKey = `${message.type}_${message.payload.blockId}`;
            if (this.messageHandlers.has(blockSpecificKey)) {
                handlerKey = blockSpecificKey;
            }
        }

        const handler = this.messageHandlers.get(handlerKey);
        if (!handler) {
            throw new Error(`Unknown message type: ${message.type} (tried: ${handlerKey})`);
        }

        const result = await handler(message, source);
        return {
            success: true,
            requestId: message.requestId,
            result,
            timestamp: Date.now()
        };
    }

    // Send message to iframe
    async sendToIframe(iframeId, message) {
        console.log(`🔍 Attempting to send message to iframe: ${iframeId}`);
        const iframe = document.getElementById(iframeId);
        if (!iframe) {
            console.error(`❌ Iframe element ${iframeId} not found in DOM`);
            throw new Error(`Iframe ${iframeId} not found`);
        }

        if (!iframe.contentWindow) {
            console.error(`❌ Iframe ${iframeId} has no contentWindow`);
            throw new Error(`Iframe ${iframeId} not ready`);
        }

        console.log(`✅ Iframe ${iframeId} found and ready`);

        const requestId = `req_${++this.requestIdCounter}_${Date.now()}`;
        const fullMessage = {
            ...message,
            requestId,
            timestamp: Date.now()
        };

        console.log(`📤 Sending message to iframe ${iframeId}:`, fullMessage);
        console.log(`🎯 Target origin: ${this.targetOrigin}`);
        console.log(`🆔 Request ID: ${requestId}`);

        return new Promise((resolve, reject) => {
            // Set up timeout
            const timeout = setTimeout(() => {
                console.error(`⏰ Request timeout for ${requestId} to iframe ${iframeId}`);
                this.pendingRequests.delete(requestId);
                reject(new Error('Request timeout'));
            }, 10000); // 10 second timeout

            console.log(`⏳ Setting up timeout for ${requestId}`);

            // Store resolver
            this.pendingRequests.set(requestId, (response) => {
                console.log(`📥 Received response for ${requestId}:`, response);
                clearTimeout(timeout);
                if (response.success) {
                    console.log(`✅ Resolving request ${requestId} with result:`, response.result);
                    resolve(response.result);
                } else {
                    console.error(`❌ Rejecting request ${requestId} with error:`, response.error);
                    reject(new Error(response.error || 'Request failed'));
                }
            });

            console.log(`💾 Stored resolver for request ${requestId}`);

            // Send message
            console.log(`🚀 Actually sending message to iframe...`);
            iframe.contentWindow.postMessage(fullMessage, this.targetOrigin);
            console.log(`✅ Message sent to iframe ${iframeId}`);
        });
    }

    // Broadcast message to all iframes
    async broadcastToIframes(message) {
        const iframes = document.querySelectorAll('iframe');
        const promises = Array.from(iframes).map((iframe, index) => {
            return this.sendToIframe(iframe.id || `iframe_${index}`, message)
                .catch(error => {
                    console.warn(`Failed to send message to iframe ${iframe.id}:`, error);
                    return null;
                });
        });

        return Promise.all(promises);
    }

    // Register message handler
    registerHandler(messageType, handler) {
        this.messageHandlers.set(messageType, handler);
        console.log(`Registered handler for message type: ${messageType}`);
    }

    // Unregister message handler
    unregisterHandler(messageType) {
        const removed = this.messageHandlers.delete(messageType);
        if (removed) {
            console.log(`Unregistered handler for message type: ${messageType}`);
        }
        return removed;
    }

    // Send message from iframe to parent
    static sendToParent(message) {
        const fullMessage = {
            ...message,
            timestamp: Date.now()
        };

        console.log('Sending message to parent:', fullMessage);
        window.parent.postMessage(fullMessage, window.location.origin);
    }

    // Listen for messages from parent (for use in iframes)
    static setupParentListener(handlers = {}) {
        const messageHandlers = new Map(Object.entries(handlers));

        window.addEventListener('message', (event) => {
            if (event.origin !== window.location.origin) {
                console.warn('Ignoring message from unknown origin:', event.origin);
                return;
            }

            const message = event.data;
            console.log('Received message from parent:', message);

            // Handle response to pending request
            if (message.requestId && window.pendingRequests?.has(message.requestId)) {
                const resolver = window.pendingRequests.get(message.requestId);
                window.pendingRequests.delete(message.requestId);
                resolver(message);
                return;
            }

            // Handle new request
            if (message.type) {
                const handler = messageHandlers.get(message.type);
                if (handler) {
                    handler(message, event.source)
                        .then(result => {
                            if (event.source) {
                                event.source.postMessage({
                                    success: true,
                                    requestId: message.requestId,
                                    result,
                                    timestamp: Date.now()
                                }, event.origin);
                            }
                        })
                        .catch(error => {
                            console.error(`Error in handler for ${message.type}:`, error);
                            if (event.source) {
                                event.source.postMessage({
                                    success: false,
                                    requestId: message.requestId,
                                    error: error.message,
                                    timestamp: Date.now()
                                }, event.origin);
                            }
                        });
                } else {
                    console.warn(`No handler for message type: ${message.type}`);
                    if (event.source) {
                        event.source.postMessage({
                            success: false,
                            requestId: message.requestId,
                            error: `Unknown message type: ${message.type}`,
                            timestamp: Date.now()
                        }, event.origin);
                    }
                }
            }
        });

        console.log('Parent listener setup complete');
        return messageHandlers;
    }
}

// Content Block API for iframes
class SymposiumAPI {
    constructor() {
        this.pendingRequests = new Map();
        this.requestIdCounter = 0;
    }

    // Save data to content block storage
    async saveData(collection, data) {
        return this.sendMessage('save_data', { collection, data });
    }

    // Load data from content block storage
    async loadData(collection) {
        return this.sendMessage('load_data', { collection });
    }

    // Send custom message to parent
    async sendMessage(type, payload) {
        const requestId = `req_${++this.requestIdCounter}_${Date.now()}`;

        return new Promise((resolve, reject) => {
            // Set up timeout
            const timeout = setTimeout(() => {
                this.pendingRequests.delete(requestId);
                reject(new Error('Request timeout'));
            }, 5000); // 5 second timeout

            // Store resolver for this request
            this.pendingRequests.set(requestId, (response) => {
                clearTimeout(timeout);
                if (response.success) {
                    resolve(response.result);
                } else {
                    reject(new Error(response.error || 'Request failed'));
                }
            });

            // Include blockId in payload for proper routing
            const fullPayload = {
                ...payload,
                blockId: window.contentBlockId || 'unknown'
            };

            // Send message to parent
            IframeCommunicator.sendToParent({
                type,
                payload: fullPayload,
                requestId
            });
        });
    }

    // Get content block information
    async getContentBlockInfo() {
        return this.sendMessage('get_info', {});
    }

    // Update content block content
    async updateContent(htmlContent, markdownNotes) {
        return this.sendMessage('update_content', { htmlContent, markdownNotes });
    }

    // Log message for debugging
    log(message, level = 'info') {
        console.log(`[${level.toUpperCase()}] ${message}`);
        this.sendMessage('log', { message, level }).catch(() => {
            // Ignore logging errors
        });
    }
}

// Initialize global instances
if (typeof window !== 'undefined') {
    // For main page
    if (window.location === window.parent.location) {
        window.iframeCommunicator = new IframeCommunicator();

        // Register default handlers
        window.iframeCommunicator.registerHandler('save_data', async (message) => {
            try {
                const { collection, data, blockId } = message.payload;
                if (window.app && blockId) {
                    await window.app.saveContentBlockData(blockId, collection, data);
                    return { success: true };
                } else {
                    console.warn('App not available or blockId missing for save_data');
                    return { success: false, error: 'App not available' };
                }
            } catch (error) {
                console.error('Error saving data:', error);
                return { success: false, error: error.message };
            }
        });

        window.iframeCommunicator.registerHandler('load_data', async (message) => {
            try {
                const { collection, blockId } = message.payload;
                if (window.app && blockId) {
                    const data = await window.app.loadContentBlockData(blockId, collection);
                    return { data };
                } else {
                    console.warn('App not available or blockId missing for load_data');
                    return { data: {} };
                }
            } catch (error) {
                console.error('Error loading data:', error);
                return { data: {}, error: error.message };
            }
        });

        window.iframeCommunicator.registerHandler('get_info', async (message) => {
            return {
                contentBlockId: message.payload?.blockId || 'demo',
                userId: 'demo-user',
                timestamp: Date.now()
            };
        });

        window.iframeCommunicator.registerHandler('initialize', async (message) => {
            console.log('Initializing iframe communication for block:', message.payload?.blockId);
            return { success: true, initialized: true };
        });
    } else {
        // For iframes
        window.pendingRequests = new Map();
        window.SymposiumAPI = new SymposiumAPI();

        // Set up parent listener with default handlers
        IframeCommunicator.setupParentListener({
            save_data: async (message) => {
                console.log('Iframe handling save_data:', message.payload);
                // In a real implementation, this would save to local storage or send to server
                return { success: true };
            },

            load_data: async (message) => {
                console.log('Iframe handling load_data:', message.payload);
                // In a real implementation, this would load from local storage or server
                return { data: {} };
            },

            get_info: async (message) => {
                return {
                    contentBlockId: 'iframe-demo',
                    userId: 'demo-user',
                    timestamp: Date.now()
                };
            },

            update_content: async (message) => {
                console.log('Iframe handling update_content:', message.payload);
                return { success: true };
            },

            log: async (message) => {
                console.log(`[IFRAME ${message.payload.level.toUpperCase()}]`, message.payload.message);
                return { success: true };
            }
        });
    }
}

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { IframeCommunicator, SymposiumAPI };
}
