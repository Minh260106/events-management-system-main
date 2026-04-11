const sql = require('mssql');
const jwt = require('jsonwebtoken');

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

const API_BASE = 'http://localhost:3000/api';
const JWT_SECRET = 'your-secret-key-change-in-production';

// Simple fetch replacement for Node.js
async function makeFetch(url, options) {
    return new Promise((resolve, reject) => {
        const urlObj = new URL(url);
        const isHttps = urlObj.protocol === 'https:';
        const http = require('http');
        
        const reqOptions = {
            hostname: urlObj.hostname,
            port: urlObj.port || (isHttps ? 443 : 80),
            path: urlObj.pathname + urlObj.search,
            method: options.method || 'GET',
            headers: options.headers || {}
        };
        
        const req = http.request(reqOptions, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                resolve({
                    status: res.statusCode,
                    data: data ? JSON.parse(data) : null
                });
            });
        });
        
        req.on('error', reject);
        
        if (options.body) {
            req.write(JSON.stringify(options.body));
        }
        
        req.end();
    });
}

async function testDelete() {
    let pool;
    try {
        console.log('🧪 Testing DELETE registration...\n');
        
        pool = new sql.ConnectionPool(sqlConfig);
        await pool.connect();
        
        // Get user1 info
        const userResult = await pool.request()
            .input('email', 'user1@test.com')
            .query('SELECT TOP 1 CustomerID, Email, FullName FROM Customer WHERE Email = @email');
        
        if (userResult.recordset.length === 0) {
            console.log('❌ User not found');
            await pool.close();
            return;
        }
        
        const user = userResult.recordset[0];
        console.log(`📧 User: ${user.Email}`);
        
        // Get a registration for this user
        const regResult = await pool.request()
            .input('customerId', user.CustomerID)
            .query(`
                SELECT TOP 1 RegistrationID, EventID FROM REGISTRATION 
                WHERE CustomerID = @customerId
                ORDER BY RegistrationDate DESC
            `);
        
        if (regResult.recordset.length === 0) {
            console.log('❌ No registration found');
            await pool.close();
            return;
        }
        
        const registration = regResult.recordset[0];
        console.log(`🎫 Registration ID: ${registration.RegistrationID}\n`);
        
        // Create JWT token
        const token = jwt.sign(
            { 
                email: user.Email, 
                name: user.FullName,
                role: 'user',
                userId: String(user.CustomerID)
            },
            JWT_SECRET,
            { expiresIn: '24h' }
        );
        
        console.log('🔑 Token created');
        console.log(`🚀 Sending DELETE request to /api/registrations/${registration.RegistrationID}...\n`);
        
        // Test delete via API
        const response = await makeFetch(
            `${API_BASE}/registrations/${registration.RegistrationID}`,
            {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            }
        );
        
        if (response.data && response.data.success) {
            console.log('✅ DELETE successful!');
            console.log(`📝 Message: ${response.data.message}`);
            console.log(`\n🎉 Nút hủy hiện đã hoạt động! Hãy vào http://localhost:3000/my-events để test.\n`);
        } else {
            console.log(`❌ Delete failed: Status ${response.status}`);
            console.log('Response:', response.data);
        }
        
        await pool.close();
    } catch (error) {
        console.error('❌ Error:', error.message);
        if (pool) await pool.close();
    }
}

testDelete();
