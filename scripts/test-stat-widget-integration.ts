/**
 * Test Script: StatDisplayWidget + CalculateStatNode Integration
 * 
 * Tests:
 * 1. CalculateStatNode publishes node:value:${nodeId} event
 * 2. StatDisplayWidget subscribes and receives data
 * 3. Data flow works correctly
 */

import { CalculateStatNode } from '../src/core/graph/nodes/CalculateStatNode';
import { EventBus } from '../src/core/ecs/EventBus';

console.log('🧪 Testing StatDisplayWidget + CalculateStatNode Integration\n');

// Create test node
const testNode = new CalculateStatNode(100, 100);
const nodeId = testNode.nodeId;

console.log(`✅ Created CalculateStatNode with ID: ${nodeId}\n`);

// Subscribe to node:value event (simulating StatDisplayWidget)
let receivedData: any = null;

EventBus.getInstance().subscribe(`node:value:${nodeId}`, (data: any) => {
    receivedData = data;
    console.log('📨 StatDisplayWidget received data:', data);
});

// Configure node
EventBus.getInstance().publish(`node:configure:${nodeId}`, {
    statName: 'Health',
    autoCalculate: true
});

// Update values
console.log('⚙️  Setting base value to 75...');
EventBus.getInstance().publish(`node:update-base:${nodeId}`, { value: 75 });

console.log('⚙️  Setting max value to 100...');
EventBus.getInstance().publish(`node:update-max:${nodeId}`, { value: 100 });

console.log('⚙️  Setting modifier to +15...');
EventBus.getInstance().publish(`node:update-modifier:${nodeId}`, { value: 15 });

// Wait for async events
setTimeout(() => {
    console.log('\n📊 Test Results:');
    
    if (receivedData) {
        console.log('✅ node:value event was published!');
        console.log('   - value:', receivedData.value, '(expected: 90)');
        console.log('   - baseValue:', receivedData.baseValue, '(expected: 75)');
        console.log('   - modifier:', receivedData.modifier, '(expected: 15)');
        console.log('   - statName:', receivedData.statName, '(expected: Health)');
        
        // Validate
        const isValid = 
            receivedData.value === 90 &&
            receivedData.baseValue === 75 &&
            receivedData.modifier === 15 &&
            receivedData.statName === 'Health';
        
        if (isValid) {
            console.log('\n🎉 TEST PASSED! Integration works correctly!');
        } else {
            console.error('\n❌ TEST FAILED! Data values incorrect!');
        }
    } else {
        console.error('❌ TEST FAILED! No data received from CalculateStatNode!');
        console.error('   node:value:' + nodeId + ' event was not published!');
    }
}, 100);
