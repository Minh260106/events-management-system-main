import { SQLServices } from '@/services/sqlServices'
import { NextResponse } from 'next/server'
export const runtime = 'nodejs';

export async function GET(
	request: Request,
	{ params }: { params: { id: string } }
) {
	try {
        const eventId = parseInt(params.id)
		if (isNaN(eventId)) {
			return NextResponse.json(
				{ success: false, error: 'Invalid event ID' },
				{ status: 400 }
			)
		}

		const event = await SQLServices.getEventDetails(eventId)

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
	} catch (error) {
		console.error('Error fetching event details:', error)
		return NextResponse.json(
			{ success: false, error: 'Failed to fetch event details' },
			{ status: 500 }
		)
	}
}

