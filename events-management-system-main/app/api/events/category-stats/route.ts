import { SQLServices } from '@/services/sqlServices'
import { NextResponse } from 'next/server'
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

interface CategoryStat {
    Category: string;
    EventCount: number;
    ActiveCount?: number;
}

export async function GET() {
    try {
        
        const stats: CategoryStat[] = await SQLServices.getCategoryStats();

        const result = stats.map((stat: CategoryStat) => ({
            category: stat.Category,
            eventCount: stat.EventCount,
            activeCount: stat.ActiveCount
        }));

        return NextResponse.json({
            success: true,
            data: result
        });
    } catch (error) {
        console.error('Error fetching category stats:', error);
        return NextResponse.json({
            success: false,
            error: 'Failed to fetch category statistics'
        }, { status: 500 });
    }
}

