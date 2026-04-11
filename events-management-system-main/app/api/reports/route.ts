import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { getDBConnection } from '@/lib/dbConnection'

export const runtime = 'nodejs';

// POST - Create a new report (public)
export async function POST(request: NextRequest) {
    try {
        const { name, email, issueType, description } = await request.json()

        // Validate input
        if (!name || !email || !issueType || !description) {
            return NextResponse.json(
                { success: false, error: 'Please fill in all required fields' },
                { status: 400 }
            )
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!emailRegex.test(email)) {
            return NextResponse.json(
                { success: false, error: 'Invalid email format' },
                { status: 400 }
            )
        }

        const pool = await getDBConnection()
        
        // Insert report into database
        const result = await pool.request()
            .input('name', name)
            .input('email', email)
            .input('issueType', issueType)
            .input('description', description)
            .input('status', 'pending')
            .query(`
                INSERT INTO REPORT (Name, Email, IssueType, Description, Status, AdminNotes, CreatedAt, UpdatedAt)
                OUTPUT INSERTED.ReportID, INSERTED.CreatedAt, INSERTED.UpdatedAt
                VALUES (@name, @email, @issueType, @description, @status, '', GETDATE(), GETDATE())
            `)

        const reportData = result.recordset[0]

        return NextResponse.json({
            success: true,
            message: 'Report submitted successfully!',
            data: {
                id: reportData.ReportID,
                name,
                email,
                issueType,
                description,
                status: 'pending',
                createdAt: reportData.CreatedAt,
                updatedAt: reportData.UpdatedAt,
                adminNotes: ''
            }
        }, { status: 201 })

    } catch (error) {
        console.error('Create report error:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to submit report', details: error instanceof Error ? error.message : String(error) },
            { status: 500 }
        )
    }
}

// GET - Get report list (admin only)
export async function GET(request: NextRequest) {
    try {
        const authResult = requireAdmin(request)
        if ('error' in authResult) {
            return authResult.error
        }

        const pool = await getDBConnection()
        
        // Get all reports from database
        const result = await pool.request().query(`
            SELECT 
                ReportID as id,
                Name as name,
                Email as email,
                IssueType as issueType,
                Description as description,
                Status as status,
                AdminNotes as adminNotes,
                CreatedAt as createdAt,
                UpdatedAt as updatedAt
            FROM REPORT
            ORDER BY CreatedAt DESC
        `)

        const reports = result.recordset

        // Calculate stats
        const stats = {
            pending: reports.filter((r: any) => r.status === 'pending').length,
            inProgress: reports.filter((r: any) => r.status === 'in-progress').length,
            resolved: reports.filter((r: any) => r.status === 'resolved').length,
            total: reports.length
        }

        return NextResponse.json({
            success: true,
            data: reports,
            pagination: {
                page: 1,
                limit: 100,
                total: reports.length,
                totalPages: 1
            },
            stats
        })

    } catch (error) {
        console.error('Get reports error:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to fetch reports', details: error instanceof Error ? error.message : String(error) },
            { status: 500 }
        )
    }
}

