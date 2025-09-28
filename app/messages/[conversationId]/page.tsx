// app/messages/[conversationId]/page.tsx
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../api/auth/[...nextauth]/route'; // Import authOptions
import MessageInput from '@/components/messages/MessageInput';
import MessagesContainer from '@/components/messages/MessagesContainer';
import { getConversation } from '@/data/message';

export default async function ConversationPage({
  params,
}: {
  params: { conversationId: string };
}) {
  const session = await getServerSession(authOptions); // Use getServerSession with authOptions
  
  if (!session?.user?.id) {
    return <div>Please login to view messages</div>;
  }

  const userId = parseInt(session.user.id);
  
  // Extract partner ID from conversationId (assuming format like "1-2")
  const [user1Id, user2Id] = params.conversationId.split('-').map(Number);
  const partnerId = user1Id === userId ? user2Id : user1Id;
  
  const conversation = await getConversation(userId, partnerId);

  if (!conversation) {
    return <div>Conversation not found</div>;
  }

  return (
    <div className="flex flex-col h-screen">
      <div className="flex-1 overflow-hidden">
        <MessagesContainer 
          initialMessages={conversation.messages} 
          conversationId={params.conversationId}
          userId={userId}
          partner={conversation.partner}
        />
      </div>
      <div className="border-t">
        <MessageInput 
          conversationId={params.conversationId}
          userId={userId}
          partnerId={partnerId}
        />
      </div>
    </div>
  );
}