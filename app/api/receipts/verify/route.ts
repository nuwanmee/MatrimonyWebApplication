import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/auth';
import { NextResponse } from 'next/server';

interface VerificationRequest {
  receiptId: number;
  isVerified: boolean;
  rejectionReason?: string | null;
}

export async function POST(request: Request) {
  console.log('POST /api/receipts/verify called');
  
  try {
    // Authentication check
    const session = await getServerSession(authOptions);
    console.log('Session:', session?.user?.id ? 'Valid session' : 'No session');
    
    if (!session?.user?.id) {
      console.log('No session or user ID');
      return NextResponse.json({ 
        error: 'Authentication required',
        message: 'Please log in to continue' 
      }, { status: 401 });
    }

    if (session.user.role !== 'ADMIN') {
      console.log('User is not admin, role:', session.user.role);
      return NextResponse.json({ 
        error: 'Insufficient permissions',
        message: 'Admin role required to verify receipts' 
      }, { status: 403 });
    }

    // Parse and validate request body
    let body: VerificationRequest;
    try {
      body = await request.json();
    } catch (parseError) {
      return NextResponse.json({ 
        error: 'Invalid request format',
        message: 'Request body must be valid JSON' 
      }, { status: 400 });
    }

    const { receiptId, isVerified, rejectionReason } = body;

    console.log('Verification request:', { receiptId, isVerified, rejectionReason });

    // Input validation
    if (!receiptId || typeof receiptId !== 'number' || receiptId <= 0) {
      return NextResponse.json({ 
        error: 'Invalid receipt ID',
        message: 'Receipt ID must be a positive number' 
      }, { status: 400 });
    }

    if (typeof isVerified !== 'boolean') {
      return NextResponse.json({ 
        error: 'Invalid verification status',
        message: 'isVerified must be true or false' 
      }, { status: 400 });
    }

    if (!isVerified && (!rejectionReason || rejectionReason.trim().length === 0)) {
      return NextResponse.json({ 
        error: 'Rejection reason required',
        message: 'A rejection reason must be provided when rejecting a receipt' 
      }, { status: 400 });
    }

    // Check if receipt exists and get full details
    const existingReceipt = await prisma.receipt.findUnique({
      where: { id: receiptId },
      include: {
        subscription: {
          include: {
            user: {
              select: { id: true, name: true, email: true }
            },
            plan: {
              select: { name: true, price: true }
            }
          }
        }
      }
    });

    if (!existingReceipt) {
      console.log(`Receipt ${receiptId} not found`);
      return NextResponse.json({ 
        error: 'Receipt not found',
        message: `Receipt with ID ${receiptId} does not exist` 
      }, { status: 404 });
    }

    // Check if receipt is still pending (not already processed)
    if (existingReceipt.isVerified || existingReceipt.rejectionReason) {
      const currentStatus = existingReceipt.isVerified ? 'approved' : 'rejected';
      console.log(`Receipt ${receiptId} is not pending: ${currentStatus}`);
      return NextResponse.json({ 
        error: 'Receipt already processed',
        message: `This receipt has already been ${currentStatus}` 
      }, { status: 409 }); // Conflict status
    }

    // Prepare update data
    const updateData = isVerified ? {
      isVerified: true,
      verifiedAt: new Date(),
      verifiedBy: String(session.user.id),
      rejectionReason: null
    } : {
      isVerified: false,
      rejectionReason: rejectionReason?.trim(),
      // Note: Add rejectedAt and rejectedBy fields to schema if needed
      // rejectedAt: new Date(),
      // rejectedBy: String(session.user.id)
    };

    // Update receipt in database transaction
    const updatedReceipt = await prisma.$transaction(async (tx) => {
      // Update the receipt
      const receipt = await tx.receipt.update({
        where: { id: receiptId },
        data: updateData,
        include: {
          subscription: {
            include: {
              user: {
                select: { id: true, name: true, email: true, firstName: true, lastName: true }
              },
              plan: {
                select: { name: true, price: true }
              }
            }
          }
        }
      });

      // If verified, update subscription status and user account
      if (isVerified) {
        try {
          // Activate the subscription
          await tx.subscription.update({
            where: { id: existingReceipt.subscriptionId },
            data: { status: 'ACTIVE' }
          });

          // Update user status if needed
          await tx.user.update({
            where: { id: existingReceipt.subscription.user.id },
            data: {
              // Add fields based on your requirements
              // isSubscribed: true,
              // subscriptionStatus: 'ACTIVE',
            }
          });

          console.log(`Subscription ${existingReceipt.subscriptionId} activated for user ${existingReceipt.subscription.user.id}`);
        } catch (activationError) {
          console.error('Error activating subscription:', activationError);
          // Let the transaction continue - receipt verification should still succeed
        }
      } else {
        // If rejected, expire the subscription
        try {
          await tx.subscription.update({
            where: { id: existingReceipt.subscriptionId },
            data: { status: 'EXPIRED' }
          });

          console.log(`Subscription ${existingReceipt.subscriptionId} expired due to rejected payment`);
        } catch (expirationError) {
          console.error('Error expiring subscription:', expirationError);
        }
      }

      return receipt;
    });

    console.log(`Receipt ${receiptId} ${isVerified ? 'verified' : 'rejected'} successfully`);

    // Prepare response
    const status = updatedReceipt.isVerified ? 'VERIFIED' : 
                   updatedReceipt.rejectionReason ? 'REJECTED' : 'PENDING';

    const transformedReceipt = {
      id: updatedReceipt.id,
      url: updatedReceipt.url,
      submittedAt: updatedReceipt.createdAt.toISOString(),
      userId: updatedReceipt.subscription.user.id,
      userName: updatedReceipt.subscription.user.name || 
               `${updatedReceipt.subscription.user.firstName || ''} ${updatedReceipt.subscription.user.lastName || ''}`.trim() || 
               'Unknown User',
      userEmail: updatedReceipt.subscription.user.email,
      planName: updatedReceipt.subscription.plan.name,
      planPrice: updatedReceipt.subscription.plan.price,
      status: status,
      rejectionReason: updatedReceipt.rejectionReason,
      verifiedAt: updatedReceipt.verifiedAt?.toISOString() || null,
      verifiedBy: updatedReceipt.verifiedBy,
    };

    const successMessage = isVerified 
      ? `Receipt approved successfully. Subscription activated for ${updatedReceipt.subscription.user.name || updatedReceipt.subscription.user.email}.`
      : `Receipt rejected. Subscription expired for ${updatedReceipt.subscription.user.name || updatedReceipt.subscription.user.email}.`;

    return NextResponse.json({ 
      receipt: transformedReceipt,
      message: successMessage
    }, { status: 200 });

  } catch (error: any) {
    console.error('Error in POST /api/receipts/verify:', error);
    
    // Handle specific Prisma errors
    if (error.code === 'P2025') {
      return NextResponse.json({ 
        error: 'Record not found',
        message: 'The specified receipt no longer exists' 
      }, { status: 404 });
    }
    
    if (error.code === 'P2021') {
      return NextResponse.json({ 
        error: 'Database configuration error',
        message: 'Receipt table not found in database' 
      }, { status: 500 });
    }
    
    if (error.code === 'P2002') {
      return NextResponse.json({ 
        error: 'Duplicate entry',
        message: 'A constraint violation occurred' 
      }, { status: 409 });
    }
    
    if (error.code && error.code.startsWith('P')) {
      return NextResponse.json({ 
        error: 'Database error',
        message: 'A database error occurred while processing the request',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      }, { status: 500 });
    }
    
    // Handle timeout errors
    if (error.name === 'TimeoutError') {
      return NextResponse.json({ 
        error: 'Request timeout',
        message: 'The request took too long to process. Please try again.' 
      }, { status: 408 });
    }
    
    // Generic error handling
    return NextResponse.json({
      error: 'Internal server error',
      message: 'An unexpected error occurred while verifying the receipt',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    }, { status: 500 });
  }
}



