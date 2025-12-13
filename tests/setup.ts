// Jest setup file
import '@testing-library/jest-dom';
import { toHaveNoViolations } from 'jest-axe';

// Extend Jest matchers with jest-axe
expect.extend(toHaveNoViolations);

// Mock environment variables
process.env.VITE_APPWRITE_ENDPOINT = 'http://localhost/v1';
process.env.VITE_APPWRITE_PROJECT_ID = 'gameforge-test';

// Global test timeout
jest.setTimeout(10000);
