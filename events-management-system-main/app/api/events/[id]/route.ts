import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { getDBConnection } from '@/lib/dbConnection'
import { SQLServices } from '@/services/sqlServices'

export const runtime = 'nodejs';

export async function GET(
	request: NextRequest,
	{ params }: { params: { id: string } }
) {
	try {
		const eventId = params.id

		if (!eventId) {
			return NextResponse.json(
				{ success: false, error: 'Event ID is required' },
				{ status: 400 }
			)
		}

		const eventsResponse = await fetch(`${request.nextUrl.origin}/api/events`)

		if (!eventsResponse.ok) {
			return NextResponse.json(
				{ success: false, error: 'Failed to fetch events from API' },
				{ status: 500 }
			)
		}

		const eventsData = await eventsResponse.json()

		if (!eventsData.success) {
			return NextResponse.json(
				{ success: false, error: 'Failed to fetch events' },
				{ status: 500 }
			)
		}

		const event = eventsData.data.find((item: any) => item.id === eventId)

		if (!event) {
			return NextResponse.json(
				{ success: false, error: 'Event not found' },
				{ status: 404 }
			)
		}

		return NextResponse.json({
			success: true,
			data: event,
		})
	} catch (error: unknown) {
		console.error('Error fetching event:', error)

		const errorMessage = error instanceof Error
			? error.message
			: 'An unknown error occurred'

		return NextResponse.json(
			{
				success: false,
				error: 'Failed to fetch event',
				details: errorMessage,
			},
			{ status: 500 }
		)
	}
}

export async function DELETE(
	request: NextRequest,
	{ params }: { params: { id: string } }
) {
	try {
        const authResult = requireAdmin(request)
		if ('error' in authResult) {
			return authResult.error
		}

		const eventId = parseInt(params.id)

		if (isNaN(eventId)) {
			return NextResponse.json(
				{ success: false, error: 'Invalid event ID' },
				{ status: 400 }
			)
		}

		const deletedEvent = await SQLServices.deleteEvent(eventId)

		if (!deletedEvent) {
			return NextResponse.json(
				{ success: false, error: 'Event not found' },
				{ status: 404 }
			)
		}

		return NextResponse.json({
			success: true,
			message: 'Xoa su kien thanh cong',
			data: deletedEvent,
		})
	} catch (error) {
		console.error('Error deleting event:', error)
		return NextResponse.json(
			{ success: false, error: 'Failed to delete event', details: error instanceof Error ? error.message : String(error) },
			{ status: 500 }
		)
	}
}

export async function PUT(
	request: NextRequest,
	{ params }: { params: { id: string } }
) {
	try {
        const authResult = requireAdmin(request)
		if ('error' in authResult) {
			return authResult.error
		}

		const eventId = parseInt(params.id)

		if (isNaN(eventId)) {
			return NextResponse.json(
				{ success: false, error: 'Invalid event ID' },
				{ status: 400 }
			)
		}

		const body = await request.json()

		const eventData: Record<string, unknown> = {}
		if (body.name) eventData.EventName = body.name
		if (body.location) eventData.Location = body.location
		if (body.date) eventData.StartDate = new Date(body.date)
		if (body.endDate) eventData.EndDate = new Date(body.endDate)
		if (body.description !== undefined) eventData.Description = body.description
		if (body.category) eventData.Category = body.category
		if (body.status) eventData.Status = body.status

		const updatedEvent = await SQLServices.updateEvent(eventId, eventData)

		if (!updatedEvent) {
			return NextResponse.json(
				{ success: false, error: 'Event not found' },
				{ status: 404 }
			)
		}

		return NextResponse.json({
			success: true,
			message: 'Cap nhat su kien thanh cong',
			data: {
				id: updatedEvent.EventID,
				name: updatedEvent.EventName,
				date: updatedEvent.StartDate,
				location: updatedEvent.Location,
				description: updatedEvent.Description,
				category: updatedEvent.Category,
				status: updatedEvent.Status?.toLowerCase() || 'active',
			},
		})
	} catch (error) {
		console.error('Error updating event:', error)
		return NextResponse.json(
			{ success: false, error: 'Failed to update event' },
			{ status: 500 }
		)
	}
}

