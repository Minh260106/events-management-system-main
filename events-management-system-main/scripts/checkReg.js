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
        
        const result = await pool.request()
            .input('regId', 10)
            .query(`
                SELECT TOP 1 r.RegistrationID, r.CustomerID, r.EventID, c.Email, e.EventName
                FROM REGISTRATION r
                JOIN CUSTOMER c ON r.CustomerID = c.CustomerID
                JOIN EVENT e ON r.EventID = e.EventID
                WHERE r.RegistrationID = @regId
            `);
        
        if (result.recordset.length > 0) {
            const reg = result.recordset[0];
            console.log('✅ Registration found:');
            console.log(`  ID: ${reg.RegistrationID}`);
            console.log(`  Customer: ${reg.Email}`);
            console.log(`  Event: ${reg.EventName}`);
        } else {
            console.log('❌ Registration not found');
        }
        
        await pool.close();
    } catch(e) { 
        console.error('Error:', e.message); 
    }
})();
