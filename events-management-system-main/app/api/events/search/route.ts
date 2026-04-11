import { SQLServices } from '@/services/sqlServices'
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

interface SearchEvent {
    EventID: number;
    EventName: string;
    Description?: string;
    Location: string;
    StartDate: string;
    EndDate?: string;
    Category?: string;
    Status?: string;
    OrganizerName?: string;
}

export async function GET(request: NextRequest) {
    try {
        
        const { searchParams } = new URL(request.url);
        const query = searchParams.get('q') || '';
        const category = searchParams.get('category') || '';

        const events: SearchEvent[] = await SQLServices.searchEventsByKeyword(query, category || undefined);

        const serializedEvents = events.map((event: SearchEvent) => ({
            id: event.EventID,
            title: event.EventName,
            eventName: event.EventName,
            description: event.Description,
            location: event.Location,
            date: event.StartDate,
            startDate: event.StartDate,
            endDate: event.EndDate,
            category: event.Category,
            status: event.Status,
            organizer: event.OrganizerName
        }));

        return NextResponse.json({
            success: true,
            events: serializedEvents
        });

    } catch (error) {
        console.error('Search API error:', error);
        return NextResponse.json(
            {
                success: false,
                error: 'Search failed'
            },
            { status: 500 }
        );
    }
}

