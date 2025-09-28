import { prisma } from '@/lib/prisma';
import { broadcastSSE } from '@/app/api/sse/route';
import { writeFile } from 'fs/promises';
import { join } from 'path';

export async function triggerAdminNotification(type: string, resourceId: number) {
  try {
    const admins = await prisma.user.findMany({
      where: { role: 'ADMIN' },
      select: { id: true },
    });

    const contentMap: { [key: string]: string } = {
      new_profile: `New profile created with ID ${resourceId} awaits approval.`,
      profile_update: `Profile ID ${resourceId} was updated and requires re-approval.`,
      new_receipt: `New payment receipt with ID ${resourceId} awaits verification.`,
    };

    const content = contentMap[type] || `New ${type} event for resource ID ${resourceId}`;
    const link = type === 'new_receipt' ? '/admin/payments/verify' : '/admin/users/approvals';

    await prisma.notification.createMany({
      data: admins.map((admin) => ({
        userId: admin.id,
        type: type.toUpperCase(),
        content,
        isRead: false,
        link,
      })),
    });

    broadcastSSE('admin-stream', type, { resourceId, content, link });
  } catch (error) {
    console.error('Error triggering admin notification:', error);
  }
}

export async function triggerUserNotification(userId: number, type: string, content: string, link: string) {
  try {
    await prisma.notification.create({
      data: {
        userId,
        type: type.toUpperCase(),
        content,
        isRead: false,
        link,
      },
    });

    broadcastSSE(`user-stream-${userId}`, type, { content, link });
  } catch (error) {
    console.error('Error triggering user notification:', error);
  }
}

export async function uploadReceipt(file: File, fileName: string) {
  const buffer = Buffer.from(await file.arrayBuffer());
  const uploadPath = join(process.cwd(), 'public', 'uploads', fileName);
  await writeFile(uploadPath, buffer);
  return `/uploads/${fileName}`;
}

// import { prisma } from '@/lib/prisma';
// import { broadcastSSE } from '@/app/api/sse/route';
// import { writeFile } from 'fs/promises';
// import { join } from 'path';

// export async function triggerAdminNotification(type: string, resourceId: number) {
//   try {
//     const admins = await prisma.user.findMany({
//       where: { role: 'ADMIN' },
//       select: { id: true },
//     });

//     const contentMap: { [key: string]: string } = {
//       new_profile: `New profile created with ID ${resourceId} awaits approval.`,
//       profile_update: `Profile ID ${resourceId} was updated and requires re-approval.`,
//       new_receipt: `New payment receipt with ID ${resourceId} awaits verification.`,
//     };

//     const content = contentMap[type] || `New ${type} event for resource ID ${resourceId}`;
//     const link = type === 'new_receipt' ? '/admin/payments/verify' : '/admin/users/approvals';

//     await prisma.notification.createMany({
//       data: admins.map((admin) => ({
//         userId: admin.id,
//         type: type.toUpperCase(),
//         content,
//         isRead: false,
//         link,
//       })),
//     });

//     broadcastSSE('admin-stream', type, { resourceId, content, link });
//   } catch (error) {
//     console.error('Error triggering admin notification:', error);
//   }
// }

// export async function triggerUserNotification(userId: number, type: string, content: string, link: string) {
//   try {
//     await prisma.notification.create({
//       data: {
//         userId,
//         type: type.toUpperCase(),
//         content,
//         isRead: false,
//         link,
//       },
//     });

//     broadcastSSE(`user-stream-${userId}`, type, { content, link });
//   } catch (error) {
//     console.error('Error triggering user notification:', error);
//   }
// }

// export async function uploadReceipt(file: File, fileName: string) {
//   const buffer = Buffer.from(await file.arrayBuffer());
//   const uploadPath = join(process.cwd(), 'public', 'uploads', fileName);
//   await writeFile(uploadPath, buffer);
//   return `/uploads/${fileName}`;
// }

// // lib/notifications.ts
// import { pusherServer } from './pusher';

// export const triggerAdminNotification = async (type: string, profileId: string) => {
//   try {
//     await pusherServer.trigger('admin-channel', 'profile-notification', {
//       type,
//       profileId
//     });
//   } catch (error) {
//     console.error('Error triggering notification:', error);
//   }
// };