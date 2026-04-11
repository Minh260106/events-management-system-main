const sql = require('mssql');

const config = {
    server: 'localhost',
    port: 1433,
    database: 'EventManagementDB',
    user: 'sa',
    password: 'Minh26012006',
    options: { encrypt: false, trustServerCertificate: true }
};

(async () => {
    try {
        const pool = new sql.ConnectionPool(config);
        await pool.connect();
        
        const result = await pool.request().query(`
            SELECT TABLE_NAME 
            FROM INFORMATION_SCHEMA.TABLES 
            WHERE TABLE_TYPE = 'BASE TABLE'
            ORDER BY TABLE_NAME
        `);
        
        console.log('📋 Tables in EventManagementDB:\n');
        result.recordset.forEach(row => {
            console.log(`  - ${row.TABLE_NAME}`);
        });
        
        await pool.close();
    } catch(e) { 
        console.error('Error:', e.message); 
    }
})();
