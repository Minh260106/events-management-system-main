import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { SQLServices } from '@/services/sqlServices'

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    try {
        const authResult = requireAdmin(request)
        if ('error' in authResult) {
            return authResult.error
        }

        const dashboardStats = await SQLServices.getDashboardStats()
        const upcomingEvents = await SQLServices.getUpcomingEvents(5)
        const topEvents = await SQLServices.getTopEvents(5)

        return NextResponse.json({
            success: true,
            data: {
                totalEvents: dashboardStats.totalEvents,
                totalUsers: 0,
                totalTickets: dashboardStats.totalRegistrations,
                totalRevenue: dashboardStats.totalRevenue,
                upcomingEvents,
                topEvents
            }
        })
    } catch (error) {
        console.error('Error fetching admin stats:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to fetch admin stats' },
            { status: 500 }
        )
    }
}

