const sql = require('mssql');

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

const testEmails = [
    'user1@test.com',
    'user2@test.com',
    'user3@test.com',
    'user4@test.com',
    'user5@test.com'
];

async function registerTestUsers() {
    let pool;
    try {
        console.log('🔧 Đang đăng ký user test vào sự kiện...\n');
        
        pool = new sql.ConnectionPool(sqlConfig);
        await pool.connect();
        console.log('✅ Kết nối database thành công\n');

        // Get first event
        const eventResult = await pool.request()
            .query(`SELECT TOP 1 EventID, EventName FROM EVENT ORDER BY EventID`);
        
        if (eventResult.recordset.length === 0) {
            console.log('❌ Không tìm thấy sự kiện nào trong database');
            await pool.close();
            process.exit(1);
        }

        const event = eventResult.recordset[0];
        console.log(`📅 Sự kiện: ${event.EventName} (ID: ${event.EventID})\n`);
        console.log('Đang đăng ký các user:\n');

        for (const email of testEmails) {
            try {
                // Get customer by email
                const customerResult = await pool.request()
                    .input('email', email)
                    .query('SELECT TOP 1 CustomerID FROM Customer WHERE Email = @email');
                
                if (customerResult.recordset.length === 0) {
                    console.log(`⏭️  ${email} - Không tìm thấy tài khoản`);
                    continue;
                }

                const customerId = customerResult.recordset[0].CustomerID;

                // Check if already registered
                const checkReg = await pool.request()
                    .input('eventId', event.EventID)
                    .input('customerId', customerId)
                    .query(`
                        SELECT TOP 1 RegistrationID FROM REGISTRATION 
                        WHERE EventID = @eventId AND CustomerID = @customerId
                    `);

                if (checkReg.recordset.length > 0) {
                    console.log(`⏭️  ${email} - Đã đăng ký rồi`);
                    continue;
                }

                // Get ticket type
                const ticketTypeResult = await pool.request()
                    .input('eventId', event.EventID)
                    .query(`
                        SELECT TOP 1 TicketTypeID FROM TICKETTYPE 
                        WHERE EventID = @eventId
                    `);

                if (ticketTypeResult.recordset.length === 0) {
                    console.log(`❌ ${email} - Không tìm thấy loại vé cho sự kiện này`);
                    continue;
                }

                const ticketTypeId = ticketTypeResult.recordset[0].TicketTypeID;

                // Create registration
                await pool.request()
                    .input('eventId', event.EventID)
                    .input('customerId', customerId)
                    .input('ticketTypeId', ticketTypeId)
                    .input('quantity', 2)
                    .input('totalAmount', 100)
                    .query(`
                        INSERT INTO REGISTRATION (EventID, CustomerID, TicketTypeID, Quantity, TotalAmount, PaymentStatus, RegistrationDate)
                        VALUES (@eventId, @customerId, @ticketTypeId, @quantity, @totalAmount, 'completed', GETDATE())
                    `);

                // Get the newly created registration
                const getRegResult = await pool.request()
                    .input('eventId', event.EventID)
                    .input('customerId', customerId)
                    .query(`
                        SELECT TOP 1 RegistrationID FROM REGISTRATION 
                        WHERE EventID = @eventId AND CustomerID = @customerId
                        ORDER BY RegistrationDate DESC
                    `);

                if (getRegResult.recordset.length > 0) {
                    const regId = getRegResult.recordset[0].RegistrationID;
                    console.log(`✅ ${email} - Đăng ký thành công (RegID: ${regId})`);
                    console.log(`   🎫 Số vé: 2\n`);
                }
            } catch (error) {
                console.error(`❌ Lỗi với ${email}:`, error.message);
            }
        }

        console.log('\n✨ Hoàn thành! Các user đã được đăng ký vào sự kiện.');
        console.log('📝 Hãy đăng nhập với các tài khoản test để xem nút hủy đăng ký.\n');

        await pool.close();
        process.exit(0);
    } catch (error) {
        console.error('❌ Lỗi:', error.message);
        if (pool) await pool.close();
        process.exit(1);
    }
}

registerTestUsers();
