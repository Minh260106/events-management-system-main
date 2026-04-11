const { MongoClient } = require('mongodb');
const bcryptjs = require('bcryptjs');

const uri = "mongodb+srv://eventmanagementuser:zâzzazamuza@cluster0.qzzflwg.mongodb.net/?appName=Cluster0";

async function seedAdminUsers() {
    let client;
    try {
        console.log('🔄 Connecting to MongoDB...');
        client = new MongoClient(uri);
        await client.connect();
        
        const db = client.db('event-management');
        const usersCollection = db.collection('users');

        console.log('🗑️  Clearing existing users...');
        await usersCollection.deleteMany({});

        // Hash passwords with bcryptjs
        const adminPassword = await bcryptjs.hash('admin123', 12);
        const userPassword = await bcryptjs.hash('user123', 12);

        const users = [
            {
                email: 'admin@demo.com',
                password: adminPassword,
                name: 'Admin User',
                role: 'admin',
                createdAt: new Date(),
                updatedAt: new Date()
            },
            {
                email: 'user@demo.com',
                password: userPassword,
                name: 'Regular User',
                role: 'user',
                createdAt: new Date(),
                updatedAt: new Date()
            },
            {
                email: 'test@email.com',
                password: userPassword,
                name: 'Test User',
                role: 'user',
                createdAt: new Date(),
                updatedAt: new Date()
            }
        ];

        console.log('📝 Seeding admin and test users...');
        const result = await usersCollection.insertMany(users);
        
        console.log('\n✅ Users created successfully!');
        console.table(users.map(u => ({ email: u.email, name: u.name, role: u.role })));

        console.log('\n🔐 Login Credentials:');
        console.log('  Admin: admin@demo.com / admin123');
        console.log('  User:  user@demo.com / user123');
        console.log('  Test:  test@email.com / user123');

    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        if (client) {
            await client.close();
            console.log('\n✅ MongoDB connection closed');
        }
    }
}

seedAdminUsers();
