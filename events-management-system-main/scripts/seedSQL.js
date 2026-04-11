const sql = require('mssql');
const bcrypt = require('bcryptjs');

const dbConfig = {
    server: 'localhost',
    port: 1433,
    database: process.env.DB_NAME || 'EventManagementDB',
    user: 'sa',
    password: 'Minh26012006',
    options: {
        encrypt: false,
        trustServerCertificate: true,
        enableArithAbort: true
    },
    connectionTimeout: 30000,
    requestTimeout: 30000
};

async function seedData() {
    let pool;
    try {
        pool = await sql.connect(dbConfig);
        console.log('✅ Connected to SQL Server');

        // Delete existing data
        console.log('🗑️  Clearing existing data...');
        const tables = ['Ticket', 'Feedback', 'Payment', 'Registration', 'TicketType', 'Event', 'Customer', 'Organizer'];
        for (const table of tables) {
            try {
                await pool.request().query(`DELETE FROM ${table}`);
            } catch (e) {
                // Table might not exist yet
            }
        }

        // Seed Organizers
        console.log('📝 Seeding Organizers...');
        const organizerData = [
            { OrganizerName: 'Tech Conference Vietnam', Email: 'info@techconf.vn', Phone: '+84-91-234-5678', Address: 'HCMC' },
            { OrganizerName: 'Music Festival Network', Email: 'contact@music.vn', Phone: '+84-98-765-4321', Address: 'Hanoi' },
            { OrganizerName: 'Art & Culture Group', Email: 'hello@artculture.vn', Phone: '+84-90-112-2334', Address: 'Da Nang' }
        ];

        let organizerIds = [];
        for (const org of organizerData) {
            const result = await pool.request()
                .input('name', sql.NVarChar, org.OrganizerName)
                .input('email', sql.NVarChar, org.Email)
                .input('phone', sql.NVarChar, org.Phone)
                .input('address', sql.NVarChar, org.Address)
                .query(`
                    INSERT INTO Organizer (OrganizerName, Email, Phone, Address) 
                    OUTPUT INSERTED.OrganizerID
                    VALUES (@name, @email, @phone, @address)
                `);
            organizerIds.push(result.recordset[0].OrganizerID);
        }
        console.log(`✅ Created ${organizerIds.length} organizers`);

        // Seed Customers
        console.log('📝 Seeding Customers...');
        const customerData = [
            { FullName: 'Nguyen Van A', Email: 'nguyenvana@email.com', Phone: '+84-901-234-567' },
            { FullName: 'Tran Thi B', Email: 'tranthib@email.com', Phone: '+84-902-234-567' },
            { FullName: 'Le Minh C', Email: 'leminhc@email.com', Phone: '+84-903-234-567' },
            { FullName: 'Pham Hong D', Email: 'phamhongd@email.com', Phone: '+84-904-234-567' },
            { FullName: 'Vu Linh E', Email: 'vulinhe@email.com', Phone: '+84-905-234-567' }
        ];

        let customerIds = [];
        for (const cust of customerData) {
            const passwordHash = bcrypt.hashSync('123456', 10);
            const result = await pool.request()
                .input('name', sql.NVarChar, cust.FullName)
                .input('email', sql.NVarChar, cust.Email)
                .input('phone', sql.NVarChar, cust.Phone)
                .input('password', sql.NVarChar, passwordHash)
                .query(`
                    INSERT INTO Customer (FullName, Email, Phone, PasswordHash) 
                    OUTPUT INSERTED.CustomerID
                    VALUES (@name, @email, @phone, @password)
                `);
            customerIds.push(result.recordset[0].CustomerID);
        }
        console.log(`✅ Created ${customerIds.length} customers`);

        // Seed Events
        console.log('📝 Seeding Events...');
        const eventData = [
            {
                OrganizerID: organizerIds[0],
                EventName: 'Web Development Summit 2026',
                Location: 'Ho Chi Minh City',
                StartDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
                EndDate: new Date(Date.now() + 32 * 24 * 60 * 60 * 1000),
                Description: 'Learn the latest web technologies and trends',
                Category: 'Technology',
                Status: 'Active'
            },
            {
                OrganizerID: organizerIds[0],
                EventName: 'AI & Machine Learning Workshop',
                Location: 'Hanoi',
                StartDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
                EndDate: new Date(Date.now() + 46 * 24 * 60 * 60 * 1000),
                Description: 'Hands-on workshop for AI enthusiasts',
                Category: 'Technology',
                Status: 'Active'
            },
            {
                OrganizerID: organizerIds[1],
                EventName: 'Vietnam Music Festival 2026',
                Location: 'Da Nang',
                StartDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
                EndDate: new Date(Date.now() + 62 * 24 * 60 * 60 * 1000),
                Description: 'Country biggest music festival',
                Category: 'Music',
                Status: 'Active'
            },
            {
                OrganizerID: organizerIds[2],
                EventName: 'Modern Art Exhibition',
                Location: 'Ho Chi Minh City',
                StartDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
                EndDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
                Description: 'Contemporary art showcase',
                Category: 'Art',
                Status: 'Active'
            },
            {
                OrganizerID: organizerIds[1],
                EventName: 'Jazz Night Concert',
                Location: 'Hanoi',
                StartDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
                EndDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000 + 5 * 60 * 60 * 1000),
                Description: 'An evening of smooth jazz music',
                Category: 'Music',
                Status: 'Active'
            }
        ];

        let eventIds = [];
        for (const event of eventData) {
            const result = await pool.request()
                .input('orgId', sql.Int, event.OrganizerID)
                .input('name', sql.NVarChar, event.EventName)
                .input('location', sql.NVarChar, event.Location)
                .input('startDate', sql.DateTime, event.StartDate)
                .input('endDate', sql.DateTime, event.EndDate)
                .input('description', sql.NVarChar, event.Description)
                .input('category', sql.NVarChar, event.Category)
                .input('status', sql.NVarChar, event.Status)
                .query(`
                    INSERT INTO Event (OrganizerID, EventName, Location, StartDate, EndDate, Description, Category, Status, CreatedAt)
                    OUTPUT INSERTED.EventID
                    VALUES (@orgId, @name, @location, @startDate, @endDate, @description, @category, @status, GETDATE())
                `);
            eventIds.push(result.recordset[0].EventID);
        }
        console.log(`✅ Created ${eventIds.length} events`);

        // Seed Ticket Types
        console.log('📝 Seeding Ticket Types...');
        for (let i = 0; i < eventIds.length; i++) {
            // Regular tickets
            await pool.request()
                .input('eventId', sql.Int, eventIds[i])
                .input('name', sql.NVarChar, 'Regular Ticket')
                .input('price', sql.Int, 50)
                .input('quantity', sql.Int, 100)
                .query(`
                    INSERT INTO TicketType (EventID, TicketName, Price, Quantity)
                    VALUES (@eventId, @name, @price, @quantity)
                `);

            // VIP tickets
            await pool.request()
                .input('eventId', sql.Int, eventIds[i])
                .input('name', sql.NVarChar, 'VIP Ticket')
                .input('price', sql.Int, 150)
                .input('quantity', sql.Int, 30)
                .query(`
                    INSERT INTO TicketType (EventID, TicketName, Price, Quantity)
                    VALUES (@eventId, @name, @price, @quantity)
                `);
        }
        console.log(`✅ Created ticket types for ${eventIds.length} events`);

        // Verify data
        console.log('\n📊 Database Summary:');
        const summary = await pool.request().query(`
            SELECT 
                (SELECT COUNT(*) FROM Organizer) as OrganizerCount,
                (SELECT COUNT(*) FROM Customer) as CustomerCount,
                (SELECT COUNT(*) FROM Event) as EventCount,
                (SELECT COUNT(*) FROM TicketType) as TicketTypeCount
        `);
        console.table(summary.recordset[0]);

        // Show events
        console.log('\n📅 Events in Database:');
        const events = await pool.request().query(`
            SELECT 
                e.EventID,
                e.EventName,
                e.Location,
                e.Category,
                e.StartDate,
                e.Status,
                o.OrganizerName
            FROM Event e
            JOIN Organizer o ON e.OrganizerID = o.OrganizerID
            ORDER BY e.StartDate ASC
        `);
        if (events.recordset.length > 0) {
            console.table(events.recordset);
        }

        console.log('\n✅ Data seeding completed successfully!');
        console.log('🌐 You can now refresh your web app to see the events');

    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        if (pool) {
            await pool.close();
        }
    }
}

seedData();
