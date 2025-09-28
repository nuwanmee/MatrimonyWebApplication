// // app/api/receipts/pending/route.ts
// import { prisma } from '@/lib/prisma';
// import { getServerSession } from 'next-auth';
// import { authOptions } from '@/auth';
// import { NextResponse } from 'next/server';

// export async function GET() {
//   console.log('GET /api/receipts/pending called');
  
//   try {
//     const session = await getServerSession(authOptions);
//     console.log('Session:', session?.user?.id ? 'Valid session' : 'No session');
    
//     if (!session?.user?.id) {
//       console.log('No session or user ID');
//       return NextResponse.json({ error: 'Unauthorized - No session' }, { status: 401 });
//     }

//     if (session.user.role !== 'ADMIN') {
//       console.log('User is not admin, role:', session.user.role);
//       return NextResponse.json({ error: 'Unauthorized - Admin role required' }, { status: 403 });
//     }

//     console.log('Fetching pending receipts from database...');
    
//     // Fetch pending receipts - adjust the model name and fields based on your schema
//     const receipts = await prisma.receipt.findMany({
//       where: {
//         status: 'PENDING'
//       },
//       include: {
//         user: {
//           select: {
//             id: true,
//             name: true,
//             email: true,
//             firstName: true,
//             lastName: true,
//           }
//         }
//       },
//       orderBy: {
//         createdAt: 'desc'
//       }
//     });

//     console.log(`Found ${receipts.length} pending receipts`);

//     // Transform the data to match the expected format
//     const transformedReceipts = receipts.map(receipt => ({
//       id: receipt.id,
//       url: receipt.url,
//       amount: receipt.amount,
//       currency: receipt.currency || 'LKR',
//       paymentMethod: receipt.paymentMethod,
//       submittedAt: receipt.createdAt.toISOString(),
//       userId: receipt.userId,
//       userName: receipt.user?.name || 
//                `${receipt.user?.firstName || ''} ${receipt.user?.lastName || ''}`.trim() || 
//                'Unknown User',
//       userEmail: receipt.user?.email,
//       status: receipt.status,
//       rejectionReason: receipt.rejectionReason,
//       verifiedAt: receipt.verifiedAt?.toISOString() || null,
//       verifiedBy: receipt.verifiedBy,
//     }));

//     console.log('Returning transformed receipts');
//     return NextResponse.json({ receipts: transformedReceipts });

//   } catch (error: any) {
//     console.error('Error in GET /api/receipts/pending:', error);
    
//     // Handle Prisma-specific errors
//     if (error.code === 'P2021') {
//       return NextResponse.json({ 
//         error: 'Table does not exist', 
//         details: 'Receipt table not found in database' 
//       }, { status: 500 });
//     }
    
//     if (error.code && error.code.startsWith('P')) {
//       return NextResponse.json({ 
//         error: 'Database error', 
//         details: error.message 
//       }, { status: 500 });
//     }
    
//     return NextResponse.json(
//       { 
//         error: 'Failed to fetch pending receipts',
//         details: error.message,
//         stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
//       },
//       { status: 500 }
//     );
//   }
// }






import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.role || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const receipts = await prisma.receipt.findMany({
      where: { isVerified: false },
      include: {
        subscription: {
          include: {
            user: { select: { id: true, name: true, email: true } },
            plan: { select: { name: true, price: true } },
          },
        },
      },
    });

    return NextResponse.json({ count: receipts.length, receipts });
  } catch (error) {
    console.error('Error fetching pending receipts:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}



// import { NextResponse } from 'next/server';
// import { prisma } from '@/lib/prisma';
// import { getServerSession } from 'next-auth/next';
// import { authOptions } from '@/lib/auth';

// export async function GET(request: Request) {
//   const session = await getServerSession(authOptions);
//   if (!session?.user?.role || session.user.role !== 'ADMIN') {
//     return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
//   }

//   try {
//     const pendingCount = await prisma.receipt.count({
//       where: { isVerified: false },
//     });

//     return NextResponse.json({ count: pendingCount });
//   } catch (error) {
//     console.error('Error fetching pending receipts:', error);
//     return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
//   }
// }
