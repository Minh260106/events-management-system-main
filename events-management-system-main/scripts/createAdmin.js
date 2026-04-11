const { MongoClient } = require('mongodb');
const bcrypt = require('bcryptjs');

const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/event-management';

async function createAdmin() {
    const client = new MongoClient(uri);
    
    try {
        await client.connect();
        console.log('Connected to MongoDB');
        
        const db = client.db('event-management');
        
        // Check if admin already exists
        const existingUser = await db.collection('users').findOne({ 
            email: 'chuducngocminh2606@gmail.com' 
        });
        
        if (existingUser) {
            console.log('Admin user already exists, updating to admin role...');
            await db.collection('users').updateOne(
                { email: 'chuducngocminh2606@gmail.com' },
                { $set: { role: 'admin', updatedAt: new Date() } }
            );
            console.log('User updated to admin successfully!');
        } else {
            // Hash password
            const hashedPassword = await bcrypt.hash('Minh26012006', 12);
            
            // Create admin user
            const adminUser = {
                email: 'chuducngocminh2606@gmail.com',
                password: hashedPassword,
                name: 'Admin',
                role: 'admin',
                createdAt: new Date(),
                updatedAt: new Date()
            };
            
            await db.collection('users').insertOne(adminUser);
            console.log('Admin user created successfully!');
        }
        
        console.log('Email: chuducngocminh2606@gmail.com');
        console.log('Password: Minh26012006');
        console.log('Role: admin');
        
    } catch (error) {
        console.error('Error:', error);
    } finally {
        await client.close();
    }
}

createAdmin();
