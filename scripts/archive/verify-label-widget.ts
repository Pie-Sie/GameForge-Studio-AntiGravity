/**
 * Verify Label Widget Registration
 * Tests:
 * 1. Database: Label widget exists in WIDGETS collection
 * 2. WidgetRegistry: Label widget is registered (runtime check via import)
 */

import { Client, Databases, Query } from 'node-appwrite';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const client = new Client();
const databases = new Databases(client);

client
    .setEndpoint(process.env.VITE_APPWRITE_PUBLIC_ENDPOINT || '')
    .setProject(process.env.VITE_APPWRITE_PROJECT_ID || '')
    .setKey(process.env.VITE_APPWRITE_API_KEY || '');

const DATABASE_ID = 'gameforge-db';
const WIDGETS_COLLECTION_ID = 'widgets';

async function verifyLabelWidget() {
    console.log('🔍 Verifying Label Widget Registration...\n');

    try {
        // 1. Check Database
        console.log('📦 Database Check:');
        const response = await databases.listDocuments(
            DATABASE_ID,
            WIDGETS_COLLECTION_ID,
            [Query.equal('id', 'label')]
        );

        if (response.documents.length === 0) {
            console.log('❌ Label widget NOT found in database');
            console.log('   Run: npx tsx scripts/seed-label-widget.ts');
            return;
        }

        const labelWidget = response.documents[0] as any;
        console.log('✅ Label widget found in database');
        console.log(`   - ID: ${labelWidget.id}`);
        console.log(`   - Name: ${labelWidget.name}`);
        console.log(`   - Category: ${labelWidget.category}`);
        console.log(`   - Description: ${labelWidget.description}`);

        // 2. Check Properties
        console.log('\n📋 Properties Check:');
        const properties = JSON.parse(labelWidget.properties || '[]');
        console.log(`   Found ${properties.length} properties:`);
        properties.forEach((prop: any) => {
            console.log(`   - ${prop.name} (${prop.type}): ${prop.defaultValue}`);
        });

        // 3. Check Styles
        console.log('\n🎨 Styles Check:');
        const styles = JSON.parse(labelWidget.styles || '{}');
        const styleCategories = Object.keys(styles);
        console.log(`   Found ${styleCategories.length} style categories:`);
        styleCategories.forEach(cat => {
            console.log(`   - ${cat}: ${styles[cat].length} style properties`);
        });

        // 4. Runtime Check (WidgetRegistry)
        console.log('\n🔧 Runtime Check:');
        console.log('   WidgetRegistry check requires running app');
        console.log('   Open browser console and check for:');
        console.log('   - "[LabelWidget] 🔧 Self-registering in WidgetRegistry..."');
        console.log('   - "[LabelWidget] ✅ Registered successfully"');
        console.log('   Then run: WidgetRegistry.has("label") // Should return true');

        console.log('\n✅ Database verification COMPLETE!');
        console.log('\n📝 Next Steps:');
        console.log('   1. Open http://localhost:3000 in browser');
        console.log('   2. Check browser console for registration messages');
        console.log('   3. Test drag-drop from "Add Widget" menu');

    } catch (error: any) {
        console.error('❌ Error verifying Label widget:', error.message);
        if (error.code === 401) {
            console.log('\n💡 Tip: Check APPWRITE_API_KEY in .env file');
        }
    }
}

verifyLabelWidget();
