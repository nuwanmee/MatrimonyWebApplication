// app/api/receipts/pending/count/route.ts
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/auth';
import { NextResponse } from 'next/server';

export async function GET() {
  console.log('GET /api/receipts/pending/count called');
  
  try {
    const session = await getServerSession(authOptions);
    console.log('Session:', session?.user?.id ? 'Valid session' : 'No session');
    
    if (!session?.user?.id) {
      console.log('No session or user ID');
      return NextResponse.json({ error: 'Unauthorized - No session' }, { status: 401 });
    }

    if (session.user.role !== 'ADMIN') {
      console.log('User is not admin, role:', session.user.role);
      return NextResponse.json({ error: 'Unauthorized - Admin role required' }, { status: 403 });
    }

    console.log('Counting pending payment receipts...');
    
    const count = await prisma.receipt.count({
      where: {
        status: 'PENDING'
      }
    });

    console.log(`Found ${count} pending payment receipts`);
    
    return NextResponse.json({ count });

  } catch (error: any) {
    console.error('Error in GET /api/receipts/pending/count:', error);
    
    // Handle Prisma-specific errors
    if (error.code === 'P2021') {
      return NextResponse.json({ 
        error: 'Table does not exist', 
        details: 'Receipt table not found in database' 
      }, { status: 500 });
    }
    
    if (error.code && error.code.startsWith('P')) {
      return NextResponse.json({ 
        error: 'Database error', 
        details: error.message 
      }, { status: 500 });
    }
    
    return NextResponse.json(
      { 
        error: 'Failed to fetch pending receipts count',
        details: error.message,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: 500 }
    );
  }
}