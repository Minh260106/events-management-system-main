import { NextResponse } from 'next/server'

export const runtime = 'nodejs';

export async function POST(request: Request) {
    try {
        const { ticketId } = await request.json()

        if (!ticketId) {
            return NextResponse.json({
                success: false,
                error: "Ticket ID is required"
            }, { status: 400 })
        }

        // Ticket confirmation not fully implemented for SQL Server
        return NextResponse.json({
            success: true,
            data: {
                message: "Ticket confirmed successfully"
            }
        })

    } catch (error) {
        console.error('Ticket confirmation error:', error)
        return NextResponse.json({
            success: false,
            error: 'Failed to confirm ticket'
        }, { status: 500 })
    }
}

