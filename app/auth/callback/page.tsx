"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { Loader2 } from "lucide-react";
import { Suspense } from "react";

function CallbackHandler() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const handleAuth = async () => {
            const supabase = createClient();

            // 1. Check for OAuth PKCE code in query params (Google OAuth flow)
            const code = searchParams.get("code");
            if (code) {
                const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
                if (exchangeError) {
                    console.error("Code exchange error:", exchangeError);
                    setError(exchangeError.message);
                    setTimeout(() => router.push("/login"), 3000);
                } else {
                    router.replace("/chat");
                }
                return;
            }

            // 2. Check for hash fragment tokens (implicit flow fallback)
            const hash = window.location.hash;
            if (hash && hash.includes("access_token")) {
                // Supabase client with detectSessionInUrl: true will auto-process this
                // Wait a moment for it to be processed
                await new Promise(resolve => setTimeout(resolve, 500));
                const { data: { session } } = await supabase.auth.getSession();
                if (session) {
                    router.replace("/chat");
                    return;
                }
            }

            // 3. Check for error in URL params
            const errorParam = searchParams.get("error_description") || searchParams.get("error");
            if (errorParam) {
                setError(errorParam);
                setTimeout(() => router.push("/login"), 3000);
                return;
            }

            // 4. Check if there's already a valid session (e.g. from auto-detection)
            const { data: { session } } = await supabase.auth.getSession();
            if (session) {
                router.replace("/chat");
                return;
            }

            // 5. Listen for auth state changes as a final fallback
            const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
                if (event === "SIGNED_IN" && session) {
                    router.replace("/chat");
                }
            });

            // Timeout — if nothing happens in 10s, show error
            const timeout = setTimeout(() => {
                setError("Authentication timed out. Please try again.");
                subscription.unsubscribe();
                setTimeout(() => router.push("/login"), 3000);
            }, 10000);

            return () => {
                clearTimeout(timeout);
                subscription.unsubscribe();
            };
        };

        handleAuth();
    }, [router, searchParams]);

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-black text-white p-4">
            {error ? (
                <div className="text-center space-y-4 max-w-md">
                    <div className="text-red-500 font-bold text-xl">Authentication Error</div>
                    <p className="text-zinc-400">{error}</p>
                    <p className="text-zinc-500 text-sm">Redirecting to login...</p>
                </div>
            ) : (
                <div className="flex flex-col items-center space-y-4">
                    <Loader2 className="w-8 h-8 animate-spin text-white" />
                    <p className="text-zinc-400">Authenticating...</p>
                </div>
            )}
        </div>
    );
}

export default function AuthCallbackPage() {
    return (
        <Suspense fallback={
            <div className="flex flex-col items-center justify-center min-h-screen bg-black text-white">
                <Loader2 className="w-8 h-8 animate-spin text-white" />
                <p className="text-zinc-400 mt-4">Loading...</p>
            </div>
        }>
            <CallbackHandler />
        </Suspense>
    );
}
