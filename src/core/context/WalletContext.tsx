/**
 * WalletContext.tsx
 * React Context Provider for User Points/Wallet Management
 * 
 * EXECUTION FLOW:
 * 
 *   [Provider Mount]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ useEffect (register)    │ → Registers Debug Callbacks
 *   └──────────┬──────────────┘
 *              │
 *              ▼
 *   ┌─────────────────────────┐
 *   │ reservePoints(amount)   │ → DEBUG: "[Wallet] Reserved {amount} points"
 *   └──────────┬──────────────┘
 *              │
 *              ▼
 *   ┌─────────────────────────┐
 *   │ releasePoints(id)       │ → DEBUG: "[Wallet] Released reservation {id}"
 *   └─────────────────────────┘
 * 
 * Purpose:
 * - Manages user points/currency
 * - Handles reservations for transactions
 * - Provides debug integration via DataflowServiceRegistry
 */

import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

// ==========================================
// DEBUG & TRIGGER FLAGS
// ==========================================
declare global {
  interface Window {
    __DEBUG_WALLET_CONTEXT__?: boolean;
    __TRIGGER_WALLET_CONTEXT__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_WALLET_CONTEXT__ ?? false;

// ==========================================
// TYPES
// ==========================================
export interface PointsReservation {
    id: string;
    amount: number;
    reason: string;
    createdAt: Date;
    expiresAt: Date;
}

export interface UserPoints {
    total: number;
    available: number;
    reserved: number;
    reservations: Map<string, PointsReservation>;
    lastTransaction: Date | null;
}

export interface WalletContextValue {
    userPoints: UserPoints;
    reservePoints: (amount: number, reason: string) => string | null;
    releasePoints: (reservationId: string) => boolean;
    commitReservation: (reservationId: string) => boolean;
    addPoints: (amount: number, reason: string) => void;
    getAvailablePoints: () => number;
}

// ==========================================
// CONTEXT
// ==========================================
const WalletContext = createContext<WalletContextValue | null>(null);

// ==========================================
// MODULE-LEVEL STATE FOR DEBUG ACCESS
// ==========================================
let _walletState: UserPoints | null = null;
let _walletActions: {
    reservePoints: (amount: number, reason: string) => string | null;
    releasePoints: (reservationId: string) => boolean;
} | null = null;

// ==========================================
// MODULE-LEVEL DEBUG REGISTRATION
// ==========================================
DataflowServiceRegistry.registerTriggerCallback('state-wallet', () => {
    console.log('[WalletContext] 🎯 TRIGGERED - Current State:', {
        timestamp: new Date().toISOString(),
        contextMounted: _walletState !== null,
        total: _walletState?.total ?? 0,
        available: _walletState?.available ?? 0,
        reserved: _walletState?.reserved ?? 0,
        activeReservations: _walletState ? Array.from(_walletState.reservations.values()).map(r => ({
            id: r.id,
            amount: r.amount,
            reason: r.reason
        })) : [],
        lastTransaction: _walletState?.lastTransaction?.toISOString() ?? 'N/A'
    });
});

DataflowServiceRegistry.registerExampleCallback('state-wallet', async () => {
    console.log('[WalletContext] 🧪 EXAMPLE FLOW - Transaction Flow');
    
    if (!_walletActions) {
        console.log('[WalletContext] 🧪 ERROR: WalletProvider not mounted!');
        console.log('[WalletContext] ⚠️ EXAMPLE FLOW FAILED - Provider not available');
        return;
    }
    
    // Step 1: Reserve points
    const reservationId = _walletActions.reservePoints(100, '__TEST__ Example Flow Reservation');
    if (!reservationId) {
        console.log('[WalletContext] 🧪 ERROR: Could not reserve points (insufficient balance?)');
        console.log('[WalletContext] ⚠️ EXAMPLE FLOW FAILED');
        return;
    }
    console.log('[WalletContext] 🧪 Step 1: Reserved 100 points:', reservationId);
    console.log('[WalletContext] 🧪 State after reserve:', {
        available: _walletState?.available,
        reserved: _walletState?.reserved
    });
    
    // Step 2: Wait 1 second
    await new Promise(resolve => setTimeout(resolve, 1000));
    console.log('[WalletContext] 🧪 Step 2: Waited 1 second');
    
    // Step 3: Release the reservation
    const released = _walletActions.releasePoints(reservationId);
    console.log('[WalletContext] 🧪 Step 3: Released reservation:', {
        reservationId,
        success: released,
        availableAfter: _walletState?.available,
        reservedAfter: _walletState?.reserved
    });
    
    console.log('[WalletContext] ✅ EXAMPLE FLOW COMPLETE');
});

// ==========================================
// PROVIDER COMPONENT
// ==========================================
export interface WalletProviderProps {
    children: React.ReactNode;
    initialPoints?: number;
}

export const WalletProvider: React.FC<WalletProviderProps> = ({ 
    children, 
    initialPoints = 1000 
}) => {
    const [userPoints, setUserPoints] = useState<UserPoints>({
        total: initialPoints,
        available: initialPoints,
        reserved: 0,
        reservations: new Map(),
        lastTransaction: null
    });
    
    const reservationIdCounter = useRef(0);
    
    // Update module-level state reference for debug triggers
    useEffect(() => {
        _walletState = userPoints;
    }, [userPoints]);
    
    /**
     * Reserve points for a pending transaction
     * @returns reservationId if successful, null if insufficient funds
     */
    const reservePoints = useCallback((amount: number, reason: string): string | null => {
        if (amount > userPoints.available) {
            if (DEBUG()) console.log(`[WalletContext] Reserve failed: ${amount} > ${userPoints.available} available`);
            return null;
        }
        
        const reservationId = `res-${++reservationIdCounter.current}-${Date.now()}`;
        const reservation: PointsReservation = {
            id: reservationId,
            amount,
            reason,
            createdAt: new Date(),
            expiresAt: new Date(Date.now() + 5 * 60 * 1000) // 5 min expiry
        };
        
        setUserPoints(prev => {
            const newReservations = new Map(prev.reservations);
            newReservations.set(reservationId, reservation);
            
            return {
                ...prev,
                available: prev.available - amount,
                reserved: prev.reserved + amount,
                reservations: newReservations,
                lastTransaction: new Date()
            };
        });
        
        if (DEBUG()) console.log(`[WalletContext] Reserved ${amount} points:`, reservationId, reason);
        
        return reservationId;
    }, [userPoints.available]);
    
    /**
     * Release a reservation (cancel transaction)
     */
    const releasePoints = useCallback((reservationId: string): boolean => {
        const reservation = userPoints.reservations.get(reservationId);
        if (!reservation) {
            if (DEBUG()) console.log(`[WalletContext] Release failed: reservation ${reservationId} not found`);
            return false;
        }
        
        setUserPoints(prev => {
            const newReservations = new Map(prev.reservations);
            newReservations.delete(reservationId);
            
            return {
                ...prev,
                available: prev.available + reservation.amount,
                reserved: prev.reserved - reservation.amount,
                reservations: newReservations,
                lastTransaction: new Date()
            };
        });
        
        if (DEBUG()) console.log(`[WalletContext] Released ${reservation.amount} points from ${reservationId}`);
        
        return true;
    }, [userPoints.reservations]);
    
    /**
     * Commit a reservation (complete transaction - deduct points)
     */
    const commitReservation = useCallback((reservationId: string): boolean => {
        const reservation = userPoints.reservations.get(reservationId);
        if (!reservation) {
            if (DEBUG()) console.log(`[WalletContext] Commit failed: reservation ${reservationId} not found`);
            return false;
        }
        
        setUserPoints(prev => {
            const newReservations = new Map(prev.reservations);
            newReservations.delete(reservationId);
            
            return {
                ...prev,
                total: prev.total - reservation.amount,
                reserved: prev.reserved - reservation.amount,
                reservations: newReservations,
                lastTransaction: new Date()
            };
        });
        
        if (DEBUG()) console.log(`[WalletContext] Committed ${reservation.amount} points from ${reservationId}`);
        
        return true;
    }, [userPoints.reservations]);
    
    /**
     * Add points (e.g., from rewards)
     */
    const addPoints = useCallback((amount: number, reason: string): void => {
        setUserPoints(prev => ({
            ...prev,
            total: prev.total + amount,
            available: prev.available + amount,
            lastTransaction: new Date()
        }));
        
        if (DEBUG()) console.log(`[WalletContext] Added ${amount} points:`, reason);
    }, []);
    
    /**
     * Get currently available points
     */
    const getAvailablePoints = useCallback((): number => {
        return userPoints.available;
    }, [userPoints.available]);
    
    // Update actions reference for debug triggers
    useEffect(() => {
        _walletActions = { reservePoints, releasePoints };
    }, [reservePoints, releasePoints]);
    
    const contextValue: WalletContextValue = {
        userPoints,
        reservePoints,
        releasePoints,
        commitReservation,
        addPoints,
        getAvailablePoints
    };
    
    return (
        <WalletContext.Provider value={contextValue}>
            {children}
        </WalletContext.Provider>
    );
};

// ==========================================
// HOOK
// ==========================================
export const useWallet = (): WalletContextValue => {
    const context = useContext(WalletContext);
    if (!context) {
        throw new Error('useWallet must be used within a WalletProvider');
    }
    return context;
};

export default WalletContext;
