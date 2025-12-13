import React, { useState, useEffect } from 'react';
import { EventBus } from '../../ecs/EventBus';
import { WidgetManifest } from '../../types/SelfManifest';
import { WidgetRegistry } from '../../services/WidgetRegistry';
import { NodePropertyTemplateService } from '../../services/NodePropertyTemplateService';

/**
 * ProfileWidget (Character Stats) - Gaming-Specific RPG Character Profile
 * 
 * Displays complete character profile with:
 * - Core Stats: HP, STR, AGILITY, INTELLIGENCE, MANA, LUCK, STAMINA
 * - Character Info: Profile Image, Experience, Level
 * - Multi-Node Integration: Each stat can connect to separate node
 * 
 * Complexity: HIGH (Multiple node subscriptions, complex layout)
 * Use Case: RPG Character Screen, Stats Overview, Player Profile
 * 
 * @example
 * // Template Admin Usage:
 * // 1. Windows Editor → Design Profile Panel (Stats Layout, Colors)
 * // 2. Logic Graph → Create StatNode for each attribute (HP, STR, etc.)
 * // 3. UI Editor → Place ProfileWidget in Character Screen
 * // 4. Inspector → Connect each stat property to corresponding StatNode
 * // 5. Test → Equipment changes update stats via EventBus
 */

interface ProfileStat {
    name: string;
    value: number;
    label: string;
    color: string;
}

interface ProfileWidgetProps {
    widgetId: string;
    
    // Character Info
    characterName?: string;
    profileImageUrl?: string;
    level?: number;
    experience?: number;
    experienceMax?: number;
    
    // Core Stats (Manual Mode Values)
    hp?: number;
    str?: number;
    agility?: number;
    intelligence?: number;
    mana?: number;
    luck?: number;
    stamina?: number;
    
    // Node Integration (Separate Nodes for each stat)
    nodeMode?: 'manual' | 'nodes';
    hpNodeId?: string;
    strNodeId?: string;
    agilityNodeId?: string;
    intelligenceNodeId?: string;
    manaNodeId?: string;
    luckNodeId?: string;
    staminaNodeId?: string;
    levelNodeId?: string;
    experienceNodeId?: string;
    
    // Display Options
    showProfileImage?: boolean;
    showExperience?: boolean;
    showLevel?: boolean;
    statLayout?: 'grid' | 'list';
    
    // Styles
    styles?: {
        colors?: Array<{name: string; value: any}>;
        sizing?: Array<{name: string; value: any}>;
        typography?: Array<{name: string; value: any}>;
        spacing?: Array<{name: string; value: any}>;
    };
}

