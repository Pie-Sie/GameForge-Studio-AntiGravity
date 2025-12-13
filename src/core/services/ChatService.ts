/**
 * ChatService.ts
 * Business Logic Service for Chat/Conversation Management
 * 
 * EXECUTION FLOW:
 * 
 *   [Service Init]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getInstance()           │ → Singleton pattern
 *   └──────────┬──────────────┘
 *              │
 *              ▼
 *   ┌─────────────────────────┐
 *   │ openConversation(id)    │ → DEBUG: "[ChatService] Opened conversation: {id}"
 *   └──────────┬──────────────┘
 *              │
 *              ▼
 *   ┌─────────────────────────┐
 *   │ closeConversation(id)   │ → DEBUG: "[ChatService] Closed conversation: {id}"
 *   └─────────────────────────┘
 * 
 * Purpose:
 * - Manages open chat windows/conversations
 * - Handles incoming messages
 * - Provides debug integration via DataflowServiceRegistry
 */

import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

// ==========================================
// DEBUG & TRIGGER FLAGS
// ==========================================
declare global {
  interface Window {
    __DEBUG_CHAT_SERVICE__?: boolean;
    __TRIGGER_CHAT_SERVICE__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_CHAT_SERVICE__ ?? false;

// ==========================================
// TYPES
// ==========================================
export interface ChatConversation {
    id: string;
    participantId: string;
    participantName: string;
    openedAt: Date;
    lastMessageAt: Date;
    unreadCount: number;
    minimized: boolean;
}

export interface ChatMessage {
    id: string;
    conversationId: string;
    senderId: string;
    content: string;
    timestamp: Date;
    read: boolean;
}

export interface ChatServiceState {
    openConversations: Map<string, ChatConversation>;
    totalUnread: number;
    isConnected: boolean;
}

// ==========================================
// MODULE-LEVEL DEBUG REGISTRATION
// ==========================================
let _instance: ChatService | null = null;

DataflowServiceRegistry.registerTriggerCallback('logic-chat', () => {
    const state = _instance?.getState();
    console.log('[ChatService] 🎯 TRIGGERED - Current State:', {
        timestamp: new Date().toISOString(),
        instanceExists: _instance !== null,
        openConversations: state ? Array.from(state.openConversations.values()).map(c => ({
            id: c.id,
            participantName: c.participantName,
            unreadCount: c.unreadCount,
            minimized: c.minimized
        })) : [],
        totalOpen: state?.openConversations.size ?? 0,
        totalUnread: state?.totalUnread ?? 0,
        isConnected: state?.isConnected ?? false
    });
});

DataflowServiceRegistry.registerExampleCallback('logic-chat', async () => {
    console.log('[ChatService] 🧪 EXAMPLE FLOW - Simulation: Incoming Message');
    
    const service = ChatService.getInstance();
    
    // Step 1: Open first conversation
    const conv1 = service.openConversation('user-alice', 'Alice');
    console.log('[ChatService] 🧪 Step 1: Opened conversation with Alice:', conv1.id);
    
    // Step 2: Wait 300ms, open second
    await new Promise(resolve => setTimeout(resolve, 300));
    const conv2 = service.openConversation('user-bob', 'Bob');
    console.log('[ChatService] 🧪 Step 2: Opened conversation with Bob:', conv2.id);
    
    // Step 3: Wait 300ms, open third
    await new Promise(resolve => setTimeout(resolve, 300));
    const conv3 = service.openConversation('user-charlie', 'Charlie');
    console.log('[ChatService] 🧪 Step 3: Opened conversation with Charlie:', conv3.id);
    
    // Step 4: Log current state
    console.log('[ChatService] 🧪 Step 4: Current state after opening 3 conversations:', {
        totalOpen: service.getState().openConversations.size,
        conversations: Array.from(service.getState().openConversations.keys())
    });
    
    // Step 5: Cleanup - close all test conversations
    await new Promise(resolve => setTimeout(resolve, 300));
    service.closeConversation(conv1.id);
    service.closeConversation(conv2.id);
    service.closeConversation(conv3.id);
    console.log('[ChatService] 🧪 Step 5: CLEANUP - Closed all test conversations');
    
    console.log('[ChatService] ✅ EXAMPLE FLOW COMPLETE');
});

/**
 * ChatService - Manages chat conversations and messages
 * 
 * @example
 * ```typescript
 * const chat = ChatService.getInstance();
 * const conv = chat.openConversation('user-123', 'John Doe');
 * chat.sendMessage(conv.id, 'Hello!');
 * ```
 */
export class ChatService {
    private static instance: ChatService | null = null;
    
    private state: ChatServiceState = {
        openConversations: new Map(),
        totalUnread: 0,
        isConnected: true
    };
    
    private constructor() {
        if (DEBUG()) console.log('[ChatService] Initialized');
        _instance = this;
    }
    
    /**
     * Get singleton instance
     */
    public static getInstance(): ChatService {
        if (!ChatService.instance) {
            ChatService.instance = new ChatService();
        }
        return ChatService.instance;
    }
    
    /**
     * Get current state (for debug triggers)
     */
    public getState(): ChatServiceState {
        return this.state;
    }
    
    /**
     * Open a new conversation window
     */
    public openConversation(participantId: string, participantName: string): ChatConversation {
        // Check if already open
        const existingId = `conv-${participantId}`;
        if (this.state.openConversations.has(existingId)) {
            const existing = this.state.openConversations.get(existingId)!;
            existing.minimized = false; // Restore if minimized
            if (DEBUG()) console.log(`[ChatService] Restored conversation: ${existingId}`);
            return existing;
        }
        
        const conversation: ChatConversation = {
            id: existingId,
            participantId,
            participantName,
            openedAt: new Date(),
            lastMessageAt: new Date(),
            unreadCount: 0,
            minimized: false
        };
        
        this.state.openConversations.set(existingId, conversation);
        
        if (DEBUG()) console.log(`[ChatService] Opened conversation: ${existingId}`, conversation);
        
        return conversation;
    }
    
    /**
     * Close a conversation window
     */
    public closeConversation(conversationId: string): boolean {
        const existed = this.state.openConversations.has(conversationId);
        
        if (existed) {
            const conv = this.state.openConversations.get(conversationId)!;
            this.state.totalUnread -= conv.unreadCount;
            this.state.openConversations.delete(conversationId);
            
            if (DEBUG()) console.log(`[ChatService] Closed conversation: ${conversationId}`);
        }
        
        return existed;
    }
    
    /**
     * Minimize a conversation window
     */
    public minimizeConversation(conversationId: string): boolean {
        const conv = this.state.openConversations.get(conversationId);
        if (conv) {
            conv.minimized = true;
            if (DEBUG()) console.log(`[ChatService] Minimized conversation: ${conversationId}`);
            return true;
        }
        return false;
    }
    
    /**
     * Handle incoming message
     */
    public handleIncomingMessage(message: ChatMessage): void {
        const conv = this.state.openConversations.get(message.conversationId);
        
        if (conv) {
            conv.lastMessageAt = message.timestamp;
            if (!message.read) {
                conv.unreadCount++;
                this.state.totalUnread++;
            }
            
            if (DEBUG()) console.log(`[ChatService] Incoming message in ${message.conversationId}:`, {
                from: message.senderId,
                preview: message.content.substring(0, 50)
            });
        }
    }
    
    /**
     * Mark conversation as read
     */
    public markAsRead(conversationId: string): void {
        const conv = this.state.openConversations.get(conversationId);
        if (conv) {
            this.state.totalUnread -= conv.unreadCount;
            conv.unreadCount = 0;
            
            if (DEBUG()) console.log(`[ChatService] Marked as read: ${conversationId}`);
        }
    }
    
    /**
     * Get all open conversations
     */
    public getOpenConversations(): ChatConversation[] {
        return Array.from(this.state.openConversations.values());
    }
    
    /**
     * Get total unread count
     */
    public getTotalUnread(): number {
        return this.state.totalUnread;
    }
}
