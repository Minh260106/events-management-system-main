import { NextRequest, NextResponse } from 'next/server';
import { SQLServices } from '@/services/sqlServices';

export const runtime = 'nodejs';

type SQLAction =
    | 'upcoming'
    | 'search'
    | 'stats'
    | 'top-events'
    | 'category-stats'
    | 'dashboard'
    | 'all';

type SQLPostAction =
    | 'event-details'
    | 'ticket-types'
    | 'sold-tickets'
    | 'revenue'
    | 'feedback'
    | 'health';

export async function GET(request: NextRequest) {
    try {
        const action = request.nextUrl.searchParams.get('action') as SQLAction | null;

        switch (action) {
            case 'upcoming': {
                const events = await SQLServices.getUpcomingEvents();
                return NextResponse.json(events);
            }
            case 'search': {
                const category = request.nextUrl.searchParams.get('category') || '';
                const location = request.nextUrl.searchParams.get('location') || '';
                const searchResults = await SQLServices.searchEvents(category, location);
                return NextResponse.json(searchResults);
            }
            case 'stats': {
                const stats = await SQLServices.getEventsCountByStatus();
                return NextResponse.json(stats);
            }
            case 'top-events': {
                const limitValue = request.nextUrl.searchParams.get('limit');
                const parsedLimit = Number.parseInt(limitValue || '10', 10);
                const topEvents = await SQLServices.getTopEvents(Number.isNaN(parsedLimit) ? 10 : parsedLimit);
                return NextResponse.json(topEvents);
            }
            case 'category-stats': {
                const categoryStats = await SQLServices.getCategoryStats();
                return NextResponse.json(categoryStats);
            }
            case 'dashboard': {
                const dashboardStats = await SQLServices.getDashboardStats();
                return NextResponse.json(dashboardStats);
            }
            case 'all': {
                const allEvents = await SQLServices.getAllEvents();
                return NextResponse.json(allEvents);
            }
            default:
                return NextResponse.json(
                    { error: 'Invalid action parameter. Valid actions: upcoming, search, stats, top-events, category-stats, dashboard, all' },
                    { status: 400 }
                );
        }
    } catch (error: unknown) {
        console.error('SQL API Error:', error);
        return NextResponse.json(
            {
                error: 'Internal Server Error',
                message: error instanceof Error ? error.message : 'Unknown error',
            },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json() as { action?: SQLPostAction; eventId?: number };
        const { action, eventId } = body;

        switch (action) {
            case 'event-details': {
                if (!eventId) {
                    return NextResponse.json({ error: 'eventId is required' }, { status: 400 });
                }
                const eventDetails = await SQLServices.getEventDetails(eventId);
                return NextResponse.json(eventDetails);
            }
            case 'ticket-types': {
                if (!eventId) {
                    return NextResponse.json({ error: 'eventId is required' }, { status: 400 });
                }
                const ticketTypes = await SQLServices.getEventTicketTypes(eventId);
                return NextResponse.json(ticketTypes);
            }
            case 'sold-tickets': {
                if (!eventId) {
                    return NextResponse.json({ error: 'eventId is required' }, { status: 400 });
                }
                const soldTickets = await SQLServices.getSoldTicketsCount(eventId);
                return NextResponse.json({ eventId, soldTickets });
            }
            case 'revenue': {
                if (!eventId) {
                    return NextResponse.json({ error: 'eventId is required' }, { status: 400 });
                }
                const revenue = await SQLServices.getEventRevenue(eventId);
                return NextResponse.json({ eventId, revenue });
            }
            case 'feedback': {
                if (!eventId) {
                    return NextResponse.json({ error: 'eventId is required' }, { status: 400 });
                }
                const feedback = await SQLServices.getEventFeedback(eventId);
                return NextResponse.json(feedback);
            }
            case 'health': {
                const health = await SQLServices.healthCheck();
                return NextResponse.json(health);
            }
            default:
                return NextResponse.json(
                    { error: 'Invalid action parameter. Valid actions: event-details, ticket-types, sold-tickets, revenue, feedback, health' },
                    { status: 400 }
                );
        }
    } catch (error: unknown) {
        console.error('SQL API POST Error:', error);
        return NextResponse.json(
            {
                error: 'Internal Server Error',
                message: error instanceof Error ? error.message : 'Unknown error',
            },
            { status: 500 }
        );
    }
}

