// config/sqlServer.js
const sql = require('mssql');

const dbServer = process.env.DB_SERVER || 'localhost';
const dbPort = parseInt(process.env.DB_PORT) || 1433;
const dbInstance = process.env.DB_INSTANCE || 'SQLEXPRESS';

const dbConfig = {
    server: dbServer,
    port: dbPort,
    database: process.env.DB_NAME || 'EventManagementDB',
    user: process.env.DB_USER || 'sa',
    password: process.env.DB_PASSWORD || 'Minh26012006',
    options: {
        encrypt: false,
        trustServerCertificate: true,
        enableArithAbort: true,
        useUTC: true,
        tdsVersion: '7_4',
        appName: 'EventManagementSystem'
    },
    connectionTimeout: 25000,
    requestTimeout: 30000,
    pool: {
        min: 1,
        max: 10,
        idleTimeoutMillis: 30000
    }
};

// Global pool management
let globalWithPool = global;
globalWithPool.sqlPool = globalWithPool.sqlPool || null;

async function getSQLPool() {
    // Return existing connected pool
    if (globalWithPool.sqlPool && globalWithPool.sqlPool.connected) {
        return globalWithPool.sqlPool;
    }

    // Close old pool
    if (globalWithPool.sqlPool) {
        try {
            await globalWithPool.sqlPool.close();
        } catch (e) {
            console.warn('⚠ Warning closing previous pool:', e.message);
        }
        globalWithPool.sqlPool = null;
    }

    const maxRetries = 5;
    let lastError = null;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
        try {
            console.log(`\n🔄 SQL Server Connection Attempt ${attempt + 1}/${maxRetries}`);
            console.log(`   Server: ${dbServer}:${dbPort}`);
            console.log(`   Database: ${dbConfig.database}`);
            console.log(`   Port: ${dbPort}`);
            console.log(`   Instance: ${dbInstance}`);
            
            globalWithPool.sqlPool = await sql.connect(dbConfig);
            
            console.log('✅ SQL Server connection established!');
            
            // Test connection
            try {
                const request = new sql.Request(globalWithPool.sqlPool);
                await request.query('SELECT 1 as test');
                console.log('✅ Connection test passed\n');
            } catch (e) {
                console.warn('⚠ Connection test failed but pool created:', e.message);
            }
            
            return globalWithPool.sqlPool;
            
        } catch (error) {
            lastError = error;
            console.error(`❌ Attempt ${attempt + 1} failed:`, error.message);
            
            globalWithPool.sqlPool = null;
            
            if (attempt < maxRetries - 1) {
                const waitTime = Math.pow(2, attempt) * 1000;
                console.log(`⏳ Retrying in ${waitTime}ms...\n`);
                await new Promise(resolve => setTimeout(resolve, waitTime));
            }
        }
    }

    // All retries failed
    console.error('\n❌ SQL Server connection FAILED');
    console.error('Troubleshooting:');
    console.error('  - Is SQL Server running?');
    console.error('  - Check instance name:', dbInstance);
    console.error('  - Check credentials:', dbConfig.user);
    console.error('  - Check port:', dbPort);
    console.error('  - Check .env file settings');
    console.error('\nError:', lastError.message);
    
    throw lastError;
}

module.exports = {
    getSQLPool,
    sql
};
