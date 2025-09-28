import { getServerSession } from 'next-auth/next';
import { authOptions } from '../api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import ProfileList from '../../components/ProfileList';
import ProfileFilter from '../../components/ProfileFilter';
import { User, Proposal } from '@prisma/client';
import { Prisma } from '@prisma/client';
import Navbar from '@/components/layout/Navbar';
import SidebarLayout from '@/components/layout/SidebarLayout';
import { Container, Row, Col } from 'react-bootstrap';

interface ProfileWithDetails extends User {
  profile?: {
    id: number;
    familyDetails?: string | null;
    hobbies?: string | null;
    expectations?: string | null;
    gender?: string | null;
    birthday?: Date | null;
    height?: number | null;
    district?: string | null;
    photos?: {
      id: number;
      url: string;
      isMain: boolean;
    }[];
  } | null;
  receivedProposals: Proposal[];
  sentProposals: Proposal[];
}

export default async function ProfilesPage({
  searchParams = {},
}: {
  searchParams?: { [key: string]: string | string[] | undefined };
}) {
  // Get the current user session
  const session = await getServerSession(authOptions);
  const currentUserId = session?.user?.id ? parseInt(session.user.id) : null;
  
  // Safely get pagination params with defaults
  const page = typeof searchParams.page === 'string' ? Number(searchParams.page) : 1;
  const perPage = typeof searchParams.perPage === 'string' ? Number(searchParams.perPage) : 20;
  const skip = (page - 1) * perPage;

  // Get filter parameters
  const gender = typeof searchParams.gender === 'string' ? searchParams.gender : undefined;
  const ageMin = typeof searchParams.ageMin === 'string' && searchParams.ageMin !== '' ? Number(searchParams.ageMin) : undefined;
  const ageMax = typeof searchParams.ageMax === 'string' && searchParams.ageMax !== '' ? Number(searchParams.ageMax) : undefined;
  const heightMin = typeof searchParams.heightMin === 'string' && searchParams.heightMin !== '' ? Number(searchParams.heightMin) : undefined;
  const heightMax = typeof searchParams.heightMax === 'string' && searchParams.heightMax !== '' ? Number(searchParams.heightMax) : undefined;
  const districts = Array.isArray(searchParams.districts) ? searchParams.districts : 
    typeof searchParams.districts === 'string' ? [searchParams.districts] : undefined;

  // Build base query with active user status, approved profile, and active subscription
  const where: Prisma.UserWhereInput = {
    role: 'CLIENT',
    status: 'active',
    isProfileComplete: true,
    profile: {
      status: 'APPROVED' // Matches schema's expected value
    },
    subscriptions: {
      some: {
        status: 'ACTIVE' // Matches SubscriptionStatus enum
      }
    },
    ...(currentUserId && { id: { not: currentUserId } })
  };

  // Add filters
  if (gender && gender !== '') {
    where.profile = { ...where.profile, sex: gender }; // Use 'sex' to match schema
  }

  // Age filter (using birthday)
  if (ageMin !== undefined || ageMax !== undefined) {
    const today = new Date();
    where.profile = {
      ...where.profile,
      birthday: {}
    };
    
    if (ageMax !== undefined) {
      where.profile.birthday.gte = new Date(
        today.getFullYear() - ageMax - 1, 
        today.getMonth(), 
        today.getDate()
      );
    }
    
    if (ageMin !== undefined) {
      where.profile.birthday.lte = new Date(
        today.getFullYear() - ageMin, 
        today.getMonth(), 
        today.getDate()
      );
    }
  }

  // Height filter
  if (heightMin !== undefined || heightMax !== undefined) {
    where.profile = {
      ...where.profile,
      height: {}
    };
    if (heightMin !== undefined) where.profile.height.gte = heightMin;
    if (heightMax !== undefined) where.profile.height.lte = heightMax;
  }

  // District filter
  if (districts && districts.length > 0) {
    where.profile = {
      ...where.profile,
      district: { in: districts }
    };
  }

  // Get profiles
  const [totalProfiles, profiles] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      skip,
      take: perPage,
      orderBy: { updatedAt: 'desc' },
      include: {
        profile: {
          include: {
            photos: {
              select: { id: true, url: true, isMain: true },
            },
          },
        },
        subscriptions: {
          select: { id: true, status: true },
          where: { status: 'ACTIVE' }
        },
        sentProposals: currentUserId ? {
          where: { receiverId: currentUserId },
          select: { id: true, status: true, senderId: true, receiverId: true },
        } : false,
        receivedProposals: currentUserId ? {
          where: { senderId: currentUserId },
          select: { id: true, status: true, senderId: true, receiverId: true },
        } : false,
      },
    })
  ]);

  return (
    <SidebarLayout>
      <div className="d-flex flex-column" style={{ minHeight: '100vh' }}>
        <Navbar />
        <Container fluid className="flex-grow-1 py-3">
          <Row className="g-3">
            {/* Main Content Column (ProfileList) */}
            <Col lg={8} className="order-lg-1 order-2">
              <div className="h-100" style={{ overflowY: 'auto' }}>
                <ProfileList
                  initialProfiles={profiles}
                  totalProfiles={totalProfiles}
                  page={page}
                  perPage={perPage}
                  currentUserId={currentUserId}
                />
              </div>
            </Col>

            {/* Sidebar Column (ProfileFilter) */}
            <Col lg={4} className="order-lg-2 order-1">
              <div 
                className="sticky-top" 
                style={{ 
                  top: '80px',
                  height: 'calc(100vh - 100px)',
                  overflowY: 'auto'
                }}
              >
                <ProfileFilter />
              </div>
            </Col>
          </Row>
        </Container>
      </div>
    </SidebarLayout>
  );
}




