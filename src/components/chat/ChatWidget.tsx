

'use client';

import { useContext, useEffect, useRef, useState } from 'react';
import { useUser, useFirestore } from '@/firebase';
import { ChatContext } from '@/context/ChatContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Send, X, MessageSquare, ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Chat, Message } from '@/types';
import { doc, onSnapshot, collection, query, orderBy, addDoc, serverTimestamp, updateDoc, where, getDocs, increment } from 'firebase/firestore';
import { formatDistanceToNow } from 'date-fns';
import { FORBIDDEN_PATTERNS } from '@/lib/data';
import { Badge } from '../ui/badge';


function filterMessage(text: string): { filteredText: string, hasViolation: boolean } {
    let filteredText = text;
    let hasViolation = false;

    FORBIDDEN_PATTERNS.forEach(pattern => {
        const regex = new RegExp(pattern.source, pattern.flags);
        if (regex.test(filteredText)) {
            hasViolation = true;
            filteredText = filteredText.replace(regex, '***');
        }
    });

    return { filteredText, hasViolation };
}


function ChatBubble({ unreadCount }: { unreadCount: number }) {
    const { activeChatId, setActiveChatId, isWidgetOpen, setIsWidgetOpen } = useContext(ChatContext);

    const toggleWidget = () => {
        setIsWidgetOpen(!isWidgetOpen);
        if (activeChatId) {
             setActiveChatId(null);
        }
    };

    return (
        <div className="fixed bottom-5 right-5 z-[99]">
             <Button onClick={toggleWidget} size="icon" className="w-16 h-16 rounded-full shadow-lg relative">
                {isWidgetOpen ? <X /> : <MessageSquare />}
                {unreadCount > 0 && !isWidgetOpen && (
                    <Badge variant="destructive" className="absolute -top-1 -right-1 rounded-full h-6 w-6 flex items-center justify-center text-xs">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </Badge>
                )}
            </Button>
        </div>
    );
}

