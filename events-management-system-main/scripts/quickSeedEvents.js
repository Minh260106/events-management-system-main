const { getDBConnection } = require('../src/lib/dbConnection.js');

async function quickSeedEvents() {
    try {
        console.log('Starting quick event seeding...');
        const pool = await getDBConnection();

        // Clear existing events
        console.log('Clearing existing data...');
        try {
            await pool.request().query(`DELETE FROM TICKETTYPE`);
            await pool.request().query(`DELETE FROM EVENT`);
        } catch (e) {
            console.log('Table clear note:', e.message);
        }

        // Ensure organizer exists
        const orgResult = await pool.request()
            .input('name', 'Sao Việt Event')
            .input('email', 'info@saoviet.com')
            .input('phone', '+84-90-123-4567')
            .input('address', 'TP.HCM, Vietnam')
            .input('desc', 'Event organizer')
            .query(`
                IF NOT EXISTS (SELECT 1 FROM ORGANIZER WHERE OrganizerName = @name)
                BEGIN
                    INSERT INTO ORGANIZER (OrganizerName, Email, Phone, Address, Description)
                    VALUES (@name, @email, @phone, @address, @desc)
                END
                SELECT OrganizerID FROM ORGANIZER WHERE OrganizerName = @name
            `);

        const orgId = orgResult.recordset[0].OrganizerID;
        console.log('✓ Organizer ID:', orgId);

        // Sample events
        const events = [
            {
                name: 'Vietnam Startup Summit 2026',
                location: 'GEM Center, TP.HCM',
                startDate: new Date('2026-05-18'),
                category: 'Kinh doanh',
                description: 'Hội nghị kết nối startup, nhà đầu tư và chuyên gia công nghệ.',
                regularPrice: 80,
                vipPrice: 150,
                regularSeats: 200,
                vipSeats: 50
            },
            {
                name: 'Music Wave Festival 2026',
                location: 'Công viên Biển Đông, Đà Nẵng',
                startDate: new Date('2026-06-18'),
                category: 'Âm nhạc',
                description: 'Lễ hội âm nhạc ngoài trời với nhiều nghệ sĩ nổi tiếng.',
                regularPrice: 60,
                vipPrice: 120,
                regularSeats: 500,
                vipSeats: 100
            },
            {
                name: 'Cloud & AI Workshop Series',
                location: 'Đại học Bách Khoa Hà Nội',
                startDate: new Date('2026-07-18'),
                category: 'Công nghệ',
                description: 'Chuỗi workshop thực hành về Cloud, Data và AI.',
                regularPrice: 50,
                vipPrice: 100,
                regularSeats: 150,
                vipSeats: 30
            },
            {
                name: 'Vietnam Food & Culture Fair',
                location: 'Nhà Văn hóa Thanh Niên, TP.HCM',
                startDate: new Date('2026-08-18'),
                category: 'Ẩm thực',
                description: 'Hội chợ ẩm thực và văn hóa vùng miền trên toàn quốc.',
                regularPrice: 40,
                vipPrice: 80,
                regularSeats: 300,
                vipSeats: 60
            },
            {
                name: 'Tech Innovation 2026',
                location: 'Saigon Exhibition & Convention Center',
                startDate: new Date('2026-09-20'),
                category: 'Technology',
                description: 'Triển lãm công nghệ với các công ty hàng đầu.',
                regularPrice: 70,
                vipPrice: 140,
                regularSeats: 400,
                vipSeats: 80
            }
        ];

        let createdCount = 0;
        for (const event of events) {
            try {
                const eventResult = await pool.request()
                    .input('orgId', orgId)
                    .input('name', event.name)
                    .input('location', event.location)
                    .input('startDate', event.startDate)
                    .input('endDate', event.startDate)
                    .input('description', event.description)
                    .input('category', event.category)
                    .query(`
                        INSERT INTO EVENT (OrganizerID, EventName, Location, StartDate, EndDate, Description, Category, Status)
                        OUTPUT INSERTED.EventID
                        VALUES (@orgId, @name, @location, @startDate, @endDate, @description, @category, 'Active')
                    `);

                const eventId = eventResult.recordset[0].EventID;

                // Create Regular ticket type
                await pool.request()
                    .input('eventId', eventId)
                    .input('name', 'Regular')
                    .input('price', event.regularPrice)
                    .input('qty', event.regularSeats)
                    .query(`
                        INSERT INTO TICKETTYPE (EventID, TicketName, Price, Quantity, Sold, Description)
                        VALUES (@eventId, @name, @price, @qty, 0, 'Regular ticket')
                    `);

                // Create VIP ticket type
                await pool.request()
                    .input('eventId', eventId)
                    .input('name', 'VIP')
                    .input('price', event.vipPrice)
                    .input('qty', event.vipSeats)
                    .query(`
                        INSERT INTO TICKETTYPE (EventID, TicketName, Price, Quantity, Sold, Description)
                        VALUES (@eventId, @name, @price, @qty, 0, 'VIP ticket')
                    `);

                console.log(`✓ Created: ${event.name} (ID: ${eventId})`);
                createdCount++;
            } catch (e) {
               console.log(`✗ Failed to create ${event.name}:`, e.message);
            }
        }

        console.log(`\n✓ Successfully created ${createdCount}/${events.length} events`);
        console.log('✓ Seeding complete!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Seeding failed:', error.message);
        process.exit(1);
    }
}

quickSeedEvents();