// import { getServerSession } from 'next-auth/next';
// import { authOptions } from '../api/auth/[...nextauth]/route';
// import { prisma } from '@/lib/prisma';
// import ProfileList from '../../components/ProfileList';
// import ProfileFilter from '../../components/ProfileFilter';
// import { User, Proposal } from '@prisma/client';
// import { Prisma } from '@prisma/client';
// import Navbar from '@/components/layout/Navbar';
// import SidebarLayout from '@/components/layout/SidebarLayout';
// import { Container, Row, Col } from 'react-bootstrap';

// interface ProfileWithDetails extends User {
//   profile?: {
//     id: number;
//     familyDetails?: string | null;
//     hobbies?: string | null;
//     expectations?: string | null;
//     gender?: string | null;
//     birthday?: Date | null;
//     height?: number | null;
//     district?: string | null;
//     photos?: {
//       id: number;
//       url: string;
//       isMain: boolean;
//     }[];
//   } | null;
//   receivedProposals: Proposal[];
//   sentProposals: Proposal[];
// }

// export default async function ProfilesPage({
//   searchParams = {},
// }: {
//   searchParams?: { [key: string]: string | string[] | undefined };
// }) {
//   // Get the current user session
//   const session = await getServerSession(authOptions);
//   const currentUserId = session?.user?.id ? parseInt(session.user.id) : null;
  
//   // Safely get pagination params with defaults
//   const page = typeof searchParams.page === 'string' ? Number(searchParams.page) : 1;
//   const perPage = typeof searchParams.perPage === 'string' ? Number(searchParams.perPage) : 20;
//   const skip = (page - 1) * perPage;

//   // Get filter parameters
//   const gender = typeof searchParams.gender === 'string' ? searchParams.gender : undefined;
//   const ageMin = typeof searchParams.ageMin === 'string' && searchParams.ageMin !== '' ? Number(searchParams.ageMin) : undefined;
//   const ageMax = typeof searchParams.ageMax === 'string' && searchParams.ageMax !== '' ? Number(searchParams.ageMax) : undefined;
//   const heightMin = typeof searchParams.heightMin === 'string' && searchParams.heightMin !== '' ? Number(searchParams.heightMin) : undefined;
//   const heightMax = typeof searchParams.heightMax === 'string' && searchParams.heightMax !== '' ? Number(searchParams.heightMax) : undefined;
//   const districts = Array.isArray(searchParams.districts) ? searchParams.districts : 
//     typeof searchParams.districts === 'string' ? [searchParams.districts] : undefined;


