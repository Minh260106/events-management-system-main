const sql = require('mssql');
const bcrypt = require('bcryptjs');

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
        
        console.log('🔍 Kiểm tra tài khoản admin...\n');
        
        // Check in Customer table
        const custResult = await pool.request()
            .input('email', 'chuducngocminh2606@gmail.com')
            .query('SELECT TOP 1 * FROM Customer WHERE Email = @email');
        
        if (custResult.recordset.length > 0) {
            const cust = custResult.recordset[0];
            console.log('✅ Tìm thấy trong Customer table:');
            console.log(`  ID: ${cust.CustomerID}`);
            console.log(`  Email: ${cust.Email}`);
            console.log(`  Name: ${cust.FullName}`);
            console.log(`  Password Hash: ${cust.PasswordHash.substring(0, 20)}...`);
            
            // Test password
            const isMatch = await bcrypt.compare('Minh26012006', cust.PasswordHash);
            console.log(`  ✅ Password match: ${isMatch}\n`);
        } else {
            console.log('❌ Không tìm thấy trong Customer table\n');
        }
        
        // Check in AdminUser table
        const adminResult = await pool.request()
            .input('email', 'chuducngocminh2606@gmail.com')
            .query('SELECT TOP 1 * FROM AdminUser WHERE Email = @email');
        
        if (adminResult.recordset.length > 0) {
            const admin = adminResult.recordset[0];
            console.log('✅ Tìm thấy trong AdminUser table:');
            console.log(`  AdminID: ${admin.AdminID}`);
            console.log(`  Email: ${admin.Email}`);
            console.log(`  Name: ${admin.FullName}`);
            console.log(`  Role: ${admin.Role}`);
            console.log(`  Password Hash: ${admin.PasswordHash.substring(0, 20)}...`);
            
            // Test password
            const isMatch = await bcrypt.compare('Minh26012006', admin.PasswordHash);
            console.log(`  ✅ Password match: ${isMatch}\n`);
            
            if (isMatch) {
                console.log('🎉 Tài khoản admin có hiệu lực!');
                console.log('📝 Có thể đăng nhập tại: http://localhost:3000/login');
            }
        } else {
            console.log('❌ Không tìm thấy trong AdminUser table\n');
        }
        
        await pool.close();
    } catch(e) { 
        console.error('❌ Error:', e.message); 
    }
})();
