import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { uploadReceipt, triggerAdminNotification } from '@/lib/notifications';
import { differenceInDays } from 'date-fns';

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const userId = searchParams.get('userId');

  if (!userId || isNaN(Number(userId)) || Number(userId) !== Number(session.user.id)) {
    return NextResponse.json({ error: 'Invalid or unauthorized userId' }, { status: 400 });
  }

  try {
    const subscription = await prisma.subscription.findFirst({
      where: {
        userId: Number(userId),
        status: { in: ['ACTIVE', 'PENDING'] }, // Include PENDING subscriptions
        endDate: { gte: new Date() },
      },
      include: { plan: true },
    });

    console.log('Subscription fetched:', subscription); // Debug log

    if (!subscription) {
      return NextResponse.json(null, { status: 200 });
    }

    if (!subscription.plan) {
      console.error('Plan not found for subscription:', subscription);
      return NextResponse.json({ error: 'Plan not found for subscription' }, { status: 500 });
    }

    const daysRemaining = differenceInDays(new Date(subscription.endDate), new Date());
    return NextResponse.json({
      ...subscription,
      daysRemaining,
    }, { status: 200 });
  } catch (error: any) {
    console.error('Error fetching subscription:', error);
    return NextResponse.json({ error: 'Failed to fetch subscription', details: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const formData = await request.formData();
  const userId = formData.get('userId')?.toString();
  const planId = formData.get('planId')?.toString();
  const receipt = formData.get('receipt');

  if (!userId || !planId || Number(userId) !== Number(session.user.id)) {
    return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
  }

  try {
    const plan = await prisma.plan.findUnique({ where: { id: Number(planId) } });
    if (!plan) return NextResponse.json({ error: 'Plan not found' }, { status: 404 });

    let receiptData = null;
    if (receipt instanceof File && plan.price !== 0) {
      const fileName = `${Date.now()}-${receipt.name}`;
      const url = await uploadReceipt(receipt, fileName);
      receiptData = { url, originalName: receipt.name, fileSize: receipt.size, mimeType: receipt.type, isVerified: false };
    }

    const endDate = new Date();
    endDate.setDate(endDate.getDate() + plan.duration);

    const subscription = await prisma.subscription.create({
      data: {
        userId: Number(userId),
        planId: Number(planId),
        startDate: new Date(),
        endDate,
        status: plan.price === 0 ? 'ACTIVE' : 'PENDING',
      },
    });

    if (receiptData) {
      const receiptRecord = await prisma.receipt.create({ data: { subscriptionId: subscription.id, ...receiptData } });
      await prisma.notification.create({
        data: {
          userId: Number(userId),
          type: 'SUBSCRIPTION_PENDING',
          content: 'Your payment receipt is pending verification.',
          link: '/subscribe',
          isRead: false,
        },
      });
      await triggerAdminNotification('new_receipt', receiptRecord.id);
    }

    return NextResponse.json(subscription);
  } catch (error) {
    console.error('Error creating subscription:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}



// import { NextResponse } from 'next/server';
// import { prisma } from '@/lib/prisma';
// import { getServerSession } from 'next-auth/next';
// import { authOptions } from '@/lib/auth';
// import { uploadReceipt, triggerAdminNotification } from '@/lib/notifications';

// export async function POST(request: Request) {
//   const session = await getServerSession(authOptions);
//   if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

//   const formData = await request.formData();
//   const userId = formData.get('userId')?.toString();
//   const planId = formData.get('planId')?.toString();
//   const receipt = formData.get('receipt');

//   if (!userId || !planId || Number(userId) !== Number(session.user.id)) {
//     return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
//   }

//   try {
//     const plan = await prisma.plan.findUnique({ where: { id: Number(planId) } });
//     if (!plan) return NextResponse.json({ error: 'Plan not found' }, { status: 404 });

//     let receiptData = null;
//     if (receipt instanceof File && plan.price !== 0) {
//       const fileName = `${Date.now()}-${receipt.name}`;
//       const url = await uploadReceipt(receipt, fileName);
//       receiptData = { url, originalName: receipt.name, fileSize: receipt.size, mimeType: receipt.type, isVerified: false };
//     }

//     const endDate = new Date();
//     endDate.setDate(endDate.getDate() + plan.duration);

//     const subscription = await prisma.subscription.create({
//       data: {
//         userId: Number(userId),
//         planId: Number(planId),
//         startDate: new Date(),
//         endDate,
//         status: plan.price === 0 ? 'ACTIVE' : 'PENDING',
//       },
//     });

//     if (receiptData) {
//       const receiptRecord = await prisma.receipt.create({ data: { subscriptionId: subscription.id, ...receiptData } });
//       await prisma.notification.create({
//         data: {
//           userId: Number(userId),
//           type: 'SUBSCRIPTION_PENDING',
//           content: 'Your payment receipt is pending verification.',
//           link: '/subscribe',
//           isRead: false,
//         },
//       });
//       await triggerAdminNotification('new_receipt', receiptRecord.id);
//     }

//     return NextResponse.json(subscription);
//   } catch (error) {
//     console.error('Error creating subscription:', error);
//     return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
//   }
// }


// import { NextResponse } from 'next/server';
// import { prisma } from '@/lib/prisma';
// import { getServerSession } from 'next-auth/next';
// import { authOptions } from '@/lib/auth';
// import { differenceInDays } from 'date-fns';
// import { writeFile } from 'fs/promises';
// import { join } from 'path';

// export async function GET(request: Request) {
//   const { searchParams } = new URL(request.url);
//   const userId = searchParams.get('userId');

//   if (!userId) {
//     return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
//   }

//   try {
//     const subscription = await prisma.subscription.findFirst({
//       where: { userId: Number(userId) },
//       include: { plan: true },
//       orderBy: { createdAt: 'desc' },
//     });

//     if (!subscription) {
//       await prisma.profile.updateMany({
//         where: { userId: Number(userId) },
//         data: { isActive: false },
//       });
//       return NextResponse.json(null);
//     }

//     const daysRemaining = differenceInDays(new Date(subscription.endDate), new Date());
//     const status = subscription.status === 'ACTIVE' && daysRemaining >= 0 ? 'ACTIVE' : subscription.status;

//     if (status === 'EXPIRED' || daysRemaining < 0) {
//       await prisma.profile.updateMany({
//         where: { userId: Number(userId) },
//         data: { isActive: false },
//       });
//       await prisma.notification.create({
//         data: {
//           userId: Number(userId),
//           type: 'SUBSCRIPTION_EXPIRED',
//           content: 'Your subscription has expired. Subscribe to activate your profile.',
//           link: '/subscribe',
//           isRead: false,
//         },
//       });
//     }

//     return NextResponse.json({
//       ...subscription,
//       status,
//       daysRemaining: daysRemaining >= 0 ? daysRemaining : null,
//     });
//   } catch (error) {
//     console.error('Error fetching subscription:', error);
//     return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
//   }
// }

// export async function POST(request: Request) {
//   const session = await getServerSession(authOptions);
//   if (!session?.user?.id) {
//     return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
//   }

//   const formData = await request.formData();
//   const userId = formData.get('userId')?.toString();
//   const planId = formData.get('planId')?.toString();
//   const receipt = formData.get('receipt');

//   if (!userId || !planId) {
//     return NextResponse.json({ error: 'Missing userId or planId' }, { status: 400 });
//   }

//   try {
//     const plan = await prisma.plan.findUnique({ where: { id: Number(planId) } });
//     if (!plan) {
//       return NextResponse.json({ error: 'Plan not found' }, { status: 404 });
//     }

//     if (plan.price !== 0 && !receipt) {
//       return NextResponse.json({ error: 'Receipt required for paid plans' }, { status: 400 });
//     }

//     const endDate = new Date();
//     endDate.setDate(endDate.getDate() + plan.duration);

//     let receiptData = null;
//     if (receipt) {
//       const fileName = `${Date.now()}-${receipt.name}`;
//       const filePath = join(process.cwd(), 'public', 'uploads', fileName);
//       await writeFile(filePath, Buffer.from(await receipt.arrayBuffer()));
//       receiptData = {
//         url: `/uploads/${fileName}`,
//         originalName: receipt.name,
//         fileSize: receipt.size,
//         mimeType: receipt.type,
//         isVerified: false,
//       };
//     }

//     const subscriptionData = {
//       userId: Number(userId),
//       planId: Number(planId),
//       startDate: new Date(),
//       endDate,
//       status: plan.price === 0 ? 'ACTIVE' : 'PENDING',
//     };

//     const subscription = await prisma.subscription.create({
//       data: subscriptionData,
//       include: { plan: true },
//     });

//     if (receiptData) {
//       await prisma.receipt.create({
//         data: {
//           subscriptionId: subscription.id,
//           ...receiptData,
//         },
//       });
//       await prisma.notification.create({
//         data: {
//           userId: Number(userId),
//           type: 'SUBSCRIPTION_PENDING',
//           content: 'Your payment receipt is pending admin verification.',
//           link: '/subscribe',
//           isRead: false,
//         },
//       });
//     }

//     if (plan.price === 0) {
//       await prisma.profile.updateMany({
//         where: { userId: Number(userId) },
//         data: { isActive: true },
//       });
//       await prisma.user.update({
//         where: { id: Number(userId) },
//         data: { isVerified: true },
//       });
//       await prisma.notification.create({
//         data: {
//           userId: Number(userId),
//           type: 'SUBSCRIPTION_APPROVED',
//           content: 'Your free subscription is active!',
//           link: '/subscribe',
//           isRead: false,
//         },
//       });
//       return NextResponse.json(subscription);
//     } else {
//       return NextResponse.json({ ...subscription, message: 'Subscription pending receipt verification' });
//     }
//   } catch (error) {
//     console.error('Error creating subscription:', error);
//     return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
//   }
// }
