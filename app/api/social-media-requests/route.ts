
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = parseInt(session.user.id);
    const { searchParams } = new URL(req.url);
    const requestedUserId = searchParams.get('userId');

    if (!requestedUserId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    const requests = await prisma.socialMediaRequest.findMany({
      where: {
        OR: [
          { senderId: userId },
          { receiverId: userId },
        ],
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            profile: {
              select: {
                facebookUrl: true,
                instagramUrl: true,
                twitterUrl: true,
                linkedinUrl: true,
              },
            },
          },
        },
        receiver: {
          select: {
            id: true,
            name: true,
            profile: {
              select: {
                facebookUrl: true,
                instagramUrl: true,
                twitterUrl: true,
                linkedinUrl: true,
              },
            },
          },
        },
      },
    });

    // Transform requests to include social media links from Profile
    const transformedRequests = requests.map(request => ({
      id: request.id,
      senderId: request.senderId.toString(),
      receiverId: request.receiverId.toString(),
      status: request.status,
      sender: {
        id: request.sender.id.toString(),
        name: request.sender.name,
      },
      receiver: {
        id: request.receiver.id.toString(),
        name: request.receiver.name,
      },
    }));

    return NextResponse.json({ 
      requests: transformedRequests,
      notifications: [], // Add notification logic if needed
    });
  } catch (error) {
    console.error('GET Social Media Requests error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { senderId, receiverId } = await req.json();

    if (!senderId || !receiverId) {
      return NextResponse.json({ error: 'Sender and receiver IDs are required' }, { status: 400 });
    }

    if (parseInt(senderId) !== parseInt(session.user.id)) {
      return NextResponse.json({ error: 'Unauthorized sender' }, { status: 403 });
    }

    const existingRequest = await prisma.socialMediaRequest.findFirst({
      where: {
        senderId: parseInt(senderId),
        receiverId: parseInt(receiverId),
      },
    });

    if (existingRequest) {
      return NextResponse.json({ error: 'Request already exists' }, { status: 400 });
    }

    const request = await prisma.socialMediaRequest.create({
      data: {
        id: `${senderId}-${receiverId}-${Date.now()}`,
        senderId: parseInt(senderId),
        receiverId: parseInt(receiverId),
        status: 'PENDING',
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            profile: {
              select: {
                facebookUrl: true,
                instagramUrl: true,
                twitterUrl: true,
                linkedinUrl: true,
              },
            },
          },
        },
        receiver: {
          select: {
            id: true,
            name: true,
            profile: {
              select: {
                facebookUrl: true,
                instagramUrl: true,
                twitterUrl: true,
                linkedinUrl: true,
              },
            },
          },
        },
      },
    });

    return NextResponse.json({ request });
  } catch (error) {
    console.error('POST Social Media Request error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { requestId, status } = await req.json();

    if (!requestId || !status) {
      return NextResponse.json({ error: 'Request ID and status are required' }, { status: 400 });
    }

    const request = await prisma.socialMediaRequest.findUnique({
      where: { id: requestId },
      include: {
        receiver: {
          select: { id: true },
        },
      },
    });

    if (!request) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 });
    }

    if (request.receiverId !== parseInt(session.user.id)) {
      return NextResponse.json({ error: 'Unauthorized to update this request' }, { status: 403 });
    }

    const updatedRequest = await prisma.socialMediaRequest.update({
      where: { id: requestId },
      data: { status },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            profile: {
              select: {
                facebookUrl: true,
                instagramUrl: true,
                twitterUrl: true,
                linkedinUrl: true,
              },
            },
          },
        },
        receiver: {
          select: {
            id: true,
            name: true,
            profile: {
              select: {
                facebookUrl: true,
                instagramUrl: true,
                twitterUrl: true,
                linkedinUrl: true,
              },
            },
          },
        },
      },
    });

    return NextResponse.json({ request: updatedRequest });
  } catch (error) {
    console.error('PATCH Social Media Request error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}







// // app/api/social-media-requests/route.ts
// import { NextRequest, NextResponse } from 'next/server';
// import prisma from '@/lib/db';
// import { getServerSession } from 'next-auth';
// import { authOptions } from '../auth/[...nextauth]/route';

// export async function GET(req: NextRequest) {
//   try {
//     const session = await getServerSession(authOptions);
//     if (!session?.user?.id) {
//       return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
//     }

//     const userId = parseInt(session.user.id);
//     const { searchParams } = new URL(req.url);
//     const requestedUserId = searchParams.get('userId');

//     if (!requestedUserId) {
//       return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
//     }

//     const requests = await prisma.socialMediaRequest.findMany({
//       where: {
//         OR: [
//           { senderId: userId },
//           { receiverId: userId }
//         ]
//       },
//       include: {
//         sender: {
//           select: {
//             id: true,
//             name: true,
//             facebookUrl: true,
//             instagramUrl: true,
//             twitterUrl: true,
//             linkedinUrl: true
//           }
//         },
//         receiver: {
//           select: {
//             id: true,
//             name: true,
//             facebookUrl: true,
//             instagramUrl: true,
//             twitterUrl: true,
//             linkedinUrl: true
//           }
//         }
//       }
//     });

//     return NextResponse.json({ 
//       requests: requests || [],
//       notifications: [] // Add notification logic if needed
//     });
//   } catch (error) {
//     console.error('GET Social Media Requests error:', error);
//     return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
//   }
// }

// export async function POST(req: NextRequest) {
//   try {
//     const session = await getServerSession(authOptions);
//     if (!session?.user?.id) {
//       return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
//     }

//     const { senderId, receiverId } = await req.json();
//     if (!senderId || !receiverId) {
//       return NextResponse.json({ error: 'Missing sender or receiver ID' }, { status: 400 });
//     }

//     const request = await prisma.socialMediaRequest.create({
//       data: {
//         id: `${senderId}-${receiverId}-${Date.now()}`,
//         senderId: parseInt(senderId),
//         receiverId: parseInt(receiverId),
//         status: 'PENDING'
//       },
//       include: {
//         sender: {
//           select: { id: true, name: true }
//         },
//         receiver: {
//           select: { id: true, name: true }
//         }
//       }
//     });

//     return NextResponse.json({ request });
//   } catch (error) {
//     console.error('POST Social Media Request error:', error);
//     return NextResponse.json({ error: 'Failed to create request' }, { status: 500 });
//   }
// }

// export async function PATCH(req: NextRequest) {
//   try {
//     const session = await getServerSession(authOptions);
//     if (!session?.user?.id) {
//       return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
//     }

//     const { requestId, status } = await req.json();
//     if (!requestId || !status) {
//       return NextResponse.json({ error: 'Missing request ID or status' }, { status: 400 });
//     }

//     const request = await prisma.socialMediaRequest.update({
//       where: { id: requestId },
//       data: { status },
//       include: {
//         sender: {
//           select: { id: true, name: true }
//         },
//         receiver: {
//           select: { id: true, name: true }
//         }
//       }
//     });

//     return NextResponse.json({ request });
//   } catch (error) {
//     console.error('PATCH Social Media Request error:', error);
//     return NextResponse.json({ error: 'Failed to update request' }, { status: 500 });
//   }
// }









// import { NextResponse } from 'next/server';
// import { prisma } from '@/lib/prisma';

// export async function GET(request: Request) {
//   const { searchParams } = new URL(request.url);
//   const userId = searchParams.get('userId');
//   const requestId = searchParams.get('requestId');

//   if (requestId) {
//     try {
//       // ✅ Use string ID directly - no parseInt!
//       const socialRequest = await prisma.socialMediaRequest.findUnique({
//         where: { id: requestId },
//         include: {
//           sender: {
//             select: {
//               id: true,
//               firstName: true,
//               lastName: true,
//               facebookUrl: true,
//               instagramUrl: true,
//               twitterUrl: true,
//               linkedinUrl: true,
//             },
//           },
//           receiver: {
//             select: {
//               id: true,
//               firstName: true,
//               lastName: true,
//               facebookUrl: true,
//               instagramUrl: true,
//               twitterUrl: true,
//               linkedinUrl: true,
//             },
//           },
//         },
//       });

//       if (!socialRequest) {
//         return NextResponse.json({ error: 'Request not found' }, { status: 404 });
//       }

//       // Check authorization
//       if (userId && ![socialRequest.senderId, socialRequest.receiverId].includes(parseInt(userId))) {
//         return NextResponse.json({ error: 'Unauthorized to view this request' }, { status: 403 });
//       }

//       return NextResponse.json({ request: socialRequest });
//     } catch (error: any) {
//       console.error('Error fetching social media request:', error);
//       return NextResponse.json({ error: `Failed to fetch request: ${error.message}` }, { status: 500 });
//     }
//   }

//   if (!userId) {
//     return NextResponse.json({ error: 'userId is required' }, { status: 400 });
//   }

//   try {
//     const userIdInt = parseInt(userId);
//     if (isNaN(userIdInt)) {
//       return NextResponse.json({ error: 'Invalid userId' }, { status: 400 });
//     }

//     const requests = await prisma.socialMediaRequest.findMany({
//       where: {
//         OR: [{ senderId: userIdInt }, { receiverId: userIdInt }],
//       },
//       include: {
//         sender: {
//           select: {
//             id: true,
//             firstName: true,
//             lastName: true,
//             facebookUrl: true,
//             instagramUrl: true,
//             twitterUrl: true,
//             linkedinUrl: true,
//           },
//         },
//         receiver: {
//           select: {
//             id: true,
//             firstName: true,
//             lastName: true,
//             facebookUrl: true,
//             instagramUrl: true,
//             twitterUrl: true,
//             linkedinUrl: true,
//           },
//         },
//       },
//       orderBy: { createdAt: 'desc' },
//     });

//     const notifications = await prisma.notification.findMany({
//       where: { 
//         userId: userIdInt,
//         type: { in: ['SOCIAL_MEDIA_REQUEST', 'SOCIAL_MEDIA_REQUEST_UPDATE'] }
//       },
//       orderBy: { createdAt: 'desc' },
//     });

//     return NextResponse.json({ requests, notifications });
//   } catch (error: any) {
//     console.error('Error fetching social media requests:', error);
//     return NextResponse.json({ error: `Failed to fetch requests: ${error.message}` }, { status: 500 });
//   }
// }

// export async function POST(request: Request) {
//   try {
//     const { senderId, receiverId } = await request.json();
    
//     // Validate input
//     const senderIdInt = parseInt(senderId);
//     const receiverIdInt = parseInt(receiverId);
    
//     if (isNaN(senderIdInt) || isNaN(receiverIdInt)) {
//       return NextResponse.json({ error: 'Invalid user IDs' }, { status: 400 });
//     }

//     // Check if request already exists
//     const existingRequest = await prisma.socialMediaRequest.findUnique({
//       where: {
//         senderId_receiverId_social: {
//           senderId: senderIdInt,
//           receiverId: receiverIdInt,
//         },
//       },
//     });

//     if (existingRequest) {
//       return NextResponse.json({ error: 'Request already exists' }, { status: 409 });
//     }

//     // Generate unique ID
//     const requestId = `social_${senderIdInt}_${receiverIdInt}_${Date.now()}`;

//     const savedRequest = await prisma.socialMediaRequest.create({
//       data: {
//         id: requestId,
//         senderId: senderIdInt,
//         receiverId: receiverIdInt,
//         status: 'PENDING',
//       },
//       include: {
//         sender: {
//           select: {
//             id: true,
//             firstName: true,
//             lastName: true,
//           },
//         },
//         receiver: {
//           select: {
//             id: true,
//             firstName: true,
//             lastName: true,
//           },
//         },
//       },
//     });

//     // Create notification
//     await prisma.notification.create({
//       data: {
//         userId: receiverIdInt,
//         type: 'SOCIAL_MEDIA_REQUEST',
//         content: `${savedRequest.sender.firstName || 'Someone'} sent you a social media request`,
//         link: `/social-media-requests`,
//       },
//     });

//     return NextResponse.json({ request: savedRequest }, { status: 201 });
//   } catch (error: any) {
//     console.error('Error creating social media request:', error);
//     return NextResponse.json({ error: `Failed to create request: ${error.message}` }, { status: 500 });
//   }
// }

// export async function PATCH(request: Request) {
//   try {
//     const { requestId, status } = await request.json();
    
//     if (!['ACCEPTED', 'REJECTED'].includes(status)) {
//       return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
//     }

//     // ✅ Use string ID directly
//     const socialRequest = await prisma.socialMediaRequest.findUnique({
//       where: { id: requestId },
//       include: {
//         sender: { select: { id: true, firstName: true, lastName: true } },
//         receiver: { select: { id: true, firstName: true, lastName: true } },
//       },
//     });

//     if (!socialRequest) {
//       return NextResponse.json({ error: 'Request not found' }, { status: 404 });
//     }

//     // Update request status
//     const updatedRequest = await prisma.socialMediaRequest.update({
//       where: { id: requestId },
//       data: { 
//         status,
//         updatedAt: new Date(),
//       },
//       include: {
//         sender: {
//           select: {
//             id: true,
//             firstName: true,
//             lastName: true,
//             facebookUrl: true,
//             instagramUrl: true,
//             twitterUrl: true,
//             linkedinUrl: true,
//           },
//         },
//         receiver: {
//           select: {
//             id: true,
//             firstName: true,
//             lastName: true,
//             facebookUrl: true,
//             instagramUrl: true,
//             twitterUrl: true,
//             linkedinUrl: true,
//           },
//         },
//       },
//     });

//     // Create notification for sender
//     await prisma.notification.create({
//       data: {
//         userId: socialRequest.senderId,
//         type: 'SOCIAL_MEDIA_REQUEST_UPDATE',
//         content: `${socialRequest.receiver.firstName || 'Someone'} ${status.toLowerCase()} your social media request`,
//         link: `/social-media-requests`,
//       },
//     });

//     return NextResponse.json({ request: updatedRequest });
//   } catch (error: any) {
//     console.error('Error updating social media request:', error);
//     return NextResponse.json({ error: `Failed to update request: ${error.message}` }, { status: 500 });
//   }
// }