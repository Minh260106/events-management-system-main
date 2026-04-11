const sql = require('mssql');
const dbName = process.env.DB_NAME || 'EventManagementDB';

const configs = [
    {
        name: 'Windows Authentication',
        server: 'localhost\\SQLEXPRESS',
        database: dbName,
        authentication: {
            type: 'default',
            options: {
                userName: undefined,
                password: undefined
            }
        },
        options: { encrypt: false, trustServerCertificate: true },
        connectionTimeout: 10000
    },
    {
        name: 'Named Instance - SQLEXPRESS',
        server: 'localhost\\SQLEXPRESS',
        database: dbName,
        user: 'sa',
        password: 'Minh26012006',
        options: { encrypt: false, trustServerCertificate: true },
        connectionTimeout: 10000
    },
    {
        name: 'Port 1433',
        server: 'localhost',
        port: 1433,
        database: dbName,
        user: 'sa',
        password: 'Minh26012006',
        options: { encrypt: false, trustServerCertificate: true },
        connectionTimeout: 10000
    },
    {
        name: '127.0.0.1 Named Instance',
        server: '127.0.0.1\\SQLEXPRESS',
        database: dbName,
        user: 'sa',
        password: 'Minh26012006',
        options: { encrypt: false, trustServerCertificate: true },
        connectionTimeout: 10000
    }
];

async function test() {
    for (const config of configs) {
        try {
            console.log(`\nTrying: ${config.name}...`);
            const pool = await sql.connect(config);
            console.log('Connected!');
            
            const result = await pool.query`
                SELECT TABLE_NAME 
                FROM INFORMATION_SCHEMA.TABLES 
                WHERE TABLE_TYPE = 'BASE TABLE'
            `;
            
            console.log(`Tables in ${dbName}:`);
            result.recordset.forEach(r => console.log('  -', r.TABLE_NAME));
            
            await pool.close();
            console.log('\n✅ Use this configuration!');
            process.exit(0);
        } catch (error) {
            console.log(`Failed: ${error.message}`);
            try { await sql.close(); } catch (e) {}
        }
    }
    
    console.log('\n❌ All connection attempts failed.');
    console.log('Please check:');
    console.log('  1. SQL Server is running');
    console.log('  2. TCP/IP is enabled in SQL Server Configuration Manager');
    console.log(`  3. Database "${dbName}" exists`);
    console.log('  4. Username/password is correct or use Windows Authentication');
    process.exit(1);
}

test();
