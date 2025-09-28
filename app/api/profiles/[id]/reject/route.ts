// app/api/profiles/[id]/reject/route.ts
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/auth';
import { NextResponse } from 'next/server';

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  console.log(`PATCH /api/profiles/${params.id}/reject called`);
  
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
    console.log(`Rejecting profile ID: ${profileId}`);

    if (!profileId) {
      return NextResponse.json({ error: 'Profile ID is required' }, { status: 400 });
    }

    // Parse request body to get rejection reason
    let rejectionReason = 'No reason provided';
    try {
      const body = await request.json();
      rejectionReason = body.reason || rejectionReason;
      console.log(`Rejection reason: ${rejectionReason}`);
    } catch (parseError) {
      console.log('No valid JSON body provided, using default reason');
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

    // Update profile to rejected
    const updatedProfile = await prisma.profile.update({
      where: { id: parseInt(profileId) },
      data: {
        status: 'REJECTED',
        isActive: false,
        rejectedAt: new Date(),
        rejectedBy: session.user.id,
        rejectionReason: rejectionReason,
        approvedAt: null,
        approvedBy: null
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

    console.log(`Profile ${profileId} rejected successfully`);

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
      rejectedAt: updatedProfile.rejectedAt?.toISOString(),
      rejectedBy: updatedProfile.rejectedBy,
      rejectionReason: updatedProfile.rejectionReason,
      approvedAt: null,
      approvedBy: null
    };

    return NextResponse.json(transformedProfile);

  } catch (error: any) {
    console.error('Error in PATCH /api/profiles/[id]/reject:', error);
    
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
        error: 'Failed to reject profile',
        details: error.message,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: 500 }
    );
  }
}