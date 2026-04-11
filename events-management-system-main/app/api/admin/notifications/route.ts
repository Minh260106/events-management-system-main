import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { getDBConnection } from '@/lib/dbConnection'

export const runtime = 'nodejs';

// GET - Retrieve pending report notifications.
export async function GET(request: NextRequest) {
    try {
        const authResult = requireAdmin(request)
        if ('error' in authResult) {
            return authResult.error
        }

        const pool = await getDBConnection()
        
        // Get pending reports
        const result = await pool.request().query(`
            SELECT TOP 5
                ReportID as id,
                Name as name,
                IssueType as issueType,
                CreatedAt as createdAt
            FROM REPORT
            WHERE Status = 'pending'
            ORDER BY CreatedAt DESC
        `)

        const recentReports = result.recordset

        // Get pending count
        const countResult = await pool.request().query(`
            SELECT COUNT(*) as pendingCount FROM REPORT WHERE Status = 'pending'
        `)

        const pendingCount = countResult.recordset[0]?.pendingCount || 0

        return NextResponse.json({
            success: true,
            data: {
                pendingCount,
                recentReports
            }
        })

    } catch (error) {
        console.error('Get notifications error:', error)
        // Fallback to empty data if database fails
        return NextResponse.json({
            success: true,
            data: {
                pendingCount: 0,
                recentReports: []
            }
        })
    }
}


