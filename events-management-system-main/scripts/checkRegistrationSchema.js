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
            SELECT COLUMN_NAME, DATA_TYPE 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_NAME = 'REGISTRATION' 
            ORDER BY ORDINAL_POSITION
        `);
        console.log('📋 REGISTRATION table columns:');
        result.recordset.forEach(col => console.log(`  - ${col.COLUMN_NAME}: ${col.DATA_TYPE}`));
        await pool.close();
    } catch(e) { console.error('Error:', e.message); }
})();
