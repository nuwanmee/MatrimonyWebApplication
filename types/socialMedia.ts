
export interface SocialMediaRequest {
  id: string;
  senderId: string;
  receiverId: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  sender?: {
    id: string;
    name: string | null;
  };
  receiver?: {
    id: string;
    name: string | null;
  };
}



// export interface SocialMediaRequest {
//   id: string;
//   senderId: string;
//   receiverId: string;
//   status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
//   sender?: {
//     facebookUrl?: string | null;
//     instagramUrl?: string | null;
//     twitterUrl?: string | null;
//     linkedinUrl?: string | null;
//   };
//   receiver?: {
//     facebookUrl?: string | null;
//     instagramUrl?: string | null;
//     twitterUrl?: string | null;
//     linkedinUrl?: string | null;
//   };
// }