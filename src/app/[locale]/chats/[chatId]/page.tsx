
'use client';

import { useEffect, useState } from 'react';
import { useUser, useFirestore, useCollection } from '@/firebase';
import { useRouter, useParams, notFound } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, Trash2, MessageSquare } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Chat, Message } from '@/types';
import { doc, onSnapshot, collection, query, orderBy, deleteDoc, writeBatch, getDocs } from 'firebase/firestore';
import { format } from 'date-fns';
import { useMemoFirebase } from '@/firebase/use-memo-firebase';
import { useDoc } from '@/firebase/firestore/use-doc';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';


function AdminChatView() {
    const { user, userProfile, loading: userLoading } = useUser();
    const firestore = useFirestore();
    const router = useRouter();
    const params = useParams();
    const { toast } = useToast();
    const chatId = params.chatId as string;

    const chatRef = useMemoFirebase(() => firestore && chatId ? doc(firestore, 'chats', chatId) : null, [firestore, chatId]);
    const { data: chat, loading: chatLoading } = useDoc(chatRef);

    const messagesQuery = useMemoFirebase(() =>
        firestore && chatId ? query(collection(firestore, 'chats', chatId, 'messages'), orderBy('timestamp', 'asc')) : null
        , [firestore, chatId]);
    const { data: messages, loading: messagesLoading } = useCollection(messagesQuery);

    useEffect(() => {
        if (!userLoading && userProfile?.role !== 'admin') {
            notFound();
        }
    }, [userLoading, userProfile]);

    const handleDeleteChat = async () => {
        if (!firestore || !chatRef) return;

        try {
            const messagesCollectionRef = collection(chatRef, 'messages');
            const messagesSnapshot = await getDocs(messagesCollectionRef);

            const batch = writeBatch(firestore);

            // Delete all messages in the subcollection
            messagesSnapshot.forEach(doc => {
                batch.delete(doc.ref);
            });

            // Delete the parent chat document
            batch.delete(chatRef);

            await batch.commit();

            toast({
                title: 'Chat Deleted',
                description: 'The conversation has been permanently removed.',
            });
            router.push('/admin');

        } catch (error) {
            console.error("Error deleting chat:", error);
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Could not delete the chat. Please try again.',
            });
        }
    };

    const loading = userLoading || chatLoading || messagesLoading;
    const currentChat = chat as Chat | null;

    if (loading) {
        return (
            <div className="container mx-auto px-4 py-8 max-w-4xl">
                <Skeleton className="h-10 w-48 mb-8" />
                <Card className="h-[70vh]">
                    <CardHeader><Skeleton className="h-6 w-64" /></CardHeader>
                    <CardContent className="space-y-4">
                        <Skeleton className="h-12 w-2/3" />
                        <Skeleton className="h-12 w-2/3 ml-auto" />
                        <Skeleton className="h-12 w-2/3" />
                    </CardContent>
                </Card>
            </div>
        )
    }

    if (!currentChat) {
        return notFound();
    }

    const participantsArray = Object.values(currentChat.participants);

    return (
        <div className="container mx-auto px-4 py-8 max-w-4xl">
            <Link href="/admin" className="inline-flex items-center gap-2 mb-4 text-sm text-muted-foreground hover:text-foreground">
                <ArrowLeft className="h-4 w-4" />
                Back to Admin Dashboard
            </Link>
            <h1 className="text-3xl font-bold font-headline mb-2">Chat Moderation</h1>
            <p className="text-muted-foreground mb-6">Reviewing conversation for property: <span className="font-semibold text-foreground">{currentChat.propertyTitle}</span></p>

            <Card className="h-[75vh] flex flex-col">
                <CardHeader className="border-b">
                    <CardTitle>Participants</CardTitle>
                    <CardDescription className="flex items-center gap-4 pt-2">
                        {participantsArray.map(p => (
                            <div key={p.uid} className="flex items-center gap-2">
                                <Avatar className="h-8 w-8">
                                    <AvatarImage src={p.avatar} alt={p.name} />
                                    <AvatarFallback>{p.name.charAt(0)}</AvatarFallback>
                                </Avatar>
                                <span className="font-medium">{p.name}</span>
                            </div>
                        ))}
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex-grow p-4 space-y-4 overflow-y-auto">
                    {(messages as Message[]).length > 0 ? (
                        (messages as Message[]).map(message => {
                            const sender = participantsArray.find(p => p.uid === message.senderId);

                            return (
                                <div key={message.id} className={cn("flex items-end gap-3", !sender ? "justify-end" : "justify-start")}>
                                    {sender && (
                                        <Avatar className="h-8 w-8">
                                            <AvatarImage src={sender.avatar} />
                                            <AvatarFallback>{sender.name.charAt(0)}</AvatarFallback>
                                        </Avatar>
                                    )}
                                    <div className="flex flex-col gap-1 max-w-md">
                                        <div className={cn(
                                            "p-3 rounded-lg text-sm",
                                            !sender ? "bg-primary text-primary-foreground rounded-br-none" : "bg-muted rounded-bl-none"
                                        )}>
                                            <p>{message.text}</p>
                                        </div>
                                        <span className={cn("text-xs text-muted-foreground", !sender ? "text-right" : "text-left")}>
                                            {message.timestamp ? format(message.timestamp.toDate(), 'p, MMM d') : ''}
                                        </span>
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                            <MessageSquare className="h-12 w-12" />
                            <p className="mt-4">No messages in this chat yet.</p>
                        </div>
                    )}
                </CardContent>
                <CardFooter className="border-t p-3">
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="destructive" className="w-full">
                                <Trash2 className="mr-2" />
                                Delete Entire Conversation
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    This action cannot be undone. This will permanently delete this conversation and all its messages.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={handleDeleteChat}>Delete Conversation</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </CardFooter>
            </Card>
        </div>
    );
}

export default AdminChatView;