function ChatWindow() {
    const { activeChatId, setActiveChatId, isWidgetOpen } = useContext(ChatContext);
    const { user, userProfile } = useUser();
    const firestore = useFirestore();

    const [chat, setChat] = useState<Chat | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);
    
    useEffect(() => {
        if (!firestore || !activeChatId || !user) {
            setLoading(false);
            return;
        };
    
        setLoading(true);

        const chatRef = doc(firestore, 'chats', activeChatId);
        const unsubscribeChat = onSnapshot(chatRef, (docSnap) => {
            if (docSnap.exists()) {
                const chatData = { id: docSnap.id, ...docSnap.data() } as Chat;
                if (!chatData.participantIds.includes(user.uid)) {
                   setActiveChatId(null); 
                   return;
                }
                setChat(chatData);
                // Reset unread count for the current user
                if (chatData.unreadCounts?.[user.uid] > 0) {
                    updateDoc(chatRef, { [`unreadCounts.${user.uid}`]: 0 });
                }
            } else {
                setChat(null);
                setActiveChatId(null);
            }
        });

        const messagesQuery = query(collection(firestore, 'chats', activeChatId, 'messages'), orderBy('timestamp', 'asc'));
        const unsubscribeMessages = onSnapshot(messagesQuery, (snapshot) => {
            const messagesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Message));
            setMessages(messagesData);
            setLoading(false);
        }, (error) => {
            console.error("Error fetching messages:", error);
            setLoading(false);
        });

        return () => {
            unsubscribeChat();
            unsubscribeMessages();
        };
    }, [firestore, activeChatId, user, setActiveChatId]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        const messageToSend = newMessage.trim();
        if (!firestore || !user || !messageToSend || !activeChatId || !chat) return;

        setNewMessage('');
    
        const chatRef = doc(firestore, 'chats', activeChatId);
        const messagesColRef = collection(firestore, 'chats', activeChatId, 'messages');
        
        const { filteredText, hasViolation } = filterMessage(messageToSend);
        
        // Determine recipient
        const recipientId = chat.participantIds.find(id => id !== user.uid);
        if (!recipientId) return;
    
        try {
            const messagePromise = addDoc(messagesColRef, {
                senderId: user.uid,
                text: filteredText,
                timestamp: serverTimestamp(),
            });
    
            const updateData: any = {
                lastMessage: {
                    text: filteredText,
                    senderId: user.uid,
                    timestamp: serverTimestamp(),
                },
                updatedAt: serverTimestamp(),
                [`unreadCounts.${recipientId}`]: increment(1)
            };
    
            if (hasViolation) {
                updateData.hasViolation = true;
            }
    
            const chatUpdatePromise = updateDoc(chatRef, updateData);
            
            await Promise.all([messagePromise, chatUpdatePromise]);

        } catch (error) {
            console.error("Error sending message:", error);
            setNewMessage(messageToSend); 
        }
    };
    
    const otherParticipantId = chat?.participantIds.find(id => id !== user?.uid);
    const otherParticipant = otherParticipantId ? chat?.participants[otherParticipantId] : null;


    if (!isWidgetOpen || !activeChatId) return null;
    
    return (
        <Card className="fixed bottom-24 right-5 z-[100] w-full max-w-sm h-[60vh] flex flex-col shadow-2xl">
            <CardHeader className="flex flex-row items-center gap-4 p-4 border-b">
                 <Button variant="ghost" size="icon" className="mr-2" onClick={() => setActiveChatId(null)}>
                    <ArrowLeft />
                </Button>
                {loading || !otherParticipant ? (
                    <>
                     <Skeleton className="h-10 w-10 rounded-full" />
                      <div className="space-y-1">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-32" />
                      </div>
                    </>
                ) : (
                    <>
                    <Avatar>
                        <AvatarImage src={otherParticipant.avatar} alt={otherParticipant.name} />
                        <AvatarFallback>{otherParticipant.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="overflow-hidden">
                        <p className="font-semibold truncate">{otherParticipant.name}</p>
                        <p className="text-xs text-muted-foreground truncate">Re: {chat?.propertyTitle}</p>
                    </div>
                    </>
                )}
            </CardHeader>
            <CardContent className="flex-grow p-4 space-y-4 overflow-y-auto">
                 {loading ? (
                    <>
                        <Skeleton className="h-10 w-3/5 rounded-lg self-start"/>
                        <Skeleton className="h-10 w-3/5 rounded-lg self-end ml-auto"/>
                        <Skeleton className="h-10 w-3/5 rounded-lg self-start"/>
                    </>
                ) : (
                    messages.map(message => {
                        const isSender = message.senderId === user?.uid;
                        return (
                            <div key={message.id} className={cn("flex items-end gap-2", isSender ? "justify-end" : "justify-start")}>
                                {!isSender && otherParticipant && (
                                    <Avatar className="h-6 w-6">
                                        <AvatarImage src={otherParticipant.avatar} />
                                        <AvatarFallback>{otherParticipant.name.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                )}
                                <div className={cn(
                                    "max-w-xs md:max-w-md p-2.5 rounded-lg text-sm",
                                    isSender ? "bg-primary text-primary-foreground rounded-br-none" : "bg-muted rounded-bl-none"
                                )}>
                                    <p>{message.text}</p>
                                </div>
                            </div>
                        );
                    })
                )}
                 <div ref={messagesEndRef} />
            </CardContent>
            <CardFooter className="p-2 border-t">
                <form onSubmit={handleSendMessage} className="flex items-center gap-2 w-full">
                    <Input
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        placeholder="Type a message..."
                        autoComplete="off"
                        disabled={loading}
                    />
                    <Button type="submit" size="icon" disabled={!newMessage.trim() || loading}>
                        <Send />
                    </Button>
                </form>
            </CardFooter>
        </Card>
    );
}

function ChatList() {
    const { user } = useUser();
    const { activeChatId, setActiveChatId, isWidgetOpen } = useContext(ChatContext);
    const firestore = useFirestore();

    const [chats, setChats] = useState<Chat[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!firestore || !user || !isWidgetOpen) {
            if (!user) setLoading(false);
            return;
        }

        setLoading(true);
        const chatsQuery = query(
            collection(firestore, 'chats'),
            where('participantIds', 'array-contains', user.uid),
            orderBy('updatedAt', 'desc')
        );

        const unsubscribe = onSnapshot(chatsQuery, (snapshot) => {
            const chatsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Chat));
            setChats(chatsData);
            setLoading(false);
        }, (error) => {
            console.error("Error fetching chats:", error);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [firestore, user, isWidgetOpen]);
    
    if (!isWidgetOpen || activeChatId) return null;

    return (
        <Card className="fixed bottom-24 right-5 z-[100] w-full max-w-sm h-[60vh] flex flex-col shadow-2xl">
            <CardHeader>
                <CardTitle>My Chats</CardTitle>
            </CardHeader>
            <CardContent className="flex-grow p-2 overflow-y-auto">
                {loading ? (
                    <div className="space-y-2">
                        {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}
                    </div>
                ) : chats.length > 0 ? (
                    <div className="space-y-2">
                    {chats.map(chat => {
                        const otherParticipantId = chat.participantIds.find(id => id !== user?.uid);
                        const otherParticipant = otherParticipantId ? chat.participants[otherParticipantId] : null;
                        const unreadCount = user ? chat.unreadCounts?.[user.uid] || 0 : 0;

                        return (
                            <div key={chat.id} onClick={() => setActiveChatId(chat.id)} className="p-2 rounded-lg hover:bg-accent cursor-pointer">
                                <div className="flex items-center gap-3">
                                    <Avatar>
                                        <AvatarImage src={otherParticipant?.avatar} />
                                        <AvatarFallback>{otherParticipant?.name.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                    <div className="flex-grow overflow-hidden">
                                        <div className="flex justify-between items-center">
                                            <p className="font-semibold truncate">{otherParticipant?.name}</p>
                                             {unreadCount > 0 && (
                                                <Badge variant="destructive" className="h-5 w-5 flex items-center justify-center p-0 text-xs">
                                                    {unreadCount}
                                                </Badge>
                                            )}
                                        </div>
                                        <p className="text-sm text-muted-foreground truncate">{chat.lastMessage?.text || "No messages yet."}</p>
                                    </div>
                                    {chat.lastMessage?.timestamp && (
                                        <span className="text-xs text-muted-foreground self-start">{formatDistanceToNow(chat.lastMessage.timestamp.toDate(), { addSuffix: true })}</span>
                                    )}
                                </div>
                            </div>
                        )
                    })}
                    </div>
                ) : (
                    <div className="text-center h-full flex flex-col justify-center items-center">
                        <MessageSquare className="h-12 w-12 text-muted-foreground" />
                        <p className="mt-4 text-muted-foreground">You have no active chats.</p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

export default function ChatWidget() {
    const { user, userProfile, loading } = useUser();
    const firestore = useFirestore();
    const [totalUnreadCount, setTotalUnreadCount] = useState(0);

    useEffect(() => {
        if (!firestore || !user) {
            setTotalUnreadCount(0);
            return;
        };
        
        const chatsQuery = query(collection(firestore, 'chats'), where('participantIds', 'array-contains', user.uid));
        
        const unsubscribe = onSnapshot(chatsQuery, (snapshot) => {
            let count = 0;
            snapshot.forEach(doc => {
                const chat = doc.data() as Chat;
                count += chat.unreadCounts?.[user.uid] || 0;
            });
            setTotalUnreadCount(count);
        });

        return () => unsubscribe();
    }, [firestore, user]);

    if (loading || !user) {
        return null;
    }

    return (
        <>
            <ChatBubble unreadCount={totalUnreadCount} />
            <ChatList />
            <ChatWindow />
        </>
    );
}
