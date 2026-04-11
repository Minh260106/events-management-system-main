import { SQLServices } from '@/services/sqlServices'
// app/api/registrations/check/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { getAuthFromRequest } from '@/lib/auth'
import { getDBConnection } from '@/lib/dbConnection'

export const runtime = 'nodejs';

// GET - Check whether current user registered for the event.
export async function GET(request: NextRequest) {
    try {
        const user = getAuthFromRequest(request)
        
        // If user is not logged in, return not registered.
        if (!user) {
            return NextResponse.json({
                success: true,
                isRegistered: false,
                registration: null
            })
        }

        const { searchParams } = new URL(request.url)
        const eventId = searchParams.get('eventId')

        if (!eventId) {
            return NextResponse.json(
                { success: false, error: 'Missing eventId' },
                { status: 400 }
            )
        }

        const pool = await getDBConnection()
        const customerResult = await pool.request()
            .input('email', user.email)
            .query('SELECT TOP 1 CustomerID FROM Customer WHERE Email = @email')

        if (customerResult.recordset.length === 0) {
            return NextResponse.json({
                success: true,
                isRegistered: false,
                registration: null
            })
        }

        const customerId = Number(customerResult.recordset[0].CustomerID)

        // Check existing registration in SQL Server.
        const registration = await SQLServices.checkExistingRegistration(
            parseInt(eventId),
            customerId
        )

        if (registration) {
            return NextResponse.json({
                success: true,
                isRegistered: true,
                registration: {
                    id: registration.RegistrationID,
                    ticketType: registration.TicketType,
                    quantity: registration.Quantity,
                    seats: registration.Seats ? JSON.parse(registration.Seats) : [],
                    ticketCodes: registration.TicketCodes ? JSON.parse(registration.TicketCodes) : [],
                    registeredAt: registration.CreatedAt,
                    status: registration.Status,
                    paymentMethod: registration.PaymentMethod,
                    paymentStatus: registration.PaymentStatus
                }
            })
        }

        return NextResponse.json({
            success: true,
            isRegistered: false,
            registration: null
        })

    } catch (error) {
        console.error('Error checking registration:', error)
        return NextResponse.json(
            { success: false, error: 'Server error' },
            { status: 500 }
        )
    }
}

