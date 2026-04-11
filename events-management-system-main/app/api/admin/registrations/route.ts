import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { SQLServices } from '@/services/sqlServices'

export const runtime = 'nodejs'

export async function GET(request: NextRequest) {
    try {
        const authResult = requireAdmin(request)
        if ('error' in authResult) {
            return authResult.error
        }

        const { searchParams } = new URL(request.url)
        const limit = Number(searchParams.get('limit') || 200)
        const registrations = await SQLServices.getAllRegistrations(limit)

        const formatted = registrations.map((registration: any) => ({
            id: String(registration.RegistrationID),
            eventId: String(registration.EventID),
            eventName: registration.EventName,
            eventDate: registration.EventDate,
            customerId: String(registration.CustomerID),
            customerName: registration.CustomerName,
            customerEmail: registration.CustomerEmail,
            ticketType: registration.TicketType || 'Unknown',
            quantity: Number(registration.Quantity || 0),
            seats: registration.Seats ? JSON.parse(registration.Seats) : [],
            ticketCodes: registration.TicketCodes ? JSON.parse(registration.TicketCodes) : [],
            totalAmount: Number(registration.TotalAmount || 0),
            paymentStatus: registration.PaymentStatus,
            paymentMethod: registration.PaymentMethod,
            registeredAt: registration.RegistrationDate
        }))

        return NextResponse.json({
            success: true,
            count: formatted.length,
            data: formatted
        })
    } catch (error) {
        console.error('Error fetching admin registrations:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to fetch registrations' },
            { status: 500 }
        )
    }
}

