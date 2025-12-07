
'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Logo } from '@/components/Logo';
import { useForm, SubmitHandler } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useAuth, useFirestore } from '@/firebase';
import {
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';
import { FirebaseError } from 'firebase/app';
import { Loader2 } from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import type { UserProfile } from '@/types';
import { FirestorePermissionError } from '@/firebase/errors';
import { errorEmitter } from '@/firebase/error-emitter';

const loginSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email.' }),
  password: z
    .string()
    .min(6, { message: 'Password must be at least 6 characters.' }),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const auth = useAuth();
  const t = useTranslations('Auth');
  // single instances of these hooks
  const { toast: showToast } = useToast();
  const db = useFirestore();

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const redirectToCorrectDashboard = (role: UserProfile['role'], userId: string) => {
    if (role === 'admin') {
      router.push('/admin');
    } else if (role === 'seller') {
      router.push(`/seller/${userId}`);
    } else {
      router.push('/buyer/dashboard');
    }
  };

  const handleSuccessfulLogin = (userProfile: UserProfile, userId: string) => {
    showToast({ title: t('loginSuccess'), description: t('welcomeBackMessage') });
    redirectToCorrectDashboard(userProfile.role, userId);
  }

  const onEmailSubmit: SubmitHandler<LoginFormValues> = async data => {
    if (!auth || !db) return;
    try {
      const userCredential = await signInWithEmailAndPassword(auth, data.email, data.password);
      const user = userCredential.user;

      // Force a token refresh to get the latest custom claims
      await user.getIdToken(true);

      if (!user.emailVerified) {
        showToast({
            variant: 'destructive',
            title: t('emailNotVerified'),
            description: t('emailVerifyInstruction'),
        });
        await auth.signOut();
        return;
      }

      const userDocRef = doc(db, 'users', user.uid);
      
      try {
        const docSnap = await getDoc(userDocRef);
        if (docSnap.exists()) {
            const userProfile = docSnap.data() as UserProfile;
            if (userProfile.disabled) {
                showToast({
                  variant: 'destructive',
                  title: t('accountDisabled'),
                  description: t('accountDisabledMessage'),
                });
                await auth.signOut();
                return;
            }
            handleSuccessfulLogin(userProfile, user.uid);
        } else {
            // This case might happen if Firestore profile creation failed during signup
            showToast({ 
              variant: 'destructive',
              title: t('profileNotFound'), 
              description: t('profileNotFoundMessage')
            });
            await auth.signOut();
        }
      } catch (getDocError) {
        // This catch block is crucial for when the security rules deny the getDoc request.
        console.error("Permission error fetching user profile:", getDocError);
        showToast({
          variant: 'destructive',
          title: 'Permission Denied',
          description: "You don't have permission to access your user profile. This might be a temporary issue."
        });
        const permissionError = new FirestorePermissionError({
          path: userDocRef.path,
          operation: 'get',
        });
        errorEmitter.emit('permission-error', permissionError);
        await auth.signOut();
      }

    } catch (error) {
      if (error instanceof FirebaseError) {
        let description = 'An error occurred during login.';
        if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
            description = 'Invalid email or password.';
        } else if (error.code === 'auth/too-many-requests') {
            description = 'Access to this account has been temporarily disabled due to many failed login attempts. You can immediately restore it by resetting your password or you can try again later.';
        }
        showToast({
          variant: 'destructive',
          title: 'Login Failed',
          description,
        });
      } else {
        showToast({
          variant: 'destructive',
          title: 'An unknown error occurred.',
        });
      }
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-secondary">
      <Card className="mx-auto max-w-sm w-full">
          <CardHeader className="text-center">
          <Logo className="justify-center mb-4" />
          <CardTitle className="text-2xl font-headline">{t('welcomeBack')}</CardTitle>
          <CardDescription>
            {t('logInDescription')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onEmailSubmit)} className="grid gap-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem className="grid gap-2">
                    <FormLabel>{t('email')}</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder={t('emailPlaceholder')}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem className="grid gap-2">
                    <div className="flex items-center">
                      <FormLabel>{t('password')}</FormLabel>
                      <Link
                        href="/forgot-password"
                        className="ml-auto inline-block text-sm underline"
                      >
                        {t('forgotPassword')}
                      </Link>
                    </div>
                    <FormControl>
                      <Input type="password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t('loggingIn')}
                  </>
                ) : (
                  t('logIn')
                )}
              </Button>
            </form>
          </Form>
          <div className="mt-4 text-center text-sm">
            {t('noAccount')}{' '}
            <Link href="/signup" className="underline">
              {t('signUp')}
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
