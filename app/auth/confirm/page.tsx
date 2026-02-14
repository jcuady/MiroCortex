"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase';
import { MiroCortexNavbar } from '@/components/ui/mirocortex-navbar';
import { DottedSurface } from '@/components/ui/dotted-surface';
import { Loader2 } from 'lucide-react';

/**
 * This page handles auth callbacks that come with hash fragments (#)
 * Supabase sometimes sends access_token and refresh_token in the URL hash
 * which can only be read client-side
 */
export default function AuthConfirmPage() {
    const router = useRouter();
    const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
    const [message, setMessage] = useState('Verifying your email...');

    useEffect(() => {
        const handleAuth = async () => {
            const supabase = createClient();

            // Check if there's a hash fragment with tokens
            const hash = window.location.hash;

            if (hash) {
                // Parse hash fragment (format: #access_token=...&refresh_token=...&type=...)
                const params = new URLSearchParams(hash.substring(1));
                const accessToken = params.get('access_token');
                const refreshToken = params.get('refresh_token');
                const type = params.get('type');

                if (accessToken && refreshToken) {
                    // Set the session manually
                    const { error } = await supabase.auth.setSession({
                        access_token: accessToken,
                        refresh_token: refreshToken
                    });

                    if (error) {
                        setStatus('error');
                        setMessage(error.message);
                        setTimeout(() => router.push(`/error?message=${encodeURIComponent(error.message)}`), 2000);
                    } else {
                        setStatus('success');
                        setMessage('Email verified! Redirecting to your brain...');
                        setTimeout(() => router.push('/chat'), 1500);
                    }
                    return;
                }
            }

            // If no hash tokens, check for query params
            const urlParams = new URLSearchParams(window.location.search);
            const token_hash = urlParams.get('token_hash');
            const type = urlParams.get('type');

            if (token_hash && type) {
                const { error } = await supabase.auth.verifyOtp({
                    token_hash,
                    type: type as any
                });

                if (error) {
                    setStatus('error');
                    setMessage(error.message);
                    setTimeout(() => router.push(`/error?message=${encodeURIComponent(error.message)}`), 2000);
                } else {
                    setStatus('success');
                    setMessage('Email verified! Redirecting to your brain...');
                    setTimeout(() => router.push('/chat'), 1500);
                }
                return;
            }

            // Check if user is already logged in (session exists)
            const { data: { session } } = await supabase.auth.getSession();
            if (session) {
                setStatus('success');
                setMessage('Already logged in! Redirecting...');
                setTimeout(() => router.push('/chat'), 1000);
                return;
            }

            // No valid auth data found
            setStatus('error');
            setMessage('No verification data found. Please try signing up again.');
            setTimeout(() => router.push('/signup'), 3000);
        };

        handleAuth();
    }, [router]);

    return (
        <div className="flex w-full flex-col min-h-screen bg-black relative overflow-hidden">
            {/* Background */}
            <div className="fixed inset-0 z-0 h-full w-full pointer-events-none">
                <DottedSurface className="h-full w-full" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_transparent_10%,_black_90%)] opacity-40" />
            </div>

            {/* Content */}
            <div className="relative z-10 flex flex-col flex-1">
                <MiroCortexNavbar />

                <div className="flex flex-1 flex-col items-center justify-center min-h-[80vh]">
                    <div className="flex flex-col items-center gap-6 p-8 bg-black/40 backdrop-blur-xl rounded-2xl border border-white/10">
                        {status === 'loading' && (
                            <Loader2 className="w-12 h-12 text-white animate-spin" />
                        )}
                        {status === 'success' && (
                            <div className="w-12 h-12 rounded-full bg-green-500/20 flex items-center justify-center">
                                <svg className="w-6 h-6 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                            </div>
                        )}
                        {status === 'error' && (
                            <div className="w-12 h-12 rounded-full bg-red-500/20 flex items-center justify-center">
                                <svg className="w-6 h-6 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </div>
                        )}
                        <p className="text-white text-lg font-medium">{message}</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
