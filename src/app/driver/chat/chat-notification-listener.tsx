
'use client';

import { useEffect, useRef } from 'react';
import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { collection, onSnapshot, query, where, Timestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Chat, ChatMessage } from '@/lib/types';
import { usePathname } from 'next/navigation';

export function ChatNotificationListener() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const pathname = usePathname();
  const initialLoadTime = useRef(new Date());

  // Get all chats the current user is a part of, but only if user.uid is available.
  const userChatsQuery = useMemoFirebase(
    () => (user?.uid && firestore ? query(collection(firestore, 'chats'), where('participantIds', 'array-contains', user.uid)) : null),
    [user?.uid, firestore]
  );
  const { data: userChats } = useCollection<Chat>(userChatsQuery);

  useEffect(() => {
    if (!userChats || !firestore || !user) {
      return;
    }

    // Create a listener for each chat.
    const unsubscribes = userChats.map(chat => {
      const messagesQuery = query(
        collection(firestore, 'chats', chat.id, 'messages'),
        where('timestamp', '>', Timestamp.fromDate(initialLoadTime.current))
      );

      const unsubscribe = onSnapshot(messagesQuery, snapshot => {
        snapshot.docChanges().forEach(change => {
          if (change.type === 'added') {
            const message = change.doc.data() as ChatMessage;

            // Don't notify for user's own messages or if they are already on the chat page.
            const isOnChatPage = pathname.includes(`/driver/chat/${chat.id}`);
            if (message.senderId !== user.uid && !isOnChatPage) {
              
              // To show the sender's name, we'd need to fetch their profile.
              // For simplicity, we'll show a generic notification.
              toast({
                title: 'New Message Received',
                description: message.text,
              });
            }
          }
        });
      });

      return unsubscribe;
    });

    // Cleanup all listeners when the component unmounts or chats change.
    return () => {
      unsubscribes.forEach(unsub => unsub());
    };
  }, [userChats, firestore, user, toast, pathname]);

  return null; // This component doesn't render anything.
}
