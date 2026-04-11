import { getDBConnection } from '@/lib/dbConnection';

interface EventData {
    OrganizerID: number;
    EventName: string;
    Location: string;
    StartDate: Date;
    EndDate: Date;
    Description: string;
    Category: string;
    Status?: string;
}

interface SQLEvent {
    EventID: number;
    EventName: string;
    Location: string;
    StartDate: string;
    EndDate: string;
    Description?: string;
    Category: string;
    Status?: string;
    OrganizerName: string;
    TicketsSold?: number;
    Revenue?: number;
}

export class SQLServices {
    static async createEvent(eventData: EventData) {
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

    static async getUpcomingEvents(limit: number = 10): Promise<SQLEvent[]> {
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

    static async getAllEvents(limit: number = 100): Promise<SQLEvent[]> {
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

    static async getEventDetails(eventId: number) {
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

    static async searchEvents(category: string, location: string): Promise<SQLEvent[]> {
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
    static async getTicketCountByType(eventId: number, ticketType: string): Promise<number> {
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
    static async checkExistingRegistration(eventId: number, customerId: number | string) {
        try {
            const pool = await getDBConnection();
            const result = await pool.request()
                .input('eventId', eventId)
                .input('customerId', Number(customerId))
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

    static async getCustomerByEmail(email: string) {
        try {
            const pool = await getDBConnection();
            const result = await pool.request()
                .input('email', email)
                .query(`
                    SELECT TOP 1 CustomerID, FullName, Email
                    FROM CUSTOMER
                    WHERE Email = @email
                `);
            return result.recordset[0] || null;
        } catch (error) {
            console.error('Error in getCustomerByEmail:', error);
            return null;
        }
    }

    static async getRegistrationById(registrationId: number) {
        try {
            const pool = await getDBConnection();
            const result = await pool.request()
                .input('registrationId', registrationId)
                .query(`
                    SELECT TOP 1
                        r.*,
                        e.EventName,
                        e.StartDate as EventDate,
                        c.FullName as CustomerName,
                        c.Email as CustomerEmail,
                        tt.TicketName as TicketType
                    FROM REGISTRATION r
                    JOIN EVENT e ON r.EventID = e.EventID
                    JOIN CUSTOMER c ON r.CustomerID = c.CustomerID
                    LEFT JOIN TICKETTYPE tt ON r.TicketTypeID = tt.TicketTypeID
                    WHERE r.RegistrationID = @registrationId
                `);
            return result.recordset[0] || null;
        } catch (error) {
            console.error('Error in getRegistrationById:', error);
            return null;
        }
    }

    static async getAllRegistrations(limit: number = 200) {
        try {
            const pool = await getDBConnection();
            const safeLimit = Math.max(1, Math.min(1000, Number(limit) || 200));
            const result = await pool.request().query(`
                SELECT TOP ${safeLimit}
                    r.RegistrationID,
                    r.EventID,
                    r.CustomerID,
                    r.Quantity,
                    r.TotalAmount,
                    r.PaymentStatus,
                    r.PaymentMethod,
                    r.RegistrationDate,
                    r.Seats,
                    r.TicketCodes,
                    e.EventName,
                    e.StartDate as EventDate,
                    c.FullName as CustomerName,
                    c.Email as CustomerEmail,
                    tt.TicketName as TicketType
                FROM REGISTRATION r
                JOIN EVENT e ON r.EventID = e.EventID
                JOIN CUSTOMER c ON r.CustomerID = c.CustomerID
                LEFT JOIN TICKETTYPE tt ON r.TicketTypeID = tt.TicketTypeID
                ORDER BY r.RegistrationDate DESC
            `);
            return result.recordset;
        } catch (error) {
            console.error('Error in getAllRegistrations:', error);
            return [];
        }
    }

    static async createRegistration(data: {
        eventId: number;
        userId: number | string;
        ticketType: string;
        quantity: number;
        totalAmount: number;
        paymentStatus?: string;
    } & Record<string, unknown>) {
        try {
            const pool = await getDBConnection();
            const result = await pool.request()
                .input('eventId', data.eventId)
                .input('customerId', Number(data.userId))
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

    static async getCustomerRegistrations(customerId: number | string) {
        try {
            const pool = await getDBConnection();
            const result = await pool.request()
                .input('customerId', Number(customerId))
                .query(`
                    SELECT r.*, e.EventName, e.StartDate
                    FROM REGISTRATION r
                    JOIN EVENT e ON r.EventID = e.EventID
                    WHERE r.CustomerID = @customerId
                    ORDER BY r.RegistrationDate DESC
                `);
            return result.recordset;
        } catch (error) {
            console.error('Error in getCustomerRegistrations:', error);
            return [];
        }
    }

    static async getRegistrationsByUserId(customerId: number | string) {
        try {
            const pool = await getDBConnection();
            const result = await pool.request()
                .input('customerId', Number(customerId))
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

    static async deleteRegistration(registrationId: number) {
        try {
            const pool = await getDBConnection();
            
            // First get the registration data before deleting
            const getResult = await pool.request()
                .input('registrationId', registrationId)
                .query(`SELECT * FROM REGISTRATION WHERE RegistrationID = @registrationId`);
            
            const registration = getResult.recordset[0];
            
            if (!registration) {
                throw new Error('Registration not found');
            }
            
            // Delete the registration (TICKET table doesn't exist, so only delete from REGISTRATION)
            await pool.request()
                .input('registrationId', registrationId)
                .query(`DELETE FROM REGISTRATION WHERE RegistrationID = @registrationId`);
            
            // Return the registration data that was deleted
            return registration;
        } catch (error) {
            console.error('Error in deleteRegistration:', error);
            throw error;
        }
    }

    static async deleteEvent(eventId: number) {
        try {
            const pool = await getDBConnection();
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

    static async updateEvent(eventId: number, eventData: Record<string, unknown>) {
        try {
            const pool = await getDBConnection();
            const fields: string[] = [];
            const request = pool.request().input('eventId', eventId);

            if (eventData.EventName !== undefined) {
                fields.push('EventName = @eventName');
                request.input('eventName', eventData.EventName as string);
            }
            if (eventData.Location !== undefined) {
                fields.push('Location = @location');
                request.input('location', eventData.Location as string);
            }
            if (eventData.StartDate !== undefined) {
                fields.push('StartDate = @startDate');
                request.input('startDate', eventData.StartDate as Date);
            }
            if (eventData.EndDate !== undefined) {
                fields.push('EndDate = @endDate');
                request.input('endDate', eventData.EndDate as Date);
            }
            if (eventData.Description !== undefined) {
                fields.push('Description = @description');
                request.input('description', eventData.Description as string);
            }
            if (eventData.Category !== undefined) {
                fields.push('Category = @category');
                request.input('category', eventData.Category as string);
            }
            if (eventData.Status !== undefined) {
                fields.push('Status = @status');
                request.input('status', eventData.Status as string);
            }

            if (fields.length === 0) {
                return null;
            }

            const result = await request.query(`
                UPDATE EVENT
                SET ${fields.join(', ')}
                OUTPUT INSERTED.*
                WHERE EventID = @eventId
            `);
            return result.recordset[0];
        } catch (error) {
            console.error('Error in updateEvent:', error);
            throw error;
        }
    }

    static async getTicketTypesByEvent(eventId: number) {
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

    static async getEventTicketTypes(eventId: number) {
        return this.getTicketTypesByEvent(eventId);
    }

    static async searchEventsByKeyword(query: string, category?: string) {
        try {
            const pool = await getDBConnection();
            const request = pool.request().input('query', query || '');

            let whereClause = `
                (e.EventName LIKE '%' + @query + '%' OR e.Description LIKE '%' + @query + '%')
                AND e.Status = 'Active'
            `;

            if (category) {
                whereClause += ` AND e.Category = @category`;
                request.input('category', category);
            }

            const result = await request.query(`
                SELECT e.*, o.OrganizerName
                FROM EVENT e
                JOIN ORGANIZER o ON e.OrganizerID = o.OrganizerID
                WHERE ${whereClause}
                ORDER BY e.StartDate ASC
            `);
            return result.recordset;
        } catch (error) {
            console.error('Error in searchEventsByKeyword:', error);
            throw error;
        }
    }

    static async getEventsCountByStatus() {
        try {
            const pool = await getDBConnection();
            const result = await pool.request().query(`
                SELECT Status, COUNT(*) as Count
                FROM EVENT
                GROUP BY Status
            `);
            return result.recordset;
        } catch (error) {
            console.error('Error in getEventsCountByStatus:', error);
            throw error;
        }
    }

    static async getTopEvents(limit: number = 10) {
        try {
            const pool = await getDBConnection();
            const safeLimit = Math.max(1, Math.min(100, Number(limit) || 10));
            const result = await pool.request().query(`
                SELECT TOP ${safeLimit}
                    e.EventID,
                    e.EventName,
                    e.Location,
                    e.StartDate,
                    ISNULL(SUM(r.Quantity), 0) as TicketsSold
                FROM EVENT e
                LEFT JOIN REGISTRATION r ON e.EventID = r.EventID
                GROUP BY e.EventID, e.EventName, e.Location, e.StartDate
                ORDER BY TicketsSold DESC, e.StartDate ASC
            `);
            return result.recordset;
        } catch (error) {
            console.error('Error in getTopEvents:', error);
            throw error;
        }
    }

    static async getDashboardStats() {
        try {
            const pool = await getDBConnection();
            const [eventsResult, registrationsResult, revenueResult] = await Promise.all([
                pool.request().query('SELECT COUNT(*) as TotalEvents FROM EVENT'),
                pool.request().query('SELECT COUNT(*) as TotalRegistrations FROM REGISTRATION'),
                pool.request().query("SELECT ISNULL(SUM(TotalAmount), 0) as TotalRevenue FROM REGISTRATION WHERE PaymentStatus = 'completed' OR PaymentStatus = 'Completed'"),
            ]);

            return {
                totalEvents: eventsResult.recordset[0]?.TotalEvents || 0,
                totalRegistrations: registrationsResult.recordset[0]?.TotalRegistrations || 0,
                totalRevenue: revenueResult.recordset[0]?.TotalRevenue || 0,
            };
        } catch (error) {
            console.error('Error in getDashboardStats:', error);
            throw error;
        }
    }

    static async getSoldTicketsCount(eventId: number) {
        try {
            const pool = await getDBConnection();
            const result = await pool.request()
                .input('eventId', eventId)
                .query('SELECT ISNULL(SUM(Quantity), 0) as SoldTickets FROM REGISTRATION WHERE EventID = @eventId');
            return result.recordset[0]?.SoldTickets || 0;
        } catch (error) {
            console.error('Error in getSoldTicketsCount:', error);
            throw error;
        }
    }

    static async getEventRevenue(eventId: number) {
        try {
            const pool = await getDBConnection();
            const result = await pool.request()
                .input('eventId', eventId)
                .query("SELECT ISNULL(SUM(TotalAmount), 0) as Revenue FROM REGISTRATION WHERE EventID = @eventId AND (PaymentStatus = 'completed' OR PaymentStatus = 'Completed')");
            return result.recordset[0]?.Revenue || 0;
        } catch (error) {
            console.error('Error in getEventRevenue:', error);
            throw error;
        }
    }

    static async getEventFeedback(eventId: number) {
        // Placeholder for future feedback table integration.
        return [];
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
