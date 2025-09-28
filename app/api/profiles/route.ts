import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/auth';
import { NextResponse } from 'next/server';

export async function GET() {
  console.log('GET /api/profiles called');
     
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

    console.log('Fetching profiles from database...');
    
    // First, let's check what relations are actually available on the Profile model
    // by making a simple query without includes to test the connection
    try {
      const testQuery = await prisma.profile.findFirst({
        select: { id: true }
      });
      console.log('Database connection test successful:', testQuery ? 'Profile table accessible' : 'No profiles found');
    } catch (testError) {
      console.error('Database connection test failed:', testError);
      return NextResponse.json({ 
        error: 'Database connection failed', 
        details: testError instanceof Error ? testError.message : 'Unknown error'
      }, { status: 500 });
    }

    // Now fetch profiles with only the relations that should exist
    const profiles = await prisma.profile.findMany({
      include: {
        photos: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            createdAt: true,
            isVerified: true,
            firstName: true,
            lastName: true,
          }
        }
        // Removed subscriptions include since it's not a valid relation
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    console.log(`Found ${profiles.length} profiles`);

    // Transform the data to match the expected format
    const transformedProfiles = profiles.map(profile => ({
      id: profile.id.toString(),
      profileId: profile.id.toString(),
      name: profile.user?.name || 
            `${profile.user?.firstName || ''} ${profile.user?.lastName || ''}`.trim() || 
            'Unknown User',
      email: profile.user?.email,
      isVerified: profile.user?.isVerified || false,
      isProfileComplete: !!(profile.sex && profile.birthday && profile.district),
      status: profile.status,
      isActive: profile.isActive,
      photos: profile.photos?.map(photo => ({
        id: photo.id,
        url: photo.url,
        isMain: photo.isMain
      })) || [],
      sex: profile.sex,
      birthday: profile.birthday?.toISOString(),
      district: profile.district,
      maritalStatus: profile.maritalStatus,
      religion: profile.religion,
      caste: profile.caste,
      height: profile.height,
      motherTongue: profile.motherTongue,
      education: profile.education,
      occupation: profile.occupation,
      annualIncome: profile.annualIncome,
      aboutMe: profile.aboutMe,
      familyDetails: profile.familyDetails,
      hobbies: profile.hobbies,
      expectations: profile.expectations,
      // Set subscriptions to empty array since the relation doesn't exist
      subscriptions: [],
      facebookUrl: profile.facebookUrl,
      instagramUrl: profile.instagramUrl,
      twitterUrl: profile.twitterUrl,
      linkedinUrl: profile.linkedinUrl,
      createdAt: profile.createdAt.toISOString(),
      approvedAt: profile.approvedAt?.toISOString() || null,
      rejectedAt: profile.rejectedAt?.toISOString() || null,
      approvedBy: profile.approvedBy,
      rejectedBy: profile.rejectedBy,
      rejectionReason: profile.rejectionReason,
    }));

    console.log('Returning transformed profiles');
    return NextResponse.json(transformedProfiles);
  } catch (error: any) {
    console.error('Error in GET /api/profiles:', error);
    
    // Check if this is a Prisma-specific error
    if (error.code === 'P2025') {
      return NextResponse.json(
        { error: 'Database record not found', details: error.message },
        { status: 404 }
      );
    }
    
    if (error.code && error.code.startsWith('P')) {
      return NextResponse.json(
        { error: 'Database error', details: error.message },
        { status: 500 }
      );
    }
    
    return NextResponse.json(
      { 
        error: 'Failed to fetch profiles',
        details: error.message,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: 500 }
    );
  }
}