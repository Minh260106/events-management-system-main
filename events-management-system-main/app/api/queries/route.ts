import { SQLServices } from '@/services/sqlServices'
import { NextResponse } from 'next/server'
import { getDBConnection } from '@/lib/dbConnection'
export const runtime = 'nodejs';

interface QueryEvent {
    Status?: string
    StartDate: string
    TicketsSold?: number
}

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url)
    const queryType = searchParams.get('type')

    try {
        let result

        switch (queryType) {
            case 'upcoming-events':
                result = await SQLServices.getUpcomingEvents(10)
                break

            case 'events-by-category-location':
                const category = searchParams.get('category') || ''
                const location = searchParams.get('location') || ''
                result = await SQLServices.searchEvents(category, location)
                break

            case 'event-status-count':
                // Get all events and count by status
                const allEvents: QueryEvent[] = await SQLServices.getAllEvents(500)
                const statusCount = {
                    active: allEvents.filter((e: QueryEvent) => e.Status === 'Active').length,
                    inactive: allEvents.filter((e: QueryEvent) => e.Status !== 'Active').length,
                    total: allEvents.length
                }
                result = statusCount
                break

            case 'user-ticket-count':
                const userId = searchParams.get('userId')
                if (!userId) throw new Error('User ID required')
                // Get registrations for user
                const pool = await getDBConnection()
                const registrations = await pool.request()
                    .input('customerId', parseInt(userId))
                    .query('SELECT COUNT(*) as ticketCount FROM REGISTRATION WHERE CustomerID = @customerId')
                result = { userId, ticketCount: registrations.recordset[0]?.ticketCount || 0 }
                break

            case 'events-next-7-days':
                const allUpcoming: QueryEvent[] = await SQLServices.getUpcomingEvents(500)
                const nextWeek = allUpcoming.filter((e: QueryEvent) => {
                    const eventDate = new Date(e.StartDate)
                    const today = new Date()
                    const sevenDaysLater = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000)
                    return eventDate <= sevenDaysLater
                })
                result = nextWeek
                break

            case 'event-categories':
                result = await SQLServices.getCategoryStats()
                break

            case 'top-events':
                const events: QueryEvent[] = await SQLServices.getAllEvents(500)
                const sorted = events.sort((a: QueryEvent, b: QueryEvent) => (b.TicketsSold || 0) - (a.TicketsSold || 0))
                result = sorted.slice(0, 10)
                break

            default:
                return NextResponse.json({ error: 'Invalid query type' }, { status: 400 })
        }

        return NextResponse.json({ success: true, data: result })

    } catch (error) {
        console.error('Query error:', error)
        return NextResponse.json({
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error'
        }, { status: 500 })
    }
}