const ProfileWidget: React.FC<ProfileWidgetProps> = ({
    widgetId,
    characterName = 'Hero',
    profileImageUrl = '',
    level = 1,
    experience = 0,
    experienceMax = 100,
    hp = 100,
    str = 10,
    agility = 10,
    intelligence = 10,
    mana = 50,
    luck = 5,
    stamina = 100,
    nodeMode = 'manual',
    hpNodeId = '',
    strNodeId = '',
    agilityNodeId = '',
    intelligenceNodeId = '',
    manaNodeId = '',
    luckNodeId = '',
    staminaNodeId = '',
    levelNodeId = '',
    experienceNodeId = '',
    showProfileImage = true,
    showExperience = true,
    showLevel = true,
    statLayout = 'grid',
    styles = {}
}) => {
    // State for all stats
    const [stats, setStats] = useState<ProfileStat[]>([
        { name: 'hp', value: hp, label: 'HP', color: '#e74c3c' },
        { name: 'str', value: str, label: 'STR', color: '#e67e22' },
        { name: 'agility', value: agility, label: 'AGI', color: '#f39c12' },
        { name: 'intelligence', value: intelligence, label: 'INT', color: '#3498db' },
        { name: 'mana', value: mana, label: 'MANA', color: '#9b59b6' },
        { name: 'luck', value: luck, label: 'LUCK', color: '#1abc9c' },
        { name: 'stamina', value: stamina, label: 'STA', color: '#2ecc71' }
    ]);
    
    const [currentLevel, setCurrentLevel] = useState(level);
    const [currentExp, setCurrentExp] = useState(experience);
    const [maxExp, setMaxExp] = useState(experienceMax);

    // Sync with props when in MANUAL mode
    useEffect(() => {
        if (nodeMode === 'manual') {
            setStats([
                { name: 'hp', value: hp, label: 'HP', color: '#e74c3c' },
                { name: 'str', value: str, label: 'STR', color: '#e67e22' },
                { name: 'agility', value: agility, label: 'AGI', color: '#f39c12' },
                { name: 'intelligence', value: intelligence, label: 'INT', color: '#3498db' },
                { name: 'mana', value: mana, label: 'MANA', color: '#9b59b6' },
                { name: 'luck', value: luck, label: 'LUCK', color: '#1abc9c' },
                { name: 'stamina', value: stamina, label: 'STA', color: '#2ecc71' }
            ]);
            setCurrentLevel(level);
            setCurrentExp(experience);
            setMaxExp(experienceMax);
        }
    }, [nodeMode, hp, str, agility, intelligence, mana, luck, stamina, level, experience, experienceMax]);

    // Node Integration (Separate Nodes for each stat)
    useEffect(() => {
        if (nodeMode === 'manual') return;

        const eventBus = EventBus.getInstance();
        const callbacks: Array<{ event: string; callback: any }> = [];

        // Helper to subscribe to stat nodes
        const subscribeStat = (nodeId: string, statName: string) => {
            if (!nodeId) return;
            
            const callback = (data: any) => {
                setStats(prev => prev.map(s => 
                    s.name === statName ? { ...s, value: data.value || data.current || 0 } : s
                ));
            };
            const eventName = `node:state:${nodeId}`;
            eventBus.subscribe(eventName, callback);
            callbacks.push({ event: eventName, callback });
        };

        // Subscribe to all stat nodes
        subscribeStat(hpNodeId, 'hp');
        subscribeStat(strNodeId, 'str');
        subscribeStat(agilityNodeId, 'agility');
        subscribeStat(intelligenceNodeId, 'intelligence');
        subscribeStat(manaNodeId, 'mana');
        subscribeStat(luckNodeId, 'luck');
        subscribeStat(staminaNodeId, 'stamina');

        // Subscribe to level node
        if (levelNodeId) {
            const callback = (data: any) => {
                setCurrentLevel(data.value || 1);
            };
            const eventName = `node:state:${levelNodeId}`;
            eventBus.subscribe(eventName, callback);
            callbacks.push({ event: eventName, callback });
        }

        // Subscribe to experience node
        if (experienceNodeId) {
            const callback = (data: any) => {
                setCurrentExp(data.current || data.value || 0);
                if (data.max !== undefined) setMaxExp(data.max);
            };
            const eventName = `node:state:${experienceNodeId}`;
            eventBus.subscribe(eventName, callback);
            callbacks.push({ event: eventName, callback });
        }

        return () => {
            callbacks.forEach(({ event, callback }) => {
                eventBus.unsubscribe(event, callback);
            });
        };
    }, [nodeMode, hpNodeId, strNodeId, agilityNodeId, intelligenceNodeId, manaNodeId, luckNodeId, staminaNodeId, levelNodeId, experienceNodeId]);

    // Extract styles
    const getStyleValue = (category: 'colors' | 'sizing' | 'typography' | 'spacing', name: string, defaultValue: any) => {
        const styleArray = styles?.[category];
        if (!styleArray) return defaultValue;
        const prop = styleArray.find((s: any) => s.name === name);
        return prop?.value ?? defaultValue;
    };

    const containerWidth = getStyleValue('sizing', 'width', '320px');
    const containerBg = getStyleValue('colors', 'backgroundColor', '#1a1a1a');
    const borderRadius = getStyleValue('colors', 'borderRadius', '8px');
    const textColor = getStyleValue('colors', 'textColor', '#e0e0e0');
    const labelColor = getStyleValue('colors', 'labelColor', '#aaa');
    const padding = getStyleValue('spacing', 'padding', '16px');
    const fontSize = getStyleValue('typography', 'fontSize', '14px');
    const headingSize = getStyleValue('typography', 'headingSize', '18px');

    // Calculate experience percentage
    const expPercentage = maxExp > 0 ? (currentExp / maxExp) * 100 : 0;

    return (
        <div style={{
            width: containerWidth,
            backgroundColor: containerBg,
            borderRadius,
            padding,
            color: textColor,
            fontFamily: 'Inter, sans-serif',
            border: '1px solid #333'
        }}>
            {/* Header: Profile Image + Name + Level */}
            <div style={{
                display: 'flex',
                alignItems: 'center',
                marginBottom: '16px',
                gap: '12px'
            }}>
                {showProfileImage && profileImageUrl && (
                    <img 
                        src={profileImageUrl} 
                        alt={characterName}
                        style={{
                            width: '60px',
                            height: '60px',
                            borderRadius: '50%',
                            objectFit: 'cover',
                            border: '2px solid #444'
                        }}
                    />
                )}
                
                <div style={{ flex: 1 }}>
                    <div style={{ 
                        fontSize: headingSize, 
                        fontWeight: 'bold',
                        marginBottom: '4px'
                    }}>
                        {characterName}
                    </div>
                    
                    {showLevel && (
                        <div style={{ 
                            fontSize, 
                            color: labelColor 
                        }}>
                            Level {currentLevel}
                        </div>
                    )}
                </div>
            </div>

            {/* Experience Bar */}
            {showExperience && (
                <div style={{ marginBottom: '16px' }}>
                    <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '12px',
                        color: labelColor,
                        marginBottom: '4px'
                    }}>
                        <span>Experience</span>
                        <span>{currentExp} / {maxExp}</span>
                    </div>
                    
                    <div style={{
                        width: '100%',
                        height: '8px',
                        backgroundColor: '#2a2a2a',
                        borderRadius: '4px',
                        overflow: 'hidden'
                    }}>
                        <div style={{
                            width: `${Math.min(100, expPercentage)}%`,
                            height: '100%',
                            backgroundColor: '#3498db',
                            transition: 'width 0.3s ease'
                        }} />
                    </div>
                </div>
            )}

            {/* Stats Grid/List */}
            <div style={{
                display: statLayout === 'grid' ? 'grid' : 'flex',
                gridTemplateColumns: statLayout === 'grid' ? 'repeat(2, 1fr)' : undefined,
                flexDirection: statLayout === 'list' ? 'column' : undefined,
                gap: '8px'
            }}>
                {stats.map(stat => (
                    <div 
                        key={stat.name}
                        style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '8px 12px',
                            backgroundColor: '#252525',
                            borderRadius: '4px',
                            border: `1px solid ${stat.color}20`
                        }}
                    >
                        <span style={{ 
                            fontSize, 
                            color: labelColor,
                            fontWeight: '600'
                        }}>
                            {stat.label}
                        </span>
                        
                        <span style={{ 
                            fontSize: headingSize, 
                            fontWeight: 'bold',
                            color: stat.color
                        }}>
                            {stat.value}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
};

