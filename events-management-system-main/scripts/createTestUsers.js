const sql = require('mssql');
const bcrypt = require('bcryptjs');

const sqlConfig = {
    server: 'localhost',
    port: 1433,
    database: 'EventManagementDB',
    user: 'sa',
    password: 'Minh26012006',
    options: {
        encrypt: false,
        trustServerCertificate: true,
        enableArithAbort: true,
        useUTC: true,
        tdsVersion: '7_4'
    }
};

async function getDBConnection() {
    const pool = new sql.ConnectionPool(sqlConfig);
    await pool.connect();
    return pool;
}

// Test user data
const testUsers = [
    { email: 'user1@test.com', password: 'pass123', fullName: 'Nguyen Van A' },
    { email: 'user2@test.com', password: 'pass123', fullName: 'Tran Thi B' },
    { email: 'user3@test.com', password: 'pass123', fullName: 'Pham Van C' },
    { email: 'user4@test.com', password: 'pass123', fullName: 'Hoang Thi D' },
    { email: 'user5@test.com', password: 'pass123', fullName: 'Dang Van E' }
];

async function createTestUsers() {
    let pool;
    try {
        console.log('🔧 Đang tạo tài khoản test...\n');
        
        pool = await getDBConnection();
        
        for (const user of testUsers) {
            try {
                // Check if user exists
                const checkResult = await pool.request()
                    .input('email', user.email)
                    .query('SELECT TOP 1 CustomerID FROM Customer WHERE Email = @email');
                
                if (checkResult.recordset.length > 0) {
                    console.log(`⏭️  ${user.email} - Đã tồn tại`);
                    continue;
                }
                
                // Hash password
                const hashedPassword = await bcrypt.hash(user.password, 10);
                
                // Create user
                const result = await pool.request()
                    .input('fullName', user.fullName)
                    .input('email', user.email)
                    .input('passwordHash', hashedPassword)
                    .query(`
                        INSERT INTO Customer (FullName, Email, Phone, PasswordHash)
                        VALUES (@fullName, @email, '', @passwordHash)
                    `);
                
                console.log(`✅ ${user.email} - Tạo thành công`);
                console.log(`   🔑 Mật khẩu: ${user.password}`);
                console.log(`   👤 Tên: ${user.fullName}\n`);
            } catch (error) {
                console.error(`❌ Lỗi tạo ${user.email}:`, error.message);
            }
        }
        
        console.log('\n✨ Hoàn thành! Thông tin tài khoản test:');
        console.log('=' .repeat(60));
        testUsers.forEach(user => {
            console.log(`Email: ${user.email} | Mật khẩu: ${user.password}`);
        });
        console.log('=' .repeat(60));
        
        await pool.close();
        process.exit(0);
    } catch (error) {
        console.error('❌ Lỗi:', error.message);
        if (pool) await pool.close();
        process.exit(1);
    }
}

createTestUsers();
