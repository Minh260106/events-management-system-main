import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { getDBConnection } from '@/lib/dbConnection'

export const runtime = 'nodejs';

export async function PUT(
	request: NextRequest,
	{ params }: { params: { id: string } }
) {
	try {
		const authResult = requireAdmin(request)
		if ('error' in authResult) {
			return authResult.error
		}

		const reportId = parseInt(params.id)
		const { status, adminNotes } = await request.json()

		if (!reportId) {
			return NextResponse.json(
				{ success: false, error: 'Report ID is required' },
				{ status: 400 }
			)
		}

		const pool = await getDBConnection()
		
		// Update report in database
		const result = await pool.request()
			.input('id', reportId)
			.input('status', status || 'pending')
			.input('notes', adminNotes || '')
			.query(`
				UPDATE REPORT
				SET Status = @status, AdminNotes = @notes, UpdatedAt = GETDATE()
				OUTPUT INSERTED.ReportID, INSERTED.UpdatedAt
				WHERE ReportID = @id
			`)

		if (result.recordset.length === 0) {
			return NextResponse.json(
				{ success: false, error: 'Report not found' },
				{ status: 404 }
			)
		}

		return NextResponse.json({
			success: true,
			message: 'Cập nhật báo cáo thành công',
			data: {
				id: reportId,
				status: status || 'pending',
				adminNotes: adminNotes || '',
				updatedAt: result.recordset[0].UpdatedAt,
			},
		})
	} catch (error) {
		console.error('Update report error:', error)
		return NextResponse.json(
			{ success: false, error: 'Cập nhật báo cáo thất bại', details: error instanceof Error ? error.message : String(error) },
			{ status: 500 }
		)
	}
}

export async function DELETE(
	request: NextRequest,
	{ params }: { params: { id: string } }
) {
	try {
		const authResult = requireAdmin(request)
		if ('error' in authResult) {
			return authResult.error
		}

		const reportId = parseInt(params.id)

		if (!reportId) {
			return NextResponse.json(
				{ success: false, error: 'Report ID is required' },
				{ status: 400 }
			)
		}

		const pool = await getDBConnection()
		
		// Delete report from database
		const result = await pool.request()
			.input('id', reportId)
			.query(`
				DELETE FROM REPORT
				OUTPUT DELETED.ReportID
				WHERE ReportID = @id
			`)

		if (result.recordset.length === 0) {
			return NextResponse.json(
				{ success: false, error: 'Report not found' },
				{ status: 404 }
			)
		}

		return NextResponse.json({
			success: true,
			message: 'Xóa báo cáo thành công',
			data: { id: reportId },
		})
	} catch (error) {
		console.error('Delete report error:', error)
		return NextResponse.json(
			{ success: false, error: 'Xóa báo cáo thất bại', details: error instanceof Error ? error.message : String(error) },
			{ status: 500 }
		)
	}
}


