'use client';

// components/messages/MessageInput.tsx
import React, { useState } from 'react';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Send } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';

interface MessageInputProps {
  receiverId: number;
  senderId: number;
  onMessageSent?: () => void;
}

interface CreateMessageData {
  content: string;
  senderId: number;
  receiverId: number;
/*************  ✨ Windsurf Command ⭐  *************/
  /**
   * Handles the submission of a new message in the conversation.
   *
   * Prevents default form submission and clears the input field after
   * successfully sending the message. If there is an error, logs the error and
   * makes sure the input field is focused.
   */
/*******  df681f8b-9101-4c34-8f18-139aa31f3a4e  *******/}

export default function MessageInput({ 
  receiverId, 
  senderId, 
  onMessageSent 
}: MessageInputProps) {
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const createMessage = async (messageData: CreateMessageData) => {
    const response = await fetch('/api/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(messageData),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response.json();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!message.trim()) {
      toast.error('Please enter a message');
      return;
    }

    setIsLoading(true);

    try {
      await createMessage({
        content: message.trim(),
        senderId,
        receiverId,
      });

      setMessage('');
      toast.success('Message sent successfully!');
      
      // Call the callback if provided
      if (onMessageSent) {
        onMessageSent();
      }
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as any);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 p-4 border-t">
      <Input
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        onKeyPress={handleKeyPress}
        placeholder="Type your message..."
        disabled={isLoading}
        className="flex-1"
      />
      <Button 
        type="submit" 
        disabled={isLoading || !message.trim()}
        size="sm"
      >
        {isLoading ? (
          <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
        ) : (
          <Send size={16} />
        )}
      </Button>
    </form>
  );
}