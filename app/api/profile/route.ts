import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/auth';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = parseInt(session.user.id);
  const data = await request.json();

  // Validate required fields
  if (!data.sex || !data.birthday || !data.district) {
    return NextResponse.json({ error: 'Missing required fields: sex, birthday, district' }, { status: 400 });
  }

  try {
    // Check if user has an active subscription
    const activeSubscription = await prisma.subscription.findFirst({
      where: {
        userId,
        status: 'ACTIVE',
        endDate: {
          gte: new Date(), // Ensure subscription hasn't expired
        },
      },
    });

    const profile = await prisma.profile.upsert({
      where: { userId },
      update: {
        sex: data.sex,
        birthday: data.birthday ? new Date(data.birthday) : null,
        district: data.district,
        familyDetails: data.familyDetails || null,
        hobbies: data.hobbies || null,
        expectations: data.expectations || null,
        education: data.education || null,
        occupation: data.occupation || null,
        religion: data.religion || null,
        caste: data.caste || null,
        height: data.height ? parseFloat(data.height) : null,
        maritalStatus: data.maritalStatus || null,
        motherTongue: data.motherTongue || null,
        annualIncome: data.annualIncome || null,
        aboutMe: data.aboutMe || null,
        facebookUrl: data.facebookUrl || null,
        instagramUrl: data.instagramUrl || null,
        twitterUrl: data.twitterUrl || null,
        linkedinUrl: data.linkedinUrl || null,
        status: 'PENDING',
        isActive: !!activeSubscription, // Set isActive based on subscription status
      },
      create: {
        userId,
        sex: data.sex,
        birthday: data.birthday ? new Date(data.birthday) : null,
        district: data.district,
        familyDetails: data.familyDetails || null,
        hobbies: data.hobbies || null,
        expectations: data.expectations || null,
        education: data.education || null,
        occupation: data.occupation || null,
        religion: data.religion || null,
        caste: data.caste || null,
        height: data.height ? parseFloat(data.height) : null,
        maritalStatus: data.maritalStatus || null,
        motherTongue: data.motherTongue || null,
        annualIncome: data.annualIncome || null,
        aboutMe: data.aboutMe || null,
        facebookUrl: data.facebookUrl || null,
        instagramUrl: data.instagramUrl || null,
        twitterUrl: data.twitterUrl || null,
        linkedinUrl: data.linkedinUrl || null,
        status: 'PENDING',
        isActive: !!activeSubscription, // Set isActive based on subscription status
      },
    });

    return NextResponse.json(profile, { status: 200 });
  } catch (error: any) {
    console.error('Error saving profile:', error);
    return NextResponse.json({ error: 'Failed to save profile', details: error.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  return POST(request); // Reuse POST logic for updates
}





// import { prisma } from '@/lib/prisma';
// import { getServerSession } from 'next-auth';
// import { authOptions } from '@/auth';
// import { NextResponse } from 'next/server';

// export async function POST(request: Request) {
//   const session = await getServerSession(authOptions);
//   if (!session?.user?.id) {
//     return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
//   }

//   const userId = parseInt(session.user.id);
//   const data = await request.json();

//   // Validate required fields
//   if (!data.sex || !data.birthday || !data.district) {
//     return NextResponse.json({ error: 'Missing required fields: sex, birthday, district' }, { status: 400 });
//   }

//   try {
//     const profile = await prisma.profile.upsert({
//       where: { userId },
//       update: {
//         sex: data.sex,
//         birthday: data.birthday ? new Date(data.birthday) : null,
//         district: data.district,
//         familyDetails: data.familyDetails || null,
//         hobbies: data.hobbies || null,
//         expectations: data.expectations || null,
//         education: data.education || null,
//         occupation: data.occupation || null,
//         religion: data.religion || null,
//         caste: data.caste || null,
//         height: data.height ? parseFloat(data.height) : null,
//         maritalStatus: data.maritalStatus || null,
//         motherTongue: data.motherTongue || null,
//         annualIncome: data.annualIncome || null,
//         aboutMe: data.aboutMe || null,
//         facebookUrl: data.facebookUrl || null,
//         instagramUrl: data.instagramUrl || null,
//         twitterUrl: data.twitterUrl || null,
//         linkedinUrl: data.linkedinUrl || null,
//         status: 'PENDING', // Set to PENDING on update
//       },
//       create: {
//         userId,
//         sex: data.sex,
//         birthday: data.birthday ? new Date(data.birthday) : null,
//         district: data.district,
//         familyDetails: data.familyDetails || null,
//         hobbies: data.hobbies || null,
//         expectations: data.expectations || null,
//         education: data.education || null,
//         occupation: data.occupation || null,
//         religion: data.religion || null,
//         caste: data.caste || null,
//         height: data.height ? parseFloat(data.height) : null,
//         maritalStatus: data.maritalStatus || null,
//         motherTongue: data.motherTongue || null,
//         annualIncome: data.annualIncome || null,
//         aboutMe: data.aboutMe || null,
//         facebookUrl: data.facebookUrl || null,
//         instagramUrl: data.instagramUrl || null,
//         twitterUrl: data.twitterUrl || null,
//         linkedinUrl: data.linkedinUrl || null,
//         status: 'PENDING',
//         isActive: false,
//       },
//     });

//     return NextResponse.json(profile, { status: 200 });
//   } catch (error: any) {
//     console.error('Error saving profile:', error);
//     return NextResponse.json({ error: 'Failed to save profile', details: error.message }, { status: 500 });
//   }
// }

// export async function PUT(request: Request) {
//   return POST(request); // Reuse POST logic for updates
// }




// import { prisma } from '@/lib/prisma';
// import { getServerSession } from 'next-auth';
// import { authOptions } from '@/auth';
// import { NextResponse } from 'next/server';

// export async function POST(request: Request) {
//   const session = await getServerSession(authOptions);
//   if (!session?.user?.id) {
//     return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
//   }

//   const userId = parseInt(session.user.id);
//   const data = await request.json();

//   // Validate required fields
//   if (!data.sex || !data.birthday || !data.district) {
//     return NextResponse.json({ error: 'Missing required fields: sex, birthday, district' }, { status: 400 });
//   }

//   try {
//     const profile = await prisma.profile.upsert({
//       where: { userId },
//       update: {
//         sex: data.sex,
//         birthday: data.birthday ? new Date(data.birthday) : null,
//         district: data.district,
//         familyDetails: data.familyDetails || null,
//         hobbies: data.hobbies || null,
//         expectations: data.expectations || null,
//         education: data.education || null,
//         occupation: data.occupation || null,
//         religion: data.religion || null,
//         caste: data.caste || null,
//         height: data.height ? parseFloat(data.height) : null,
//         maritalStatus: data.maritalStatus || null,
//         motherTongue: data.motherTongue || null,
//         annualIncome: data.annualIncome || null,
//         aboutMe: data.aboutMe || null,
//         facebookUrl: data.facebookUrl || null,
//         instagramUrl: data.instagramUrl || null,
//         twitterUrl: data.twitterUrl || null,
//         linkedinUrl: data.linkedinUrl || null,
//       },
//       create: {
//         userId,
//         sex: data.sex,
//         birthday: data.birthday ? new Date(data.birthday) : null,
//         district: data.district,
//         familyDetails: data.familyDetails || null,
//         hobbies: data.hobbies || null,
//         expectations: data.expectations || null,
//         education: data.education || null,
//         occupation: data.occupation || null,
//         religion: data.religion || null,
//         caste: data.caste || null,
//         height: data.height ? parseFloat(data.height) : null,
//         maritalStatus: data.maritalStatus || null,
//         motherTongue: data.motherTongue || null,
//         annualIncome: data.annualIncome || null,
//         aboutMe: data.aboutMe || null,
//         facebookUrl: data.facebookUrl || null,
//         instagramUrl: data.instagramUrl || null,
//         twitterUrl: data.twitterUrl || null,
//         linkedinUrl: data.linkedinUrl || null,
//         status: 'PENDING',
//         isActive: false,
//       },
//     });

//     return NextResponse.json(profile, { status: 200 });
//   } catch (error: any) {
//     console.error('Error saving profile:', error);
//     return NextResponse.json({ error: 'Failed to save profile', details: error.message }, { status: 500 });
//   }
// }

// export async function PUT(request: Request) {
//   return POST(request); // Reuse POST logic for updates
// }



// // app/api/profile/route.ts
// import { NextResponse } from 'next/server';
// import { getServerSession } from 'next-auth/next';
// import { authOptions } from '../auth/[...nextauth]/route';
// import {prisma} from '@/lib/prisma';

// export async function POST(req: Request) {
//   const session = await getServerSession(authOptions);
  
//   if (!session?.user?.id) {
//     return NextResponse.json(
//       { error: 'Unauthorized - No session found' }, 
//       { status: 401 }
//     );
//   }

//   try {
//     const userId = parseInt(session.user.id);
//     if (isNaN(userId)) {
//       return NextResponse.json(
//         { error: 'Invalid user ID format' },
//         { status: 400 }
//       );
//     }

//     const rawData = await req.json();
//     console.log('Received profile data:', rawData);

//     // VALIDATION: Check required fields
//     if (!rawData.sex || !rawData.birthday || !rawData.district) {
//       const missingFields = [];
//       if (!rawData.sex) missingFields.push('sex');
//       if (!rawData.birthday) missingFields.push('birthday');
//       if (!rawData.district) missingFields.push('district');
      
//       return NextResponse.json(
//         { 
//           error: 'Missing required fields', 
//           details: `Required fields missing: ${missingFields.join(', ')}` 
//         },
//         { status: 400 }
//       );
//     }

//     // VALIDATION: Check birthday format and convert to Date
//     let birthdayDate: Date | null = null;
//     if (rawData.birthday) {
//       birthdayDate = new Date(rawData.birthday);
//       if (isNaN(birthdayDate.getTime())) {
//         return NextResponse.json(
//           { 
//             error: 'Invalid birthday format', 
//             details: 'Birthday must be a valid date' 
//           },
//           { status: 400 }
//         );
//       }
      
//       // Check if birthday is not in the future
//       if (birthdayDate > new Date()) {
//         return NextResponse.json(
//           { 
//             error: 'Invalid birthday', 
//             details: 'Birthday cannot be in the future' 
//           },
//           { status: 400 }
//         );
//       }
//     }

//     // VALIDATION: Height validation
//     let heightValue: number | null = null;
//     if (rawData.height) {
//       heightValue = parseFloat(rawData.height);
//       if (isNaN(heightValue) || heightValue < 50 || heightValue > 300) {
//         return NextResponse.json(
//           { 
//             error: 'Invalid height', 
//             details: 'Height must be between 50 and 300 cm' 
//           },
//           { status: 400 }
//         );
//       }
//     }

//     // Validate and transform incoming data
//     const profileData = {
//       familyDetails: rawData.familyDetails || null,
//       hobbies: rawData.hobbies || null,
//       expectations: rawData.expectations || null,
//       education: rawData.education || null,
//       occupation: rawData.occupation || null,
//       religion: rawData.religion || null,
//       caste: rawData.caste || null,
//       height: heightValue,
//       maritalStatus: rawData.maritalStatus || null,
//       motherTongue: rawData.motherTongue || null,
//       annualIncome: rawData.annualIncome || null,
//       aboutMe: rawData.aboutMe || null,
//       sex: rawData.sex,
//       birthday: birthdayDate,
//       district: rawData.district
//     };

//     console.log('Processed profile data:', profileData);

//     // Check if profile already exists
//     const existingProfile = await prisma.profile.findUnique({
//       where: { userId },
//       include: {
//         photos: {
//           orderBy: [
//             { isMain: 'desc' },
//             { createdAt: 'asc' }
//           ]
//         }
//       }
//     });

//     let profile;
//     if (existingProfile) {
//       // Update existing profile
//       profile = await prisma.profile.update({
//         where: { userId },
//         data: profileData,
//         include: {
//           photos: {
//             orderBy: [
//               { isMain: 'desc' },
//               { createdAt: 'asc' }
//             ]
//           }
//         }
//       });
//     } else {
//       // Create new profile
//       profile = await prisma.profile.create({
//         data: {
//           userId,
//           ...profileData
//         },
//         include: {
//           photos: {
//             orderBy: [
//               { isMain: 'desc' },
//               { createdAt: 'asc' }
//             ]
//           }
//         }
//       });
//     }

//     // Mark user profile as complete
//     await prisma.user.update({
//       where: { id: userId },
//       data: { isProfileComplete: true }
//     });

//     console.log('Profile saved successfully:', profile.id);

//     return NextResponse.json({
//       success: true,
//       profile,
//       message: 'Profile saved successfully'
//     });

//   } catch (error) {
//     console.error('Profile save error:', error);
    
//     // More detailed error logging
//     if (error instanceof Error) {
//       console.error('Error message:', error.message);
//       console.error('Error stack:', error.stack);
//     }

//     // Handle Prisma-specific errors
//     if (error && typeof error === 'object' && 'code' in error) {
//       const prismaError = error as any;
      
//       switch (prismaError.code) {
//         case 'P2002':
//           return NextResponse.json(
//             { 
//               error: 'Profile already exists',
//               details: 'A profile for this user already exists'
//             },
//             { status: 409 }
//           );
//         case 'P2025':
//           return NextResponse.json(
//             { 
//               error: 'User not found',
//               details: 'The user account was not found'
//             },
//             { status: 404 }
//           );
//         default:
//           console.error('Prisma error code:', prismaError.code);
//           console.error('Prisma error message:', prismaError.message);
//       }
//     }
    
//     return NextResponse.json(
//       { 
//         error: 'Failed to save profile',
//         details: error instanceof Error ? error.message : 'Unknown database error'
//       },
//       { status: 500 }
//     );
//   }
// }

// export async function PUT(req: Request) {
//   // For updating existing profiles
//   return POST(req);
// }

// export async function GET(req: Request) {
//   const session = await getServerSession(authOptions);

//   if (!session?.user?.id) {
//     return NextResponse.json(
//       { error: 'Unauthorized' }, 
//       { status: 401 }
//     );
//   }

//   try {
//     const userId = parseInt(session.user.id);
//     if (isNaN(userId)) {
//       return NextResponse.json(
//         { error: 'Invalid user ID format' },
//         { status: 400 }
//       );
//     }

//     // Get URL parameters for viewing other profiles
//     const url = new URL(req.url);
//     const viewProfileId = url.searchParams.get('profileId');
//     const targetUserId = viewProfileId ? parseInt(viewProfileId) : userId;
//     const isViewingOwnProfile = targetUserId === userId;

//     let photoVisibilityWhere = {};
    
//     if (!isViewingOwnProfile) {
//       // Check if current user has approved proposal with target user
//       const approvedProposal = await prisma.proposal.findFirst({
//         where: {
//           OR: [
//             {
//               senderId: userId,
//               receiverId: targetUserId,
//               status: 'ACCEPTED'
//             },
//             {
//               senderId: targetUserId,
//               receiverId: userId,
//               status: 'ACCEPTED'
//             }
//           ]
//         }
//       });

//       // If no approved proposal, only show approved photos
//       if (!approvedProposal) {
//         photoVisibilityWhere = {
//           isApproved: true
//         };
//       }
//     }

//     const profile = await prisma.profile.findUnique({
//       where: { userId: targetUserId },
//       include: {
//         photos: {
//           where: photoVisibilityWhere,
//           orderBy: [
//             { isMain: 'desc' },
//             { createdAt: 'asc' }
//           ]
//         },
//         user: {
//           select: {
//             id: true,
//             name: true,
//             firstName: true,
//             lastName: true
//           }
//         }
//       }
//     });

//     if (!profile) {
//       return NextResponse.json(
//         { error: 'Profile not found' },
//         { status: 404 }
//       );
//     }

//     return NextResponse.json({
//       ...profile,
//       isOwnProfile: isViewingOwnProfile
//     });

//   } catch (error) {
//     console.error('Error fetching profile:', error);
//     return NextResponse.json(
//       { 
//         error: 'Failed to fetch profile',
//         details: error instanceof Error ? error.message : 'Unknown error'
//       },
//       { status: 500 }
//     );
//   }
// }

