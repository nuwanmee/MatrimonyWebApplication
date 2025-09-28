import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import prisma from '@/lib/prisma';
import { redirect } from 'next/navigation';
import ProfileList from '@/components/ProfileList';
import { calculateAge, calculatePreferenceMatchScore, sortProfilesByMatchScore } from '@/utils/profileScoring';
import { UserPreferences } from '@/types/preferences';
import { Suspense } from 'react';
import LoadingSkeleton from '@/components/LoadingSkeleton';
import { convertPreferenceFromDB } from '@/utils/PreferenceConverter';
import SidebarLayout from '@/components/layout/SidebarLayout';
import Navbar from '@/components/layout/Navbar';

interface SearchParams {
  page?: string;
  perPage?: string;
}

async function fetchUserPreferences(userId: number): Promise<UserPreferences | null> {
  try {
    const dbPreferences = await prisma.preference.findUnique({
      where: { userId }
    });
    
    if (!dbPreferences) return null;
    return convertPreferenceFromDB(dbPreferences);
  } catch (error) {
    console.error('Error fetching user preferences:', error);
    return null;
  }
}

async function fetchMasterData() {
  const [districts, religions, castes, educations] = await Promise.all([
    prisma.profile.findMany({
      select: { district: true },
      where: { district: { not: null } },
      distinct: ['district']
    }),
    prisma.user.findMany({
      select: { religion: true },
      where: { religion: { not: null } },
      distinct: ['religion']
    }),
    prisma.user.findMany({
      select: { caste: true },
      where: { caste: { not: null } },
      distinct: ['caste']
    }),
    prisma.user.findMany({
      select: { education: true },
      where: { education: { not: null } },
      distinct: ['education']
    })
  ]);

  return {
    districts: districts.map(d => d.district as string).filter(Boolean),
    religions: religions.map(r => r.religion as string).filter(Boolean),
    castes: castes.map(c => c.caste as string).filter(Boolean),
    educations: educations.map(e => e.education as string).filter(Boolean)
  };
}

export default async function BrowseProfilesPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await getServerSession(authOptions);
  
  if (!session?.user?.id) {
    redirect('/login?callbackUrl=/browse');
  }

  const currentUserId = parseInt(session.user.id);
  const page = parseInt(searchParams.page || '1');
  const perPage = parseInt(searchParams.perPage || '12');
  
  const userPreferences = await fetchUserPreferences(currentUserId);
  
  const allProfiles = await prisma.user.findMany({
    where: {
      id: { not: currentUserId },
      isProfileComplete: true,
      status: 'active', // Only active users
      subscriptions: {
        some: {
          status: 'ACTIVE' // Only users with an active subscription
        }
      },
      profile: {
        status: 'approved' // Only approved profiles
      }
    },
    include: {
      profile: {
        include: {
          photos: true
        }
      },
      receivedProposals: {
        where: {
          senderId: currentUserId,
        },
        select: {
          id: true,
          status: true
        }
      },
      sentProposals: {
        where: {
          receiverId: currentUserId,
        },
        select: {
          id: true,
          status: true
        }
      }
    }
  });

  // Calculate age and score for each profile
  let profilesWithScores = allProfiles.map(profile => {
    const age = profile.dateOfBirth ? calculateAge(profile.dateOfBirth) : undefined;
    const profileWithAge = { ...profile, age };
    
    const matchScore = userPreferences 
      ? calculatePreferenceMatchScore(userPreferences, profileWithAge)
      : 0;
    
    return {
      ...profileWithAge,
      matchScore
    };
  });

  // Sort profiles by match score if preferences exist
  if (userPreferences) {
    profilesWithScores = sortProfilesByMatchScore(profilesWithScores);
  }

  // Apply pagination
  const skip = (page - 1) * perPage;
  const paginatedProfiles = profilesWithScores.slice(skip, skip + perPage);
  const totalProfiles = profilesWithScores.length;

  const masterData = await fetchMasterData();

  return (
    <SidebarLayout>
      <Navbar />
      <Suspense fallback={<LoadingSkeleton />}>
        <ProfileList 
          initialProfiles={paginatedProfiles}
          totalProfiles={totalProfiles}
          page={page}
          perPage={perPage}
          currentUserId={currentUserId}
        />
      </Suspense>
    </SidebarLayout>
  );
}


