import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function GET() {
    try {
        // Return mock revenue analytics data
        return NextResponse.json({
            success: true,
            data: {
                totalRevenue: 0,
                revenueByEvent: [],
                revenueByCategory: [],
                revenueByDate: []
            }
        });

    } catch (error) {
        console.error('Analytics API error:', error);
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to fetch revenue data',
                details: error instanceof Error ? error.message : 'Unknown error'
            },
            { status: 500 }
        );
    }
}

