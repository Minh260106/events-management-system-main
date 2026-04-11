const { getSQLPool } = require('../config/sqlServer');

async function fixData() {
    try {
        const pool = await getSQLPool();
        
        // 1. Update event dates to future (from current date: Feb 28, 2026)
        console.log('Updating event dates to future...');
        
        await pool.request().query(`
            UPDATE Event 
            SET StartDate = '2026-07-10 19:00:00', EndDate = '2026-07-10 23:00:00'
            WHERE EventID = 1
        `);
        
        await pool.request().query(`
            UPDATE Event 
            SET StartDate = '2026-08-15 09:00:00', EndDate = '2026-08-17 18:00:00'
            WHERE EventID = 2
        `);
        
        // 2. Update Status from 'Published' to 'Active'
        console.log('Updating event status to Active...');
        
        await pool.request().query(`
            UPDATE Event SET Status = 'Active' WHERE Status = 'Published'
        `);
        
        console.log('Data fixed successfully!');
        
        // Verify
        const events = await pool.request().query('SELECT EventID, EventName, StartDate, Status FROM Event');
        console.log('\nUpdated Events:');
        console.table(events.recordset);
        
        process.exit(0);
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
}

fixData();