// // app/api/receipts/verify/route.ts
// import { prisma } from '@/lib/prisma';
// import { getServerSession } from 'next-auth';
// import { authOptions } from '@/auth';
// import { NextResponse } from 'next/server';

// export async function POST(request: Request) {
//   console.log('POST /api/receipts/verify called');
  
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

//     // Parse request body
//     const body = await request.json();
//     const { receiptId, isVerified, rejectionReason } = body;

//     console.log('Verification request:', { receiptId, isVerified, rejectionReason });

//     if (!receiptId || typeof receiptId !== 'number') {
//       return NextResponse.json({ error: 'Valid receipt ID is required' }, { status: 400 });
//     }

//     if (typeof isVerified !== 'boolean') {
//       return NextResponse.json({ error: 'isVerified must be a boolean' }, { status: 400 });
//     }

//     if (!isVerified && !rejectionReason) {
//       return NextResponse.json({ error: 'Rejection reason is required when rejecting' }, { status: 400 });
//     }

//     // Check if receipt exists and is pending
//     const existingReceipt = await prisma.receipt.findUnique({
//       where: { id: receiptId },
//       select: { id: true, status: true, userId: true }
//     });

//     if (!existingReceipt) {
//       console.log(`Receipt ${receiptId} not found`);
//       return NextResponse.json({ error: 'Receipt not found' }, { status: 404 });
//     }

//     if (existingReceipt.status !== 'PENDING') {
//       console.log(`Receipt ${receiptId} is not pending: ${existingReceipt.status}`);
//       return NextResponse.json({ 
//         error: `Receipt is already ${existingReceipt.status.toLowerCase()}` 
//       }, { status: 400 });
//     }

//     // Update receipt status
//     const updateData = isVerified ? {
//       status: 'VERIFIED' as const,
//       verifiedAt: new Date(),
//       verifiedBy: session.user.id,
//       rejectionReason: null
//     } : {
//       status: 'REJECTED' as const,
//       rejectedAt: new Date(),
//       rejectedBy: session.user.id,
//       rejectionReason: rejectionReason
//     };

