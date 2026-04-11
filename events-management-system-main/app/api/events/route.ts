import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { getDBConnection } from '@/lib/dbConnection'
import { SQLServices } from '@/services/sqlServices'

export const runtime = 'nodejs';

// Define types for the event object
interface SQLEvent {
    EventID: number;
    EventName: string;
    StartDate: string;
    Location: string;
    Description?: string;
    Category: string;
    Status?: string;
    OrganizerName: string;
    TicketsSold?: number;
}

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const category = searchParams.get('category')
        const location = searchParams.get('location')
        const query = searchParams.get('q')

        let events: SQLEvent[] = []

        // Fix: Use explicit type checking and type assertions
        const hasCategory = category !== null && category !== undefined && category !== ''
        const hasLocation = location !== null && location !== undefined && location !== ''
        const hasQuery = query !== null && query !== undefined && query !== ''

        if (hasCategory && hasLocation) {
            events = await SQLServices.searchEvents(category!, location!)
        } else if (hasCategory) {
            const allEvents = await SQLServices.getUpcomingEvents()
            events = allEvents.filter((event: SQLEvent) =>
                event.Category.toLowerCase().includes(category!.toLowerCase())
            )
        } else if (hasLocation) {
            const allEvents = await SQLServices.getUpcomingEvents()
            events = allEvents.filter((event: SQLEvent) =>
                event.Location.toLowerCase().includes(location!.toLowerCase())
            )
        } else if (hasQuery) {
            const allEvents = await SQLServices.getUpcomingEvents()
            events = allEvents.filter((event: SQLEvent) =>
                event.EventName.toLowerCase().includes(query!.toLowerCase()) ||
                (event.Description && event.Description.toLowerCase().includes(query!.toLowerCase()))
            )
        } else {
            events = await SQLServices.getUpcomingEvents()
        }

        const serializedEvents = await Promise.all(events.map(async event => {
            // Get registration count from SQL Server
            let vipSoldCount = 0
            let regularSoldCount = 0
            let ticketPrice = 50
            let vipTicketPrice = 100
            let vipSeats = 20
            let regularSeats = 80

            try {
                vipSoldCount = await SQLServices.getTicketCountByType(event.EventID, 'VIP')
                regularSoldCount = await SQLServices.getTicketCountByType(event.EventID, 'Regular')

                const ticketTypes = await SQLServices.getTicketTypesByEvent(event.EventID)
                const vipType = ticketTypes.find((type: any) =>
                    String(type.TicketName || '').toLowerCase() === 'vip'
                )
                const regularType = ticketTypes.find((type: any) =>
                    String(type.TicketName || '').toLowerCase() === 'regular'
                )

                if (regularType) {
                    ticketPrice = Number(regularType.Price) || ticketPrice
                    regularSeats = Number(regularType.Quantity) || regularSeats
                }

                if (vipType) {
                    vipTicketPrice = Number(vipType.Price) || vipTicketPrice
                    vipSeats = Number(vipType.Quantity) || vipSeats
                }
            } catch {
                // If no registrations found, use 0
            }
            
            const registeredCount = vipSoldCount + regularSoldCount
            const maxAttendees = vipSeats + regularSeats

            return {
                id: event.EventID.toString(),
                name: event.EventName,
                date: event.StartDate,
                location: event.Location,
                description: event.Description || "",
                category: event.Category || "Technology",
                status: event.Status?.toLowerCase() || "active",
                organizer: event.OrganizerName,
                ticketsSold: event.TicketsSold || 0,
                ticketPrice,
                vipTicketPrice,
                maxAttendees,
                vipSeats,
                regularSeats,
                registeredCount,
                vipSoldCount,
                regularSoldCount,
                vipRemaining: Math.max(0, vipSeats - vipSoldCount),
                regularRemaining: Math.max(0, regularSeats - regularSoldCount)
            }
        }))

        return NextResponse.json({
            success: true,
            data: serializedEvents,
            count: serializedEvents.length
        })

    } catch (error) {
        console.error('SQL Server error:', error)
        return NextResponse.json({
            success: false,
            error: 'Failed to search events'
        }, { status: 500 })
    }
}

