// @ts-ignore
const { getDBConnection } = require('../src/lib/dbConnection.js');

class SQLServices {
    static async createEvent(eventData) {
        try {
            const pool = await getDBConnection();
            const result = await pool.request()
                .input('orgId', eventData.OrganizerID)
                .input('name', eventData.EventName)
                .input('location', eventData.Location)
                .input('startDate', eventData.StartDate)
                .input('endDate', eventData.EndDate)
                .input('description', eventData.Description)
                .input('category', eventData.Category)
                .input('status', eventData.Status || 'Active')
                .query(`
                    INSERT INTO EVENT (OrganizerID, EventName, Location, StartDate, EndDate, Description, Category, Status)
                    OUTPUT INSERTED.*
                    VALUES (@orgId, @name, @location, @startDate, @endDate, @description, @category, @status)
                `);
            return result.recordset[0];
        } catch (error) {
            console.error('Error in createEvent:', error);
            throw error;
        }
    }

    static async getUpcomingEvents(limit = 10) {
        try {
            const pool = await getDBConnection();
            const safeLimit = Math.max(1, Math.min(100, Number(limit) || 10));
            const result = await pool.request().query(`
                SELECT TOP ${safeLimit}
                    e.EventID,
                    e.EventName,
                    e.Location,
                    e.StartDate,
                    e.EndDate,
                    e.Description,
                    e.Category,
                    e.Status,
                    o.OrganizerName,
                    ISNULL(SUM(tt.Sold), 0) as TicketsSold,
                    ISNULL(SUM(r.TotalAmount), 0) as Revenue
                FROM EVENT e
                JOIN ORGANIZER o ON e.OrganizerID = o.OrganizerID
                LEFT JOIN TICKETTYPE tt ON e.EventID = tt.EventID
                LEFT JOIN REGISTRATION r ON e.EventID = r.EventID AND r.PaymentStatus = 'Completed'
                WHERE e.StartDate > GETDATE() AND e.Status = 'Active'
                GROUP BY 
                    e.EventID, e.EventName, e.Location, e.StartDate, e.EndDate,
                    e.Description, e.Category, e.Status, o.OrganizerName
                ORDER BY e.StartDate ASC
            `);
            return result.recordset;
        } catch (error) {
            console.error('Error in getUpcomingEvents:', error);
            throw error;
        }
    }

    static async getAllEvents(limit = 100) {
        try {
            const pool = await getDBConnection();
            const safeLimit = Math.max(1, Math.min(500, Number(limit) || 100));
            const result = await pool.request().query(`
                SELECT TOP ${safeLimit}
                    e.EventID,
                    e.EventName,
                    e.Location,
                    e.StartDate,
                    e.EndDate,
                    e.Description,
                    e.Category,
                    e.Status,
                    o.OrganizerName,
                    ISNULL(SUM(tt.Sold), 0) as TicketsSold
                FROM EVENT e
                JOIN ORGANIZER o ON e.OrganizerID = o.OrganizerID
                LEFT JOIN TICKETTYPE tt ON e.EventID = tt.EventID
                GROUP BY 
                    e.EventID, e.EventName, e.Location, e.StartDate, e.EndDate,
                    e.Description, e.Category, e.Status, o.OrganizerName
                ORDER BY e.StartDate DESC
            `);
            return result.recordset;
        } catch (error) {
            console.error('Error in getAllEvents:', error);
            throw error;
        }
    }

    static async getEventDetails(eventId) {
        try {
            const pool = await getDBConnection();
            const result = await pool.request()
                .input('eventId', eventId)
                .query(`
                    SELECT 
                        e.*,
                        o.OrganizerName
                    FROM EVENT e
                    JOIN ORGANIZER o ON e.OrganizerID = o.OrganizerID
                    WHERE e.EventID = @eventId
                `);
            return result.recordset[0];
        } catch (error) {
            console.error('Error in getEventDetails:', error);
            throw error;
        }
    }

    static async searchEvents(category, location) {
        try {
            const pool = await getDBConnection();
            const result = await pool.request()
                .input('category', category)
                .input('location', location)
                .query(`
                    SELECT e.*, o.OrganizerName
                    FROM EVENT e
                    JOIN ORGANIZER o ON e.OrganizerID = o.OrganizerID
                    WHERE e.Category LIKE '%' + @category + '%'
                    AND e.Location LIKE '%' + @location + '%'
                    AND e.Status = 'Active'
                    ORDER BY e.StartDate ASC
                `);
            return result.recordset;
        } catch (error) {
            console.error('Error in searchEvents:', error);
            throw error;
        }
    }

