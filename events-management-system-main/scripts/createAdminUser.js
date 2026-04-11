const sql = require('mssql');
const bcrypt = require('bcryptjs');

const dbServer = process.env.DB_SERVER || 'localhost';
const dbInstance = process.env.DB_INSTANCE || 'SQLEXPRESS';

const dbConfig = {
    server: dbServer,
    database: process.env.DB_NAME || 'EventManagementDB',
    user: process.env.DB_USER || 'sa',
    password: process.env.DB_PASSWORD || 'Minh26012006',
    options: {
        encrypt: false,
        trustServerCertificate: true,
        enableArithAbort: true,
        instanceName: dbInstance
    },
    connectionTimeout: 30000,
    requestTimeout: 30000
};

async function createAdminUser() {
    let pool;
    try {
        pool = await sql.connect(dbConfig);
        console.log('✅ Connected to SQL Server');

        // Hash passwords
        const adminPassword = await bcrypt.hash('Minh26012006', 10);
        const userPassword = await bcrypt.hash('user123', 10);

        const users = [
            { FullName: 'Admin User', Email: 'chuducngocminh2606@gmail.com', Phone: '+84-900-000-001', password: adminPassword },
            { FullName: 'Regular User', Email: 'user@demo.com', Phone: '+84-900-000-002', password: userPassword }
        ];

        console.log('📝 Creating/Updating admin and test users...');
        
        for (const user of users) {
            // Upsert user to avoid breaking existing foreign-key relationships.
            const result = await pool.request()
                .input('name', sql.NVarChar, user.FullName)
                .input('email', sql.NVarChar, user.Email)
                .input('phone', sql.NVarChar, user.Phone)
                .input('password', sql.NVarChar, user.password)
                .query(`
                    MERGE Customer AS target
                    USING (SELECT @email AS Email) AS source
                    ON target.Email = source.Email
                    WHEN MATCHED THEN
                        UPDATE SET
                            FullName = @name,
                            Phone = @phone,
                            PasswordHash = @password
                    WHEN NOT MATCHED THEN
                        INSERT (FullName, Email, Phone, PasswordHash)
                        VALUES (@name, @email, @phone, @password)
                    OUTPUT INSERTED.CustomerID, INSERTED.FullName, INSERTED.Email;
                `);

            const newUser = result.recordset[0];
            console.log(`✅ Created: ${newUser.Email} (ID: ${newUser.CustomerID})`);
        }

        console.log('\n🔐 Login Credentials:');
        console.log('  Admin: chuducngocminh2606@gmail.com / Minh26012006');
        console.log('  User:  user@demo.com / user123');
        console.log('\n✨ You can now login to the application!');

    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        if (pool) {
            await pool.close();
        }
    }
}

createAdminUser();
