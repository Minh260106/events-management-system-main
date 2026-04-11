import { SQLServices } from '@/services/sqlServices'
// app/api/registrations/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { getDBConnection } from '@/lib/dbConnection'

export const runtime = 'nodejs';

interface UserRegistration {
    RegistrationID: number
    EventID: number
    EventName?: string
    EventDate?: string
    StartDate?: string
    EventLocation?: string
    Location?: string
    TicketType: string
    Quantity: number
    Seats?: string
    TotalAmount: number
    TicketCodes?: string
    Status: string
    CreatedAt: string
    RegistrationDate?: string
    PaymentMethod?: string
    PaymentStatus?: string
}

export async function POST(request: NextRequest) {
    try {
        const authResult = requireAuth(request)
        if ('error' in authResult) {
            return authResult.error
        }
        const { user } = authResult

        // Always resolve SQL CustomerID by email to avoid stale token userId
        // causing foreign-key failures when creating registrations.
        const pool = await getDBConnection()
        const customerResult = await pool.request()
            .input('email', user.email)
            .query('SELECT TOP 1 CustomerID FROM Customer WHERE Email = @email')

        if (customerResult.recordset.length === 0) {
            return NextResponse.json(
                { success: false, error: 'Account not found in ticketing database. Please login again.' },
                { status: 400 }
            )
        }

        const customerId = Number(customerResult.recordset[0].CustomerID)

        const body = await request.json()
        const {
            eventId,
            ticketType,
            quantity,
            seats,
            unitPrice,
            totalAmount,
            paymentMethod,
            paymentInfo
        } = body

        const parsedQuantity = Number(quantity)
        const normalizedSeats = Array.isArray(seats) ? seats : []

        // Validate required fields
        if (!eventId || !ticketType || !parsedQuantity || parsedQuantity < 1) {
            return NextResponse.json(
                { success: false, error: 'Missing required fields' },
                { status: 400 }
            )
        }

        // Validate ticket limit: Maximum 5 tickets per event per person
        if (parsedQuantity > 5) {
            return NextResponse.json(
                { success: false, error: 'Maximum 5 tickets allowed per event. Please reduce your order.' },
                { status: 400 }
            )
        }

        if (ticketType !== 'VIP' && ticketType !== 'Regular') {
            return NextResponse.json(
                { success: false, error: 'Invalid ticket type' },
                { status: 400 }
            )
        }

        if (normalizedSeats.length !== parsedQuantity) {
            return NextResponse.json(
                { success: false, error: 'Number of seats must match quantity' },
                { status: 400 }
            )
        }

        const seatIds = normalizedSeats.map((seat: { id?: string }) => seat?.id).filter(Boolean)
        if (seatIds.length !== parsedQuantity || new Set(seatIds).size !== parsedQuantity) {
            return NextResponse.json(
                { success: false, error: 'Seat selection is invalid or duplicated' },
                { status: 400 }
            )
        }

        // Validate payment method
        if (!paymentMethod || !['momo', 'visa', 'bank'].includes(paymentMethod)) {
            return NextResponse.json(
                { success: false, error: 'Please select a valid payment method' },
                { status: 400 }
            )
        }

        // Ensure event exists.
        let event
        try {
            event = await SQLServices.getEventDetails(parseInt(eventId))
        } catch (err) {
            console.error('Error fetching event:', err)
        }

        if (!event) {
            return NextResponse.json(
                { success: false, error: 'Event not found' },
                { status: 404 }
            )
        }

        // Ensure event is still active.
        const eventDate = new Date(event.StartDate)
        const now = new Date()
        const minAllowedDate = new Date(now)
        minAllowedDate.setMonth(minAllowedDate.getMonth() + 1)
        const maxAllowedDate = new Date(now)
        maxAllowedDate.setMonth(maxAllowedDate.getMonth() + 5)
        
        if (eventDate < now) {
            return NextResponse.json(
                { success: false, error: 'Event has already ended' },
                { status: 400 }
            )
        }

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

        if (event.Status === 'Cancelled') {
            return NextResponse.json(
                { success: false, error: 'Event has been cancelled' },
                { status: 400 }
            )
        }

        // Ensure user has not already registered.
        const existingRegistration = await SQLServices.checkExistingRegistration(
            parseInt(eventId),
            customerId
        )

        if (existingRegistration) {
            return NextResponse.json(
                { success: false, error: 'You have already registered for this event' },
                { status: 400 }
            )
        }

        // Check remaining seats by ticket type configured for the event.
        const ticketTypes = await SQLServices.getEventTicketTypes(parseInt(eventId))
        const selectedType = ticketTypes.find((item: any) => String(item.TicketName).toLowerCase() === String(ticketType).toLowerCase())

        if (!selectedType) {
            return NextResponse.json(
                { success: false, error: 'Ticket type not found for this event' },
                { status: 400 }
            )
        }

        const availableForType = Math.max(
            0,
            Number(selectedType.Quantity || 0) - Number(selectedType.Sold || 0)
        )

        if (availableForType < parsedQuantity) {
            return NextResponse.json(
                {
                    success: false,
                    error: availableForType === 0
                        ? `${ticketType} tickets are sold out`
                        : `Only ${availableForType} ${ticketType} tickets are left`
                },
                { status: 400 }
            )
        }

        // Create registration.
        const ticketCodes = Array.from({ length: parsedQuantity }, (_, i) => 
            `TKT-${ticketType === 'VIP' ? 'VIP' : 'REG'}-${Date.now()}-${i + 1}`
        )

        // Determine payment status (MoMo and Bank are pending, simulated Visa is completed)
        const paymentStatus = paymentMethod === 'visa' ? 'completed' : 'pending'

        // Insert into SQL Server
        const result = await SQLServices.createRegistration({
            eventId: parseInt(eventId),
            userId: customerId,
            customerName: user.name || user.email,
            email: user.email,
            ticketType,
            quantity: parsedQuantity,
            seats: normalizedSeats,
            unitPrice: unitPrice || 0,
            totalAmount: totalAmount || 0,
            paymentMethod,
            paymentInfo: paymentInfo || {},
            paymentStatus,
            ticketCodes,
            eventName: event.EventName,
            eventDate: new Date(event.StartDate),
            eventLocation: event.Location
        })

        // Payment method display names
        const paymentMethodNames = {
            momo: 'MoMo Wallet',
            visa: 'Visa/MasterCard',
            bank: 'Bank Transfer'
        }

        return NextResponse.json({
            success: true,
            message: paymentStatus === 'completed' 
                ? 'Registration and payment completed successfully!'
                : 'Registration created. Please complete payment.',
            data: {
                registrationId: result.RegistrationID,
                eventId,
                eventName: event.EventName,
                ticketType,
                quantity: parsedQuantity,
                ticketCodes,
                totalAmount,
                registeredAt: result.CreatedAt,
                status: 'confirmed',
                paymentMethod: paymentMethodNames[paymentMethod as keyof typeof paymentMethodNames],
                paymentStatus
            }
        }, { status: 201 })

    } catch (error) {
        console.error('Error creating registration:', error)
        console.error('Error stack:', error instanceof Error ? error.stack : 'No stack')
        return NextResponse.json(
            { success: false, error: 'Server error while creating registration', details: error instanceof Error ? error.message : String(error) },
            { status: 500 }
        )
    }
}

