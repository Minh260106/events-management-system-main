import { SQLServices } from '@/services/sqlServices'
import { NextRequest, NextResponse } from 'next/server'
export const runtime = 'nodejs';

interface SQLTicketType {
	EventName?: string
	TicketName: string
	Price: number
	Quantity: number
	Sold?: number
}

export async function GET(
	request: NextRequest,
	{ params }: { params: { id: string } }
) {
	try {
        const eventId = parseInt(params.id)
		if (isNaN(eventId)) {
			return NextResponse.json(
				{
					success: false,
					error: 'Invalid event ID',
				},
				{ status: 400 }
			)
		}

		const ticketTypes: SQLTicketType[] = await SQLServices.getTicketTypesByEvent(eventId)

		const result = ticketTypes
			.map((ticket: SQLTicketType) => ({
				eventName: ticket.EventName || 'Unknown Event',
				ticketName: ticket.TicketName,
				price: ticket.Price,
				quantity: ticket.Quantity,
				sold: ticket.Sold || 0,
				availableTickets: ticket.Quantity - (ticket.Sold || 0),
			}))
			.filter((ticket) => ticket.availableTickets > 0)

		return NextResponse.json({
			success: true,
			data: result,
		})
	} catch (error) {
		console.error('Error fetching tickets:', error)
		return NextResponse.json(
			{
				success: false,
				error: 'Failed to fetch available tickets',
			},
			{ status: 500 }
		)
	}
}

