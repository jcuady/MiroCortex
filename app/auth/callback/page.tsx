"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { Loader2 } from "lucide-react";

export default function AuthCallbackPage() {
    const router = useRouter();
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const handleAuth = async () => {
            const supabase = createClient();

            // The supabase client is configured with detectSessionInUrl: true
            // so simply calling getSession() should pick up the hash
            const { data: { session }, error } = await supabase.auth.getSession();

            if (error) {
                console.error("Auth Callback Error:", error);
                setError(error.message);
                setTimeout(() => router.push("/login"), 3000);
            } else if (session) {
                // Successful login!
                router.replace("/chat");
            } else {
                // No session found yet, check if there's an error in URL params
                const params = new URLSearchParams(window.location.search);
                const errorParam = params.get("error_description") || params.get("error");

                if (errorParam) {
                    setError(errorParam);
                    setTimeout(() => router.push("/login"), 3000);
                } else {
                    // Start a listener for auth state changes just in case
                    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
                        if (event === "SIGNED_IN" && session) {
                            router.replace("/chat");
                        }
                    });

                    return () => {
                        subscription.unsubscribe();
                    };
                }
            }
        };

        handleAuth();
    }, [router]);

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
