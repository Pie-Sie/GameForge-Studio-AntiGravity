/**
 * Script: Create Template-Admin User in Appwrite
 * 
 * Creates a new user with email/password and assigns the 'template-admin' label.
 * 
 * Usage: npx tsx scripts/create-template-admin-user.ts
 */

import { Client, Users, ID } from 'node-appwrite';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const client = new Client()
    .setEndpoint(process.env.VITE_APPWRITE_PUBLIC_ENDPOINT!)
    .setProject(process.env.VITE_APPWRITE_PROJECT_ID!)
    .setKey(process.env.VITE_APPWRITE_API_KEY!);

const users = new Users(client);

async function createTemplateAdminUser() {
    const email = 'template-admin@gameforge.com';
    const password = 'template_admin_password';
    const name = 'Template Admin';

    console.log('🔧 Creating Template-Admin User in Appwrite...\n');
    console.log(`   Email: ${email}`);
    console.log(`   Password: ${password}`);
    console.log(`   Name: ${name}`);
    console.log('');

    try {
        // Check if user already exists
        const existingUsers = await users.list([`equal("email", ["${email}"])`]);
        
        if (existingUsers.total > 0) {
            const existingUser = existingUsers.users[0];
            console.log(`⚠️  User already exists: ${existingUser.$id}`);
            
            // Update labels if needed (no hyphens allowed in Appwrite labels)
            const currentLabels = existingUser.labels || [];
            if (!currentLabels.includes('templateadmin')) {
                console.log('   Adding "templateadmin" label...');
                await users.updateLabels(existingUser.$id, [...currentLabels, 'templateadmin']);
                console.log('✅ Label added successfully!');
            } else {
                console.log('✅ User already has "templateadmin" label.');
            }
            return;
        }

        // Create new user
        const newUser = await users.create(
            ID.unique(),
            email,
            undefined, // phone
            password,
            name
        );

        console.log(`✅ User created: ${newUser.$id}`);

        // Add templateadmin label (no hyphens allowed in Appwrite labels)
        await users.updateLabels(newUser.$id, ['templateadmin']);
        console.log('✅ Label "templateadmin" assigned!');

        console.log('\n🎉 Template-Admin User created successfully!');
        console.log('\n   You can now login with:');
        console.log(`   Email: ${email}`);
        console.log(`   Password: ${password}`);

    } catch (error: any) {
        if (error.code === 409) {
            console.log('⚠️  User with this email already exists.');
            // Try to find and update the user
            try {
                const existingUsers = await users.list();
                const existingUser = existingUsers.users.find(u => u.email === email);
                if (existingUser) {
                    console.log(`   Found user: ${existingUser.$id}`);
                    const currentLabels = existingUser.labels || [];
                    if (!currentLabels.includes('templateadmin')) {
                        await users.updateLabels(existingUser.$id, [...currentLabels, 'templateadmin']);
                        console.log('✅ Label "templateadmin" added to existing user!');
                    }
                }
            } catch (e) {
                console.error('❌ Could not update existing user:', e);
            }
        } else {
            console.error('❌ Error creating user:', error.message || error);
            console.error('   Code:', error.code);
            console.error('   Type:', error.type);
        }
    }
}

createTemplateAdminUser();
