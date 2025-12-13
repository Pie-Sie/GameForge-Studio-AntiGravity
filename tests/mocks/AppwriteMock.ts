import { Client, Databases, Query, ID } from 'appwrite';

/**
 * Mock Appwrite SDK for Testing
 */
export const mockAppwrite = {
    Client: jest.fn().mockImplementation(() => ({
        setEndpoint: jest.fn().mockReturnThis(),
        setProject: jest.fn().mockReturnThis()
    })),
    
    Databases: jest.fn().mockImplementation(() => {
        const mockData = new Map<string, any>();
        let idCounter = 1;

        return {
            createDocument: jest.fn(async (databaseId, collectionId, documentId, data) => {
                const id = documentId === 'unique()' ? `mock-id-${idCounter++}` : documentId;
                const doc = {
                    $id: id,
                    $collectionId: collectionId,
                    $databaseId: databaseId,
                    $createdAt: new Date().toISOString(),
                    $updatedAt: new Date().toISOString(),
                    $permissions: [],
                    ...data
                };
                mockData.set(id, doc);
                return doc;
            }),

            getDocument: jest.fn(async (databaseId, collectionId, documentId) => {
                const doc = mockData.get(documentId);
                if (!doc) {
                    throw new Error('Document not found');
                }
                return doc;
            }),

            updateDocument: jest.fn(async (databaseId, collectionId, documentId, data) => {
                const existing = mockData.get(documentId);
                if (!existing) {
                    throw new Error('Document not found');
                }
                const updated = {
                    ...existing,
                    ...data,
                    $updatedAt: new Date().toISOString()
                };
                mockData.set(documentId, updated);
                return updated;
            }),

            deleteDocument: jest.fn(async (databaseId, collectionId, documentId) => {
                mockData.delete(documentId);
                return { success: true };
            }),

            listDocuments: jest.fn(async (databaseId, collectionId, queries = []) => {
                const docs = Array.from(mockData.values());
                // Simple query filtering
                let filtered = docs;

                queries.forEach((query: any) => {
                    // Parse query string (simplified)
                    if (typeof query === 'string') {
                        if (query.includes('equal')) {
                            const match = query.match(/equal\("(\w+)",\s*"([^"]+)"\)/);
                            if (match) {
                                const [, field, value] = match;
                                filtered = filtered.filter((doc: any) => doc[field] === value);
                            }
                        }
                    }
                });

                return {
                    total: filtered.length,
                    documents: filtered
                };
            })
        };
    }),

    Query: {
        equal: jest.fn((field, value) => `equal("${field}", "${value}")`),
        search: jest.fn((field, value) => `search("${field}", "${value}")`),
        limit: jest.fn((value) => `limit(${value})`),
        offset: jest.fn((value) => `offset(${value})`),
        orderAsc: jest.fn((field) => `orderAsc("${field}")`),
        orderDesc: jest.fn((field) => `orderDesc("${field}")`)
    },

    ID: {
        unique: jest.fn(() => 'unique()')
    }
};
