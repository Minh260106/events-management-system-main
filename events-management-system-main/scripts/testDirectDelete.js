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
        
        console.log('🗑️  Attempting direct SQL delete...\n');
        
        // Try to delete ticket first
        const delTicket = await pool.request()
            .input('regId', 10)
            .query(`DELETE FROM TICKET WHERE RegistrationID = @regId`);
        
        console.log(`✅ Deleted ${delTicket.rowsAffected[0]} tickets\n`);
        
        // Then delete registration
        const delReg = await pool.request()
            .input('regId', 10)
            .query(`DELETE FROM REGISTRATION WHERE RegistrationID = @regId`);
        
        console.log(`✅ Deleted ${delReg.rowsAffected[0]} registrations\n`);
        console.log('✨ Direct SQL delete successful!');
        
        // Verify deletion
        const checkResult = await pool.request()
            .input('regId', 10)
            .query(`SELECT * FROM REGISTRATION WHERE RegistrationID = @regId`);
        
        if (checkResult.recordset.length === 0) {
            console.log('✅ Registration confirmed deleted');
        }
        
        await pool.close();
    } catch(e) { 
        console.error('Error:', e.message); 
    }
})();
