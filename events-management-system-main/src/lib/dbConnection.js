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
        tdsVersion: '7_4'
    },
    connectionTimeout: 25000,
    requestTimeout: 30000,
    pool: {
        min: 1,
        max: 10,
        idleTimeoutMillis: 30000
    }
};

let globalWithPool = global;
globalWithPool.sqlPool = globalWithPool.sqlPool || null;
globalWithPool.retryCount = globalWithPool.retryCount || 0;

async function getDBConnection() {
    try {
        // Check existing connection
        if (globalWithPool.sqlPool && globalWithPool.sqlPool.connected) {
            globalWithPool.retryCount = 0;
            return globalWithPool.sqlPool;
        }

        // Close old pool
        if (globalWithPool.sqlPool) {
            try {
                await globalWithPool.sqlPool.close();
            } catch (e) {
                console.warn('⚠ Warning closing old pool:', e.message);
            }
        }

        // Retry logic with exponential backoff
        const maxRetries = 5;
        let lastError;

        for (let attempt = 0; attempt < maxRetries; attempt++) {
            try {
                console.log(`\n🔄 SQL Server Connection (Attempt ${attempt + 1}/${maxRetries})`);
                console.log(`   Server: ${dbServer}:${dbPort}`);
                console.log(`   Database: ${dbConfig.database}`);
                
                globalWithPool.sqlPool = await sql.connect(dbConfig);
                
                console.log('✅ SQL Server connected successfully!');
                
                // Test connection
                const request = new sql.Request(globalWithPool.sqlPool);
                await request.query('SELECT 1 as test');
                console.log('✓ Connection test passed\n');
                
                globalWithPool.retryCount = 0;
                return globalWithPool.sqlPool;
            } catch (error) {
                lastError = error;
                globalWithPool.retryCount = attempt + 1;
                console.error(`❌ Attempt ${attempt + 1} failed:`, error.message);
                
                if (attempt < maxRetries - 1) {
                    const waitTime = Math.pow(2, attempt) * 1000;
                    console.log(`⏳ Retrying in ${waitTime}ms...`);
                    await new Promise(resolve => setTimeout(resolve, waitTime));
                }
            }
        }

        globalWithPool.sqlPool = null;
        console.error('\n❌ SQL Server Connection FAILED after all attempts');
        console.error('Troubleshooting:');
        console.error('  • Is SQL Server running locally?');
        console.error('  • Check .env settings: DB_SERVER, DB_PORT, DB_USER, DB_PASSWORD');
        console.error(`  • Current config: ${dbServer}:${dbPort}`);
        console.error('\nError:', lastError.message);
        throw lastError;
    } catch (error) {
        console.error('❌ Database connection failed:', error.message);
        globalWithPool.sqlPool = null;
        throw error;
    }
}

module.exports = {
    getDBConnection,
    sql
};
