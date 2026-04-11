import { NextResponse } from 'next/server'

export const runtime = 'nodejs';

export async function POST() {
    try {
        // Clear any server-side session if needed
        // For now, just return success as we use client-side storage
        return NextResponse.json({
            success: true,
            message: 'Logged out successfully'
        })
    } catch (error) {
        console.error('Logout error:', error)
        return NextResponse.json(
            { success: false, error: 'Logout failed' },
            { status: 500 }
        )
    }
}

