import { SQLServices } from '@/services/sqlServices'
import { NextResponse } from 'next/server'
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

interface UpcomingEvent {
    EventID: number;
    EventName: string;
    Location: string;
    StartDate: string;
    EndDate?: string;
    Description?: string;
    Category?: string;
    Status?: string;
    OrganizerName?: string;
    TicketsSold?: number;
    Revenue?: number;
}

export async function GET() {
    try {
        
        const events: UpcomingEvent[] = await SQLServices.getUpcomingEvents(10);

        const serializedEvents = events.map((event: UpcomingEvent) => ({
            eventId: event.EventID,
            eventName: event.EventName,
            location: event.Location,
            startDate: event.StartDate,
            endDate: event.EndDate,
            description: event.Description,
            category: event.Category,
            status: event.Status,
            organizerName: event.OrganizerName,
            ticketsSold: event.TicketsSold || 0,
            revenue: event.Revenue || 0
        }));

        return NextResponse.json({
            success: true,
            data: serializedEvents
        });
    } catch (error) {
        console.error('Error fetching upcoming events:', error);
        return NextResponse.json({
            success: false,
            error: 'Failed to fetch upcoming events'
        }, { status: 500 });
    }
}