    static async getCategoryStats() {
        try {
            const pool = await getDBConnection();
            const result = await pool.request().query(`
                SELECT 
                    Category,
                    COUNT(*) as EventCount
                FROM EVENT
                WHERE Status = 'Active'
                GROUP BY Category
            `);
            return result.recordset;
        } catch (error) {
            console.error('Error in getCategoryStats:', error);
            throw error;
        }
    }

    // TICKET METHODS
    static async getTicketCountByType(eventId, ticketType) {
        try {
            const pool = await getDBConnection();
            const result = await pool.request()
                .input('eventId', eventId)
                .input('ticketType', ticketType)
                .query(`
                    SELECT ISNULL(SUM(r.Quantity), 0) as Count
                    FROM REGISTRATION r
                    JOIN TICKETTYPE tt ON r.TicketTypeID = tt.TicketTypeID
                    WHERE r.EventID = @eventId AND tt.TicketName = @ticketType
                `);
            return result.recordset[0]?.Count || 0;
        } catch (error) {
            console.error('Error in getTicketCountByType:', error);
            return 0;
        }
    }

    // REGISTRATION METHODS
    static async checkExistingRegistration(eventId, customerId) {
        try {
            const pool = await getDBConnection();
            const result = await pool.request()
                .input('eventId', eventId)
                .input('customerId', customerId)
                .query(`
                    SELECT * FROM REGISTRATION
                    WHERE EventID = @eventId AND CustomerID = @customerId
                `);
            return result.recordset[0];
        } catch (error) {
            console.error('Error in checkExistingRegistration:', error);
            return null;
        }
    }

    static async createRegistration(data) {
        try {
            const pool = await getDBConnection();
            const result = await pool.request()
                .input('eventId', data.eventId)
                .input('customerId', data.userId)
                .input('ticketTypeName', data.ticketType)
                .input('quantity', data.quantity)
                .input('totalAmount', data.totalAmount)
                .input('paymentStatus', data.paymentStatus || 'Pending')
                .query(`
                    DECLARE @NewRegistration TABLE (RegistrationID INT);

                    INSERT INTO REGISTRATION (EventID, CustomerID, TicketTypeID, Quantity, TotalAmount, PaymentStatus, RegistrationDate)
                    OUTPUT INSERTED.RegistrationID INTO @NewRegistration(RegistrationID)
                    VALUES (
                        @eventId, @customerId,
                        (SELECT TicketTypeID FROM TICKETTYPE WHERE EventID = @eventId AND TicketName = @ticketTypeName),
                        @quantity, @totalAmount, @paymentStatus, GETDATE()
                    );

                    SELECT r.RegistrationID, r.RegistrationDate as CreatedAt
                    FROM REGISTRATION r
                    JOIN @NewRegistration n ON n.RegistrationID = r.RegistrationID;
                `);
            return result.recordset[0];
        } catch (error) {
            console.error('Error in createRegistration:', error);
            throw error;
        }
    }

    static async getRegistrationsByUserId(customerId) {
        try {
            const pool = await getDBConnection();
            const result = await pool.request()
                .input('customerId', customerId)
                .query(`
                    SELECT r.*, e.EventName, e.StartDate as EventDate, e.Location as EventLocation,
                           tt.TicketName as TicketType
                    FROM REGISTRATION r
                    JOIN EVENT e ON r.EventID = e.EventID
                    LEFT JOIN TICKETTYPE tt ON r.TicketTypeID = tt.TicketTypeID
                    WHERE r.CustomerID = @customerId
                    ORDER BY r.RegistrationDate DESC
                `);
            return result.recordset;
        } catch (error) {
            console.error('Error in getRegistrationsByUserId:', error);
            return [];
        }
    }

    static async deleteRegistration(registrationId) {
        try {
            const pool = await getDBConnection();
            await pool.request()
                .input('registrationId', registrationId)
                .query(`DELETE FROM TICKET WHERE RegistrationID = @registrationId`);
            
            const result = await pool.request()
                .input('registrationId', registrationId)
                .query(`
                    DELETE FROM REGISTRATION
                    OUTPUT DELETED.*
                    WHERE RegistrationID = @registrationId
                `);
            return result.recordset[0];
        } catch (error) {
            console.error('Error in deleteRegistration:', error);
            throw error;
        }
    }

