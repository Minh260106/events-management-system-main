// app/api/tickets/purchase/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { SQLServices } from '@/services/sqlServices'

export const runtime = 'nodejs';

interface SeatInfo {
    row: string
    number: number
    id: string
}

export async function POST(request: NextRequest) {
    try {
        // Check authentication - user must be logged in to purchase tickets
        const authResult = requireAuth(request)
        if ('error' in authResult) {
            return authResult.error
        }
        const { user } = authResult
        
        const body = await request.json()
        const { 
            eventId, 
            ticketType, 
            quantity, 
            seats, 
            customerName, 
            customerEmail, 
            unitPrice,
            totalAmount 
        } = body

        // Validate required fields
        if (!eventId || !ticketType || !quantity || !customerName || !customerEmail) {
            return NextResponse.json(
                { success: false, error: 'Missing required fields' },
                { status: 400 }
            )
        }

        // Validate ticket type
        if (!['VIP', 'Regular'].includes(ticketType)) {
            return NextResponse.json(
                { success: false, error: 'Invalid ticket type. Must be VIP or Regular' },
                { status: 400 }
            )
        }

        const event = await SQLServices.getEventDetails(parseInt(eventId))
        if (!event) {
            return NextResponse.json(
                { success: false, error: 'Event not found' },
                { status: 404 }
            )
        }

        const now = new Date()
        const eventDate = new Date(event.StartDate)
        const minAllowedDate = new Date(now)
        minAllowedDate.setMonth(minAllowedDate.getMonth() + 1)
        const maxAllowedDate = new Date(now)
        maxAllowedDate.setMonth(maxAllowedDate.getMonth() + 5)

        if (eventDate < minAllowedDate) {
            return NextResponse.json(
                { success: false, error: 'Tickets are only available for events at least 1 month from now' },
                { status: 400 }
            )
        }

        if (eventDate > maxAllowedDate) {
            return NextResponse.json(
                { success: false, error: 'Tickets are only available for events within the next 5 months' },
                { status: 400 }
            )
        }

        // Here you would typically:
        // 1. Validate the request
        // 2. Check if tickets/seats are available
        // 3. Process payment (integrate with payment gateway)
        // 4. Create ticket records in database
        // 5. Mark seats as sold
        // 6. Send confirmation email

        // Simulate processing delay
        await new Promise(resolve => setTimeout(resolve, 1000))

        // Generate ticket codes for each seat
        const tickets = (seats || []).map((seat: SeatInfo, index: number) => ({
            ticketCode: `TKT-${ticketType === 'VIP' ? 'VIP' : 'REG'}-${Date.now()}-${index + 1}`,
            seatId: seat.id,
            seatRow: seat.row,
            seatNumber: seat.number,
            ticketType,
            price: unitPrice
        }))

        // For now, just return success
        return NextResponse.json({
            success: true,
            message: `${ticketType} ticket purchase successful!`,
            data: {
                orderId: `ORD-${Date.now()}`,
                eventId,
                ticketType,
                quantity,
                tickets,
                customerName,
                customerEmail,
                unitPrice,
                totalAmount,
                purchaseDate: new Date().toISOString(),
                status: 'confirmed'
            }
        })

    } catch (error) {
        console.error('Error processing ticket purchase:', error)
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        )
    }
}

