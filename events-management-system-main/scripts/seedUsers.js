// scripts/seedUsers.js
// Run: node scripts/seedUsers.js

const { MongoClient } = require('mongodb');
const bcrypt = require('bcryptjs');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017';

async function hashPassword(password) {
    return bcrypt.hash(password, 12);
}

async function seedUsers() {
    let client;
    
    try {
        console.log('Connecting to MongoDB...');
        client = await MongoClient.connect(MONGODB_URI);
        const db = client.db('event-management');
        
        console.log('Connected to MongoDB successfully!');
        
        // Check if users already exist
        const existingAdmin = await db.collection('users').findOne({ email: 'admin@demo.com' });
        
        if (existingAdmin) {
            console.log('Demo users already exist. Skipping seed.');
            return;
        }
        
        // Create demo users
        const users = [
            {
                name: 'Admin User',
                email: 'admin@demo.com',
                password: await hashPassword('password'),
                role: 'admin',
                createdAt: new Date(),
                updatedAt: new Date()
            },
            {
                name: 'Regular User',
                email: 'user@demo.com',
                password: await hashPassword('password'),
                role: 'user',
                createdAt: new Date(),
                updatedAt: new Date()
            }
        ];
        
        console.log('Creating demo users...');
        const result = await db.collection('users').insertMany(users);
        
        console.log(`✅ Created ${result.insertedCount} demo users:`);
        console.log('   - admin@demo.com (password: password) - Admin role');
        console.log('   - user@demo.com (password: password) - User role');
        
        console.log('\n🎉 User seeding completed successfully!');
        
    } catch (error) {
        console.error('❌ Error seeding users:', error);
    } finally {
        if (client) {
            await client.close();
            console.log('MongoDB connection closed.');
        }
    }
}

seedUsers();
