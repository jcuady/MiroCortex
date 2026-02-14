"use client";

import SignupForm from "@/components/ui/login-signup";
import { MiroCortexNavbar } from "@/components/ui/mirocortex-navbar";
import { DottedSurface } from "@/components/ui/dotted-surface";
import { cn } from "@/lib/utils";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function SignupPage() {
    const router = useRouter();
    const [showSurface, setShowSurface] = useState(true);

    // Fade out surface effect when component unmounts or explicitly triggered
    useEffect(() => {
        const timer = setTimeout(() => setShowSurface(true), 100);

        const checkSession = async () => {
            const { createClient } = await import('@/lib/supabase');
            const supabase = createClient();
            const { data: { session } } = await supabase.auth.getSession();
            if (session && !session.user.is_anonymous) {
                // Already logged in
                router.replace('/chat'); // Uncommented and changed to router.replace
            }
        };
        checkSession();

        return () => clearTimeout(timer);
    }, [router]); // Added router to dependency array

    return (
        <div className={cn("flex w-[100%] flex-col min-h-screen bg-black relative overflow-hidden")}>

            {/* Background Layer - 3D Dotted Surface */}
            <div className="fixed inset-0 z-0 h-full w-full pointer-events-none transition-opacity duration-1000" style={{ opacity: showSurface ? 1 : 0 }}>
                <DottedSurface className="h-full w-full" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_transparent_10%,_black_90%)] opacity-40" />
            </div>

            {/* Content Layer */}
            <div className="relative z-10 flex flex-col flex-1">
                <MiroCortexNavbar />

                <div className="flex flex-1 flex-col items-center justify-center min-h-[80vh] w-full px-4 py-12">
                    <SignupForm />
                </div>
            </div>
        </div>
    );
}
