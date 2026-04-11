const { getSQLPool } = require('../config/sqlServer');
const dbName = process.env.DB_NAME || 'EventManagementDB';

async function checkTables() {
    try {
        const pool = await getSQLPool();
        
        // List all tables
        const result = await pool.request().query(`
            SELECT TABLE_NAME 
            FROM INFORMATION_SCHEMA.TABLES 
            WHERE TABLE_TYPE = 'BASE TABLE'
        `);
        
        console.log(`Tables in database ${dbName}:`);
        if (result.recordset.length === 0) {
            console.log('No tables found!');
        } else {
            result.recordset.forEach(r => console.log('-', r.TABLE_NAME));
        }
        
        // Check columns for each table
        for (const table of result.recordset) {
            const columns = await pool.request().query(`
                SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE
                FROM INFORMATION_SCHEMA.COLUMNS 
                WHERE TABLE_NAME = '${table.TABLE_NAME}'
            `);
            console.log(`\nColumns in ${table.TABLE_NAME}:`);
            columns.recordset.forEach(c => 
                console.log(`  - ${c.COLUMN_NAME} (${c.DATA_TYPE}, ${c.IS_NULLABLE === 'YES' ? 'nullable' : 'not null'})`)
            );
        }
        
        process.exit(0);
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
}

checkTables();
