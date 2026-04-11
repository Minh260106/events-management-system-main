const { getDBConnection } = require('../src/lib/dbConnection.js');

async function setupReportTable() {
    try {
        console.log('Setting up REPORT table...');
        const pool = await getDBConnection();

        // Create REPORT table if it doesn't exist
        await pool.request().query(`
            IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'REPORT')
            BEGIN
                CREATE TABLE REPORT (
                    ReportID INT PRIMARY KEY IDENTITY(1,1),
                    Name NVARCHAR(255) NOT NULL,
                    Email NVARCHAR(255) NOT NULL,
                    IssueType NVARCHAR(50) NOT NULL,
                    Description NVARCHAR(MAX) NOT NULL,
                    Status NVARCHAR(20) DEFAULT 'pending',
                    AdminNotes NVARCHAR(MAX),
                    CreatedAt DATETIME DEFAULT GETDATE(),
                    UpdatedAt DATETIME DEFAULT GETDATE()
                )
                
                CREATE INDEX IDX_REPORT_STATUS ON REPORT(Status)
                CREATE INDEX IDX_REPORT_CREATED ON REPORT(CreatedAt DESC)
                
                PRINT 'REPORT table created successfully'
            END
            ELSE
            BEGIN
                PRINT 'REPORT table already exists'
            END
        `);

        console.log('✓ REPORT table setup complete');
        process.exit(0);
    } catch (error) {
        console.error('❌ Setup failed:', error.message);
        process.exit(1);
    }
}

setupReportTable();
