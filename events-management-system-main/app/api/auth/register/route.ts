import { NextResponse } from 'next/server'
import { hashPassword } from '@/lib/auth'
import { getDBConnection } from '@/lib/dbConnection'

export const runtime = 'nodejs';

export async function POST(request: Request) {
    try {
        const { email, password, name } = await request.json()

        // Validate input
        if (!email || !password || !name) {
            return NextResponse.json(
                { success: false, error: 'Name, email, and password are required' },
                { status: 400 }
            )
        }

        if (password.length < 6) {
            return NextResponse.json(
                { success: false, error: 'Password must be at least 6 characters' },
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

        // Check if user already exists
        const existingUser = await pool.request()
            .input('email', email)
            .query(`SELECT CustomerID FROM Customer WHERE Email = @email`)

        if (existingUser.recordset.length > 0) {
            return NextResponse.json(
                { success: false, error: 'Email is already in use' },
                { status: 400 }
            )
        }

        // Create new user
        const hashedPassword = await hashPassword(password)
        const result = await pool.request()
            .input('name', name)
            .input('email', email)
            .input('password', hashedPassword)
            .query(`
                INSERT INTO Customer (FullName, Email, PasswordHash)
                OUTPUT INSERTED.CustomerID, INSERTED.FullName, INSERTED.Email
                VALUES (@name, @email, @password)
            `)

        const newUser = result.recordset[0]

        return NextResponse.json({
            success: true,
            message: 'Registration successful. Please log in.',
            data: {
                id: newUser.CustomerID.toString(),
                email: newUser.Email,
                name: newUser.FullName,
                role: 'user'
            }
        }, { status: 201 })

    } catch (error) {
        console.error('Registration error:', error)
        return NextResponse.json(
            { success: false, error: 'Registration failed' },
            { status: 500 }
        )
    }
}