    static async deleteEvent(eventId) {
        try {
            const pool = await getDBConnection();
            
            // First check if event exists
            const eventCheck = await pool.request()
                .input('eventId', eventId)
                .query(`SELECT EventID FROM EVENT WHERE EventID = @eventId`);
            
            if (eventCheck.recordset.length === 0) {
                return null; // Event not found
            }
            
            // Delete in order of foreign key dependencies
            // Note: TICKET and PAYMENT tables may not exist in schema
            // Try to delete if they exist, but don't fail if they don't
            try {
                await pool.request()
                    .input('eventId', eventId)
                    .query(`DELETE FROM TICKET WHERE RegistrationID IN (SELECT RegistrationID FROM REGISTRATION WHERE EventID = @eventId)`);
            } catch (e) {
                console.log('TICKET table may not exist:', e.message);
            }
            
            try {
                await pool.request()
                    .input('eventId', eventId)
                    .query(`DELETE FROM PAYMENT WHERE RegistrationID IN (SELECT RegistrationID FROM REGISTRATION WHERE EventID = @eventId)`);
            } catch (e) {
                console.log('PAYMENT table may not exist:', e.message);
            }
            
            // Delete registrations (should always exist)
            await pool.request()
                .input('eventId', eventId)
                .query(`DELETE FROM REGISTRATION WHERE EventID = @eventId`);
            
            // Delete feedback
            try {
                await pool.request()
                    .input('eventId', eventId)
                    .query(`DELETE FROM FEEDBACK WHERE EventID = @eventId`);
            } catch (e) {
                console.log('FEEDBACK table issue:', e.message);
            }
            
            // Delete ticket types
            await pool.request()
                .input('eventId', eventId)
                .query(`DELETE FROM TICKETTYPE WHERE EventID = @eventId`);
            
            // Delete the event
            const result = await pool.request()
                .input('eventId', eventId)
                .query(`
                    DELETE FROM EVENT
                    OUTPUT DELETED.*
                    WHERE EventID = @eventId
                `);
            
            return result.recordset[0];
        } catch (error) {
            console.error('Error in deleteEvent:', error);
            throw error;
        }
    }

    static async updateEvent(eventId, eventData) {
        try {
            const pool = await getDBConnection();
            const fields = [];
            const request = pool.request().input('eventId', eventId);

            if (eventData.EventName !== undefined) {
                fields.push('EventName = @eventName');
                request.input('eventName', eventData.EventName);
            }
            if (eventData.Location !== undefined) {
                fields.push('Location = @location');
                request.input('location', eventData.Location);
            }
            if (eventData.StartDate !== undefined) {
                fields.push('StartDate = @startDate');
                request.input('startDate', eventData.StartDate);
            }
            if (eventData.EndDate !== undefined) {
                fields.push('EndDate = @endDate');
                request.input('endDate', eventData.EndDate);
            }
            if (eventData.Description !== undefined) {
                fields.push('Description = @description');
                request.input('description', eventData.Description);
            }
            if (eventData.Category !== undefined) {
                fields.push('Category = @category');
                request.input('category', eventData.Category);
            }
            if (eventData.Status !== undefined) {
                fields.push('Status = @status');
                request.input('status', eventData.Status);
            }

            if (fields.length === 0) {
                return null;
            }

            const query = `
                UPDATE EVENT
                SET ${fields.join(', ')}
                OUTPUT INSERTED.*
                WHERE EventID = @eventId
            `;

            const result = await request.query(query);
            return result.recordset[0];
        } catch (error) {
            console.error('Error in updateEvent:', error);
            throw error;
        }
    }

    static async getTicketTypesByEvent(eventId) {
        try {
            const pool = await getDBConnection();
            const result = await pool.request()
                .input('eventId', eventId)
                .query(`
                    SELECT
                        e.EventName,
                        tt.TicketName,
                        tt.Price,
                        tt.Quantity,
                        ISNULL(tt.Sold, 0) as Sold
                    FROM TICKETTYPE tt
                    JOIN EVENT e ON tt.EventID = e.EventID
                    WHERE tt.EventID = @eventId
                `);
            return result.recordset;
        } catch (error) {
            console.error('Error in getTicketTypesByEvent:', error);
            throw error;
        }
    }

    static async getEventTicketTypes(eventId) {
        return this.getTicketTypesByEvent(eventId);
    }

    static async healthCheck() {
        try {
            const pool = await getDBConnection();
            const result = await pool.request().query('SELECT 1 as Status');
            return { status: 'connected', data: result.recordset[0] };
        } catch (error) {
            return { status: 'disconnected', error: error };
        }
    }
}

module.exports = { SQLServices };