// POST - Create new event (Admin only)
export async function POST(request: NextRequest) {
    try {// Check admin authorization
        const authResult = requireAdmin(request)
        if ('error' in authResult) {
            return authResult.error
        }
        
        const body = await request.json()
        
        const {
            name,
            date,
            location,
            description,
            category,
            ticketPrice,
            vipTicketPrice,
            maxAttendees,
            vipSeats
        } = body

        // Validate required fields
        if (!name || !date || !location || !category) {
            return NextResponse.json({
                success: false,
                error: 'Missing required fields'
            }, { status: 400 })
        }

        const eventStartDate = new Date(date)
        if (Number.isNaN(eventStartDate.getTime())) {
            return NextResponse.json({
                success: false,
                error: 'NgÃ y sá»± kiá»‡n khÃ´ng há»£p lá»‡'
            }, { status: 400 })
        }

        if (eventStartDate < new Date()) {
            return NextResponse.json({
                success: false,
                error: 'KhÃ´ng thá»ƒ táº¡o sá»± kiá»‡n trong quÃ¡ khá»©'
            }, { status: 400 })
        }

        // Calculate regular seats
        const safeMaxAttendees = Math.max(Number(maxAttendees) || 100, 1)
        const safeVipSeats = Math.min(Math.max(Number(vipSeats) || 0, 0), safeMaxAttendees)
        const regularSeats = safeMaxAttendees - safeVipSeats
        const safeTicketPrice = Math.max(Number(ticketPrice) || 50, 0)
        const safeVipTicketPrice = Math.max(Number(vipTicketPrice) || 100, 0)

        if (regularSeats <= 0) {
            return NextResponse.json({
                success: false,
                error: 'Sá»‘ gháº¿ thÆ°á»ng pháº£i lá»›n hÆ¡n 0'
            }, { status: 400 })
        }

        // Create event in SQL Server
        const eventData = {
            OrganizerID: 1, // Default organizer
            EventName: name,
            Location: location,
            StartDate: eventStartDate,
            EndDate: eventStartDate, // Same day event by default
            Description: description || '',
            Category: category,
            Status: 'Active'
        }

        const createdEvent = await SQLServices.createEvent(eventData)

        // Create ticket types so users can purchase right after creating event.
        const pool = await getDBConnection()
        await pool.request()
            .input('eventId', createdEvent.EventID)
            .input('ticketName', 'Regular')
            .input('price', safeTicketPrice)
            .input('quantity', regularSeats)
            .input('sold', 0)
            .input('description', 'Regular ticket')
            .query(`
                INSERT INTO TICKETTYPE (EventID, TicketName, Price, Quantity, Sold, Description)
                VALUES (@eventId, @ticketName, @price, @quantity, @sold, @description)
            `)

        await pool.request()
            .input('eventId', createdEvent.EventID)
            .input('ticketName', 'VIP')
            .input('price', safeVipTicketPrice)
            .input('quantity', safeVipSeats)
            .input('sold', 0)
            .input('description', 'VIP ticket')
            .query(`
                INSERT INTO TICKETTYPE (EventID, TicketName, Price, Quantity, Sold, Description)
                VALUES (@eventId, @ticketName, @price, @quantity, @sold, @description)
            `)

        return NextResponse.json({
            success: true,
            message: 'Event created successfully',
            data: {
                id: createdEvent.EventID,
                name: createdEvent.EventName,
                date: createdEvent.StartDate,
                location: createdEvent.Location,
                description: createdEvent.Description,
                category: createdEvent.Category,
                status: createdEvent.Status?.toLowerCase() || 'active',
                ticketPrice: safeTicketPrice,
                vipTicketPrice: safeVipTicketPrice,
                maxAttendees: safeMaxAttendees,
                vipSeats: safeVipSeats,
                regularSeats
            }
        }, { status: 201 })

    } catch (error) {
        console.error('Error creating event:', error)
        return NextResponse.json({
            success: false,
            error: 'Failed to create event'
        }, { status: 500 })
    }
}