// // app/browse/page.tsx
// import { getServerSession } from 'next-auth/next';
// import { authOptions } from '@/app/api/auth/[...nextauth]/route';
// import prisma from '@/lib/prisma';
// import { redirect } from 'next/navigation';
// import ProfileList from '@/components/ProfileList';
// import { calculateAge, calculatePreferenceMatchScore, sortProfilesByMatchScore } from '@/utils/profileScoring';
// import { UserPreferences } from '@/types/preferences';
// import { Suspense } from 'react';
// import LoadingSkeleton from '@/components/LoadingSkeleton';
// import { convertPreferenceFromDB } from '@/utils/PreferenceConverter';
// import SidebarLayout from '@/components/layout/SidebarLayout';
// import Navbar from '@/components/layout/Navbar';

// interface SearchParams {
//   page?: string;
//   perPage?: string;
// }

// async function fetchUserPreferences(userId: number): Promise<UserPreferences | null> {
//   try {
//     const dbPreferences = await prisma.preference.findUnique({
//       where: { userId }
//     });
    
//     if (!dbPreferences) return null;
//     return convertPreferenceFromDB(dbPreferences);
//   } catch (error) {
//     console.error('Error fetching user preferences:', error);
//     return null;
//   }
// }

// async function fetchMasterData() {
//   const [districts, religions, castes, educations] = await Promise.all([
//     prisma.profile.findMany({
//       select: { district: true },
//       where: { district: { not: null } },
//       distinct: ['district']
//     }),
//     prisma.user.findMany({
//       select: { religion: true },
//       where: { religion: { not: null } },
//       distinct: ['religion']
//     }),
//     prisma.user.findMany({
//       select: { caste: true },
//       where: { caste: { not: null } },
//       distinct: ['caste']
//     }),
//     prisma.user.findMany({
//       select: { education: true },
//       where: { education: { not: null } },
//       distinct: ['education']
//     })
//   ]);

//   return {
//     districts: districts.map(d => d.district as string).filter(Boolean),
//     religions: religions.map(r => r.religion as string).filter(Boolean),
//     castes: castes.map(c => c.caste as string).filter(Boolean),
//     educations: educations.map(e => e.education as string).filter(Boolean)
//   };
// }

// export default async function BrowseProfilesPage({ searchParams }: { searchParams: SearchParams }) {
//   const session = await getServerSession(authOptions);
  
//   if (!session?.user?.id) {
//     redirect('/login?callbackUrl=/browse');
//   }

//   const currentUserId = parseInt(session.user.id);
//   const page = parseInt(searchParams.page || '1');
//   const perPage = parseInt(searchParams.perPage || '12');
  
//   const userPreferences = await fetchUserPreferences(currentUserId);
  
//   const allProfiles = await prisma.user.findMany({
//     where: {
//       id: { not: currentUserId },
//       isProfileComplete: true,
//       status: 'active', // Only active users
//       profile: {
//         status: 'approved' // Only approved profiles
//       }
//     },
//     include: {
//       profile: {
//         include: {
//           photos: true
//         }
//       },
//       receivedProposals: {
//         where: {
//           senderId: currentUserId,
//         },
//         select: {
//           id: true,
//           status: true
//         }
//       },
//       sentProposals: {
//         where: {
//           receiverId: currentUserId,
//         },
//         select: {
//           id: true,
//           status: true
//         }
//       }
//     }
//   });

//   // Calculate age and score for each profile
//   let profilesWithScores = allProfiles.map(profile => {
//     const age = profile.dateOfBirth ? calculateAge(profile.dateOfBirth) : undefined;
//     const profileWithAge = { ...profile, age };
    
//     const matchScore = userPreferences 
//       ? calculatePreferenceMatchScore(userPreferences, profileWithAge)
//       : 0;
    
//     return {
//       ...profileWithAge,
//       matchScore
//     };
//   });

//   // Sort profiles by match score if preferences exist
//   if (userPreferences) {
//     profilesWithScores = sortProfilesByMatchScore(profilesWithScores);
//   }

//   // Apply pagination
//   const skip = (page - 1) * perPage;
//   const paginatedProfiles = profilesWithScores.slice(skip, skip + perPage);
//   const totalProfiles = profilesWithScores.length;

//   const masterData = await fetchMasterData();

//   return (
//     <SidebarLayout>
//       <Navbar />
//       <Suspense fallback={<LoadingSkeleton />}>
//         <ProfileList 
//           initialProfiles={paginatedProfiles}
//           totalProfiles={totalProfiles}
//           page={page}
//           perPage={perPage}
//           currentUserId={currentUserId}
//         />
//       </Suspense>
//     </SidebarLayout>
//   );
// }

