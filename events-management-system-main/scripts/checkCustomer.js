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
        
        console.log('🔍 Checking customer lookup by email...\n');
        
        const result = await pool.request()
            .input('email', 'user1@test.com')
            .query(`SELECT TOP 1 CustomerID, FullName, Email FROM CUSTOMER WHERE Email = @email`);
        
        if (result.recordset.length > 0) {
            const cust = result.recordset[0];
            console.log('✅ Customer found:');
            console.log(`  ID: ${cust.CustomerID}`);
            console.log(`  Email: ${cust.Email}`);
            console.log(`  Name: ${cust.FullName}\n`);
            
            // Now check registration
            const regResult = await pool.request()
                .input('regId', 10)
                .query(`SELECT TOP 1 CustomerID, RegistrationID FROM REGISTRATION WHERE RegistrationID = @regId`);
            
            if (regResult.recordset.length > 0) {
                const reg = regResult.recordset[0];
                console.log('✅ Registration found:');
                console.log(`  ID: ${reg.RegistrationID}`);
                console.log(`  Customer ID: ${reg.CustomerID}\n`);
                
                if (Number(cust.CustomerID) === Number(reg.CustomerID)) {
                    console.log('✅ Customer matches registration owner');
                } else {
                    console.log('❌ Customer does NOT match registration owner');
                }
            }
        } else {
            console.log('❌ Customer not found');
        }
        
        await pool.close();
    } catch(e) { 
        console.error('Error:', e.message); 
    }
})();