// Widget Manifest
export const WIDGET_MANIFEST: WidgetManifest = {
    id: 'profile-widget',
    name: 'Profile Widget (Character Stats)',
    description: 'Complete RPG character profile with HP, STR, AGILITY, INTELLIGENCE, MANA, LUCK, STAMINA, Profile Image, Experience, Level. Multi-Node Integration for dynamic stat updates.',
    category: 'Functional',
    properties: [
        // Character Info
        { name: 'characterName', type: 'string', label: 'Character Name', defaultValue: 'Hero' },
        { name: 'profileImageUrl', type: 'string', label: 'Profile Image URL', defaultValue: '' },
        { name: 'level', type: 'number', label: 'Level', defaultValue: 1 },
        { name: 'experience', type: 'number', label: 'Current XP', defaultValue: 0 },
        { name: 'experienceMax', type: 'number', label: 'Max XP', defaultValue: 100 },
        
        // Core Stats
        { name: 'hp', type: 'number', label: 'HP', defaultValue: 100 },
        { name: 'str', type: 'number', label: 'Strength', defaultValue: 10 },
        { name: 'agility', type: 'number', label: 'Agility', defaultValue: 10 },
        { name: 'intelligence', type: 'number', label: 'Intelligence', defaultValue: 10 },
        { name: 'mana', type: 'number', label: 'Mana', defaultValue: 50 },
        { name: 'luck', type: 'number', label: 'Luck', defaultValue: 5 },
        { name: 'stamina', type: 'number', label: 'Stamina', defaultValue: 100 },
        
        // Node Integration
        { name: 'nodeMode', type: 'select', label: 'Node Mode', defaultValue: 'manual', options: ['manual', 'nodes'], optionLabels: ['Manual (Static)', 'Node Integration'] },
        { name: 'hpNodeId', type: 'string', label: 'HP Node ID', defaultValue: '' },
        { name: 'strNodeId', type: 'string', label: 'STR Node ID', defaultValue: '' },
        { name: 'agilityNodeId', type: 'string', label: 'AGI Node ID', defaultValue: '' },
        { name: 'intelligenceNodeId', type: 'string', label: 'INT Node ID', defaultValue: '' },
        { name: 'manaNodeId', type: 'string', label: 'MANA Node ID', defaultValue: '' },
        { name: 'luckNodeId', type: 'string', label: 'LUCK Node ID', defaultValue: '' },
        { name: 'staminaNodeId', type: 'string', label: 'STA Node ID', defaultValue: '' },
        { name: 'levelNodeId', type: 'string', label: 'Level Node ID', defaultValue: '' },
        { name: 'experienceNodeId', type: 'string', label: 'Experience Node ID', defaultValue: '' },
        
        // Display Options
        { name: 'showProfileImage', type: 'boolean', label: 'Show Profile Image', defaultValue: true },
        { name: 'showExperience', type: 'boolean', label: 'Show Experience Bar', defaultValue: true },
        { name: 'showLevel', type: 'boolean', label: 'Show Level', defaultValue: true },
        { name: 'statLayout', type: 'select', label: 'Stat Layout', defaultValue: 'grid', options: ['grid', 'list'], optionLabels: ['Grid (2 columns)', 'List (vertical)'] },
        
        // Advanced
        { name: 'enableCollisionDetection', type: 'boolean', label: 'Collision Detection', category: 'Advanced', defaultValue: false, description: 'Verhindert Überlappung mit anderen Widgets beim Drag & Drop' }
    ],
    styles: {
        colors: [
            { name: 'backgroundColor', type: 'color', label: 'Background Color', defaultValue: '#1a1a1a', description: 'Container background.' },
            { name: 'borderRadius', type: 'string', label: 'Border Radius', defaultValue: '8px', description: 'Corner rounding.' },
            { name: 'textColor', type: 'color', label: 'Text Color', defaultValue: '#e0e0e0', description: 'Main text color.' },
            { name: 'labelColor', type: 'color', label: 'Label Color', defaultValue: '#aaa', description: 'Label text color.' },
        ],
        typography: [
            { name: 'fontSize', type: 'string', label: 'Font Size', defaultValue: '14px', description: 'Base font size.' },
            { name: 'headingSize', type: 'string', label: 'Heading Size', defaultValue: '18px', description: 'Character name and stat values.' },
        ],
        sizing: [
            { name: 'width', type: 'string', label: 'Width', defaultValue: '320px', description: 'Container width.' },
        ],
        spacing: [
            { name: 'padding', type: 'string', label: 'Padding', defaultValue: '16px', description: 'Inner spacing.' },
        ],
    },
    version: '1.0.0',
    author: 'GameForge Studio',
};

// Auto-Register Widget
WidgetRegistry.register(WIDGET_MANIFEST, ProfileWidget);

export default ProfileWidget;
