import { SQLServices } from '@/services/sqlServices'
import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'

export const runtime = 'nodejs';

export async function GET(
	request: NextRequest,
	{ params }: { params: { id: string } }
) {
	try {
        const authResult = requireAuth(request)
		if ('error' in authResult) {
			return authResult.error
		}

		const registrationId = parseInt(params.id)
		if (isNaN(registrationId)) {
			return NextResponse.json(
				{ success: false, error: 'Invalid registration ID' },
				{ status: 400 }
			)
		}

		const registration = await SQLServices.getRegistrationById(registrationId)

		if (!registration) {
			return NextResponse.json(
				{ success: false, error: 'Registration not found' },
				{ status: 404 }
			)
		}

		const isAdmin = authResult.user.role === 'admin'
		if (!isAdmin) {
			const customer = await SQLServices.getCustomerByEmail(authResult.user.email)
			if (!customer || Number(customer.CustomerID) !== Number(registration.CustomerID)) {
				return NextResponse.json(
					{ success: false, error: 'Forbidden - You can only access your own registration' },
					{ status: 403 }
				)
			}
		}

		return NextResponse.json({
			success: true,
			data: registration,
		})
	} catch (error) {
		console.error('Error fetching registration:', error)
		return NextResponse.json(
			{ success: false, error: 'Failed to fetch registration' },
			{ status: 500 }
		)
	}
}

export async function DELETE(
	request: NextRequest,
	{ params }: { params: { id: string } }
) {
	try {
        const authResult = requireAuth(request)
		if ('error' in authResult) {
			return authResult.error
		}

		const registrationId = parseInt(params.id)
		if (isNaN(registrationId)) {
			return NextResponse.json(
				{ success: false, error: 'Invalid registration ID' },
				{ status: 400 }
			)
		}

		const existingRegistration = await SQLServices.getRegistrationById(registrationId)
		if (!existingRegistration) {
			return NextResponse.json(
				{ success: false, error: 'Registration not found' },
				{ status: 404 }
			)
		}

		const isAdmin = authResult.user.role === 'admin'
		if (!isAdmin) {
			const customer = await SQLServices.getCustomerByEmail(authResult.user.email)
			if (!customer || Number(customer.CustomerID) !== Number(existingRegistration.CustomerID)) {
				return NextResponse.json(
					{ success: false, error: 'Forbidden - You can only cancel your own registration' },
					{ status: 403 }
				)
			}
		}

		const registration = await SQLServices.deleteRegistration(registrationId)
		if (!registration) {
			return NextResponse.json(
				{ success: false, error: 'Registration not found' },
				{ status: 404 }
			)
		}

		return NextResponse.json({
			success: true,
			message: 'Huy dang ky thanh cong',
			data: registration,
		})
	} catch (error) {
		console.error('Error deleting registration:', error)
		return NextResponse.json(
			{ success: false, error: 'Failed to cancel registration' },
			{ status: 500 }
		)
	}
}