//     const updatedReceipt = await prisma.receipt.update({
//       where: { id: receiptId },
//       data: updateData,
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
//       }
//     });

//     console.log(`Receipt ${receiptId} ${isVerified ? 'verified' : 'rejected'} successfully`);

//     // If verified, you might want to activate user subscription or update user status
//     if (isVerified) {
//       try {
//         // Example: Update user subscription status or activate premium features
//         await prisma.user.update({
//           where: { id: existingReceipt.userId },
//           data: {
//             // Add any fields you want to update when payment is verified
//             // isSubscribed: true,
//             // subscriptionStatus: 'ACTIVE',
//             // etc.
//           }
//         });
//         console.log(`User ${existingReceipt.userId} status updated after payment verification`);
//       } catch (userUpdateError) {
//         console.error('Error updating user after payment verification:', userUpdateError);
//         // Don't fail the receipt verification if user update fails
//       }
//     }

//     // Transform the response
//     const transformedReceipt = {
//       id: updatedReceipt.id,
//       url: updatedReceipt.url,
//       amount: updatedReceipt.amount,
//       currency: updatedReceipt.currency || 'LKR',
//       paymentMethod: updatedReceipt.paymentMethod,
//       submittedAt: updatedReceipt.createdAt.toISOString(),
//       userId: updatedReceipt.userId,
//       userName: updatedReceipt.user?.name || 
//                `${updatedReceipt.user?.firstName || ''} ${updatedReceipt.user?.lastName || ''}`.trim() || 
//                'Unknown User',
//       userEmail: updatedReceipt.user?.email,
//       status: updatedReceipt.status,
//       rejectionReason: updatedReceipt.rejectionReason,
//       verifiedAt: updatedReceipt.verifiedAt?.toISOString() || null,
//       verifiedBy: updatedReceipt.verifiedBy,
//     };

//     return NextResponse.json({ 
//       receipt: transformedReceipt,
//       message: `Receipt ${isVerified ? 'approved' : 'rejected'} successfully`
//     });

//   } catch (error: any) {
//     console.error('Error in POST /api/receipts/verify:', error);
    
//     // Handle Prisma-specific errors
//     if (error.code === 'P2025') {
//       return NextResponse.json({ error: 'Receipt not found' }, { status: 404 });
//     }
    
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
//         error: 'Failed to verify receipt',
//         details: error.message,
//         stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
//       },
//       { status: 500 }
//     );
//   }
// }


// import { NextResponse } from 'next/server';
// import { prisma } from '@/lib/prisma';
// import { getServerSession } from 'next-auth/next';
// import { authOptions } from '@/lib/auth';
// import { triggerUserNotification } from '@/lib/notifications';
// import { z } from 'zod';

// const verifyReceiptSchema = z.object({
//   receiptId: z.number().positive(),
//   isVerified: z.boolean(),
//   rejectionReason: z.string().optional(),
// });

// export async function POST(request: Request) {
//   const session = await getServerSession(authOptions);
//   if (!session?.user?.id || session.user.role !== 'ADMIN') {
//     return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
//   }

//   try {
//     const body = await request.json();
//     console.log('Verify request body:', body); // Log incoming data

//     const { receiptId, isVerified, rejectionReason } = verifyReceiptSchema.parse(body);

//     const receipt = await prisma.receipt.findUnique({
//       where: { id: receiptId },
//       include: { subscription: { include: { user: true, plan: true } } }, // Include plan
//     });

//     if (!receipt) {
//       return NextResponse.json({ error: 'Receipt not found' }, { status: 404 });
//     }

//     await prisma.receipt.update({
//       where: { id: receiptId },
//       data: { isVerified, rejectionReason },
//     });

//     const subscriptionData: { status: string; endDate?: Date } = {
//       status: isVerified ? 'ACTIVE' : 'REJECTED',
//     };

//     if (isVerified && receipt.subscription.plan) {
//       const endDate = new Date();
//       endDate.setDate(endDate.getDate() + (receipt.subscription.plan.duration || 30));
//       subscriptionData.endDate = endDate;
//     }

//     await prisma.subscription.update({
//       where: { id: receipt.subscriptionId },
//       data: subscriptionData,
//     });

//     if (isVerified) {
//       await prisma.profile.update({
//         where: { userId: receipt.subscription.userId },
//         data: { isActive: true },
//       });
//       await triggerUserNotification(
//         receipt.subscription.userId,
//         'subscription-approved',
//         'Your subscription has been approved!',
//         '/subscribe'
//       );
//     } else {
//       await triggerUserNotification(
//         receipt.subscription.userId,
//         'subscription-rejected',
//         `Your subscription was rejected: ${rejectionReason || 'No reason provided'}`,
//         '/subscribe'
//       );
//     }

//     return NextResponse.json({ message: 'Receipt processed successfully' });
//   } catch (error) {
//     console.error('Error verifying receipt:', error);
//     if (error instanceof z.ZodError) {
//       return NextResponse.json({ error: 'Invalid input', details: error.errors }, { status: 400 });
//     }
//     return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
//   }
// }