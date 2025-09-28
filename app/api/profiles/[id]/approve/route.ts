// app/api/profiles/[id]/approve/route.ts
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/auth';
import { NextResponse } from 'next/server';

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  console.log(`PATCH /api/profiles/${params.id}/approve called`);
  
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

    const profileId = params.id;
    console.log(`Approving profile ID: ${profileId}`);

    if (!profileId) {
      return NextResponse.json({ error: 'Profile ID is required' }, { status: 400 });
    }

    // Check if profile exists and is in pending status
    const existingProfile = await prisma.profile.findUnique({
      where: { id: parseInt(profileId) },
      select: { id: true, status: true }
    });

    if (!existingProfile) {
      console.log(`Profile ${profileId} not found`);
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    }

    if (existingProfile.status !== 'PENDING') {
      console.log(`Profile ${profileId} is not in pending status: ${existingProfile.status}`);
      return NextResponse.json({ 
        error: `Profile is already ${existingProfile.status.toLowerCase()}` 
      }, { status: 400 });
    }

    // Update profile to approved
    const updatedProfile = await prisma.profile.update({
      where: { id: parseInt(profileId) },
      data: {
        status: 'APPROVED',
        isActive: true,
        approvedAt: new Date(),
        approvedBy: session.user.id,
        rejectedAt: null,
        rejectedBy: null,
        rejectionReason: null
      },
      include: {
        photos: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            firstName: true,
            lastName: true,
          }
        }
      }
    });

    console.log(`Profile ${profileId} approved successfully`);

    // Transform the response to match the expected format
    const transformedProfile = {
      id: updatedProfile.id.toString(),
      profileId: updatedProfile.id.toString(),
      name: updatedProfile.user?.name || 
            `${updatedProfile.user?.firstName || ''} ${updatedProfile.user?.lastName || ''}`.trim() || 
            'Unknown User',
      email: updatedProfile.user?.email,
      status: updatedProfile.status,
      isActive: updatedProfile.isActive,
      approvedAt: updatedProfile.approvedAt?.toISOString(),
      approvedBy: updatedProfile.approvedBy,
      rejectedAt: null,
      rejectedBy: null,
      rejectionReason: null
    };

    return NextResponse.json(transformedProfile);

  } catch (error: any) {
    console.error('Error in PATCH /api/profiles/[id]/approve:', error);
    
    // Handle Prisma-specific errors
    if (error.code === 'P2025') {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    }
    
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'Profile update conflict' }, { status: 409 });
    }
    
    if (error.code && error.code.startsWith('P')) {
      return NextResponse.json({ 
        error: 'Database error', 
        details: error.message 
      }, { status: 500 });
    }
    
    return NextResponse.json(
      { 
        error: 'Failed to approve profile',
        details: error.message,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: 500 }
    );
  }
}