const { getSQLPool } = require('../config/sqlServer');

async function viewData() {
    try {
        const pool = await getSQLPool();
        
        // View Organizers
        console.log('\n=== ORGANIZERS ===');
        const organizers = await pool.request().query('SELECT * FROM Organizer');
        console.table(organizers.recordset);
        
        // View Events
        console.log('\n=== EVENTS ===');
        const events = await pool.request().query('SELECT * FROM Event');
        console.table(events.recordset);
        
        // View TicketTypes
        console.log('\n=== TICKET TYPES ===');
        const ticketTypes = await pool.request().query('SELECT * FROM TicketType');
        console.table(ticketTypes.recordset);
        
        // View Customers
        console.log('\n=== CUSTOMERS ===');
        const customers = await pool.request().query('SELECT CustomerID, FullName, Email, Phone FROM Customer');
        console.table(customers.recordset);
        
        process.exit(0);
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
}

viewData();
