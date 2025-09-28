// data/message.ts
import prisma from '@/lib/db'; // Using your existing db import

export async function getConversations(userId: number) {
  try {
    // Get all messages where user is either sender or receiver
    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { senderId: userId },
          { receiverId: userId }
        ]
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            firstName: true,
            lastName: true,
            profilePicture: true,
            profile: {
              select: {
                id: true,
                status: true
              }
            }
          }
        },
        receiver: {
          select: {
            id: true,
            name: true,
            firstName: true,
            lastName: true,
            profilePicture: true,
            profile: {
              select: {
                id: true,
                status: true
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // Group messages by conversation partner
    const conversationsMap = new Map();

    messages.forEach(message => {
      const partnerId = message.senderId === userId ? message.receiverId : message.senderId;
      const partner = message.senderId === userId ? message.receiver : message.sender;
      
      if (!conversationsMap.has(partnerId)) {
        conversationsMap.set(partnerId, {
          id: `${Math.min(userId, partnerId)}-${Math.max(userId, partnerId)}`, // Create unique conversation ID
          partnerId,
          partner,
          lastMessage: message,
          unreadCount: 0,
          messages: []
        });
      }
      
      const conversation = conversationsMap.get(partnerId);
      conversation.messages.push(message);
      
      // Count unread messages (messages sent TO the current user that are unread)
      if (message.receiverId === userId && !message.isRead) {
        conversation.unreadCount++;
      }
    });

    // Convert Map to Array and sort by last message time
    const conversations = Array.from(conversationsMap.values())
      .sort((a, b) => new Date(b.lastMessage.createdAt).getTime() - new Date(a.lastMessage.createdAt).getTime());

    return conversations;
  } catch (error) {
    console.error('Error fetching conversations:', error);
    throw new Error('Failed to fetch conversations');
  }
}

export async function getConversation(userId: number, partnerId: number) {
  try {
    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { senderId: userId, receiverId: partnerId },
          { senderId: partnerId, receiverId: userId }
        ]
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            firstName: true,
            lastName: true,
            profilePicture: true
          }
        },
        receiver: {
          select: {
            id: true,
            name: true,
            firstName: true,
            lastName: true,
            profilePicture: true
          }
        }
      },
      orderBy: {
        createdAt: 'asc'
      }
    });

    // Get partner info
    const partner = await prisma.user.findUnique({
      where: { id: partnerId },
      select: {
        id: true,
        name: true,
        firstName: true,
        lastName: true,
        profilePicture: true,
        profile: {
          select: {
            id: true,
            status: true
          }
        }
      }
    });

    return {
      id: `${Math.min(userId, partnerId)}-${Math.max(userId, partnerId)}`,
      partnerId,
      partner,
      messages
    };
  } catch (error) {
    console.error('Error fetching conversation:', error);
    throw new Error('Failed to fetch conversation');
  }
}

export async function createMessage(senderId: number, receiverId: number, content: string) {
  try {
    const message = await prisma.message.create({
      data: {
        senderId,
        receiverId,
        content
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            firstName: true,
            lastName: true,
            profilePicture: true
          }
        },
        receiver: {
          select: {
            id: true,
            name: true,
            firstName: true,
            lastName: true,
            profilePicture: true
          }
        }
      }
    });

    return message;
  } catch (error) {
    console.error('Error creating message:', error);
    throw new Error('Failed to create message');
  }
}

export async function markMessagesAsRead(userId: number, partnerId: number) {
  try {
    await prisma.message.updateMany({
      where: {
        senderId: partnerId,
        receiverId: userId,
        isRead: false
      },
      data: {
        isRead: true,
        readAt: new Date()
      }
    });
  } catch (error) {
    console.error('Error marking messages as read:', error);
    throw new Error('Failed to mark messages as read');
  }
}

export async function getUnreadMessageCount(userId: number) {
  try {
    const count = await prisma.message.count({
      where: {
        receiverId: userId,
        isRead: false
      }
    });

    return count;
  } catch (error) {
    console.error('Error getting unread message count:', error);
    return 0;
  }
}

// Helper function to get conversation partner info
export async function getConversationPartner(userId: number, partnerId: number) {
  try {
    const partner = await prisma.user.findUnique({
      where: { id: partnerId },
      select: {
        id: true,
        name: true,
        firstName: true,
        lastName: true,
        profilePicture: true,
        profile: {
          select: {
            id: true,
            status: true
          }
        }
      }
    });

    return partner;
  } catch (error) {
    console.error('Error fetching conversation partner:', error);
    throw new Error('Failed to fetch conversation partner');
  }
}