// const where: Prisma.UserWhereInput = {
//   role: 'CLIENT',
//   isProfileComplete: true,
//   status: 'active',
//   profile: {
//     status: 'approved' // Add this line to only get approved profiles
//   },
//   ...(currentUserId && { id: { not: currentUserId } })
// };

//   // Build base query
//   // const where: Prisma.UserWhereInput = {
//   //   role: 'CLIENT',
//   //   isProfileComplete: true,
//   //   ...(currentUserId && { id: { not: currentUserId } }),
//   //   profile: {}
//   // };

//   // Add filters
//   if (gender && gender !== '') {
//     where.profile = { ...where.profile, gender };
//   }

//   // Age filter (using birthday)
//   if (ageMin !== undefined || ageMax !== undefined) {
//     const today = new Date();
//     where.profile = {
//       ...where.profile,
//       birthday: {}
//     };
    
//     if (ageMax !== undefined) {
//       where.profile.birthday.gte = new Date(
//         today.getFullYear() - ageMax - 1, 
//         today.getMonth(), 
//         today.getDate()
//       );
//     }
    
//     if (ageMin !== undefined) {
//       where.profile.birthday.lte = new Date(
//         today.getFullYear() - ageMin, 
//         today.getMonth(), 
//         today.getDate()
//       );
//     }
//   }

//   // Height filter
//   if (heightMin !== undefined || heightMax !== undefined) {
//     where.profile = {
//       ...where.profile,
//       height: {}
//     };
//     if (heightMin !== undefined) where.profile.height.gte = heightMin;
//     if (heightMax !== undefined) where.profile.height.lte = heightMax;
//   }

//   // District filter
//   if (districts && districts.length > 0) {
//     where.profile = {
//       ...where.profile,
//       district: { in: districts }
//     };
//   }

//   // Get profiles
//   const [totalProfiles, profiles] = await Promise.all([
//     prisma.user.count({ where }),
//     prisma.user.findMany({
//       where,
//       skip,
//       take: perPage,
//       orderBy: { updatedAt: 'desc' },
//       include: {
//         profile: {
//           include: {
//             photos: {
//               select: { id: true, url: true, isMain: true },
//             },
//           },
//         },
//         sentProposals: currentUserId ? {
//           where: { receiverId: currentUserId },
//           select: { id: true, status: true, senderId: true, receiverId: true },
//         } : false,
//         receivedProposals: currentUserId ? {
//           where: { senderId: currentUserId },
//           select: { id: true, status: true, senderId: true, receiverId: true },
//         } : false,
//       },
//     })
//   ]);

//   return (
//     <SidebarLayout>
//       <div className="d-flex flex-column" style={{ minHeight: '100vh' }}>
//         <Navbar />
//         <Container fluid className="flex-grow-1 py-3">
//           <Row className="g-3">
//             {/* Main Content Column (ProfileList) */}
//             <Col lg={8} className="order-lg-1 order-2">
//               <div className="h-100" style={{ overflowY: 'auto' }}>
//                 <ProfileList
//                   initialProfiles={profiles}  // Now properly defined
//                   totalProfiles={totalProfiles}
//                   page={page}
//                   perPage={perPage}
//                   currentUserId={currentUserId}
//                 />
//               </div>
//             </Col>

//             {/* Sidebar Column (ProfileFilter) */}
//             <Col lg={4} className="order-lg-2 order-1">
//               <div 
//                 className="sticky-top" 
//                 style={{ 
//                   top: '80px',
//                   height: 'calc(100vh - 100px)',
//                   overflowY: 'auto'
//                 }}
//               >
//                 <ProfileFilter />
//               </div>
//             </Col>
//           </Row>
//         </Container>
//       </div>
//     </SidebarLayout>
//   );
// }