// GET - Get current user registrations.
export async function GET(request: NextRequest) {
    try {
        const authResult = requireAuth(request)
        if ('error' in authResult) {
            return authResult.error
        }
        const { user } = authResult

        const pool = await getDBConnection()
        const customerResult = await pool.request()
            .input('email', user.email)
            .query('SELECT TOP 1 CustomerID FROM Customer WHERE Email = @email')

        if (customerResult.recordset.length === 0) {
            return NextResponse.json({
                success: true,
                data: [],
                count: 0
            })
        }

        const customerId = Number(customerResult.recordset[0].CustomerID)

        // Fetch user registrations from SQL Server.
        const registrations: UserRegistration[] = await SQLServices.getRegistrationsByUserId(customerId)

        const formattedRegistrations = registrations.map((reg: UserRegistration) => ({
            id: String(reg.RegistrationID),
            eventId: String(reg.EventID),
            eventName: reg.EventName || 'Unknown Event',
            eventDate: reg.EventDate || reg.StartDate || '',
            eventLocation: reg.EventLocation || reg.Location || '',
            ticketType: reg.TicketType || 'Regular',
            quantity: reg.Quantity,
            seats: reg.Seats ? JSON.parse(reg.Seats) : [],
            totalAmount: reg.TotalAmount,
            ticketCodes: reg.TicketCodes ? JSON.parse(reg.TicketCodes) : [],
            status: 'confirmed', // Default to confirmed since we don't have a status column
            registeredAt: reg.RegistrationDate || reg.CreatedAt || new Date().toISOString(),
            paymentMethod: reg.PaymentMethod,
            paymentStatus: reg.PaymentStatus
        }))

        return NextResponse.json({
            success: true,
            data: formattedRegistrations,
            count: formattedRegistrations.length
        })

    } catch (error) {
        console.error('Error fetching registrations:', error)
        return NextResponse.json(
            { success: false, error: 'Server error while fetching registrations' },
            { status: 500 }
        )
    }
}

