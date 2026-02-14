"use client";

import { MiroCortexNavbar } from "@/components/ui/mirocortex-navbar";
import { DottedSurface } from "@/components/ui/dotted-surface";
import { cn } from "@/lib/utils";
import { useState, useEffect } from "react";
import {
    Empty,
    EmptyHeader,
    EmptyTitle,
    EmptyDescription,
    EmptyContent,
    EmptyMedia
} from "@/components/ui/empty";
import { Button } from "@/components/ui/button";
import { Mail, ArrowLeft } from "lucide-react";
import Link from "next/link";
import {
    Card,
    CardContent,
} from "@/components/ui/card";

export default function VerifyEmailPage() {
    const [showSurface, setShowSurface] = useState(true);

    // Fade out surface effect when component unmounts or explicitly triggered
    useEffect(() => {
        const timer = setTimeout(() => setShowSurface(true), 100);
        return () => clearTimeout(timer);
    }, []);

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

                <div className="flex flex-1 flex-col items-center justify-center min-h-[80vh] w-full px-4">

                    <Card className="border-white/10 shadow-2xl bg-black/40 backdrop-blur-xl text-white max-w-md w-full">
                        <CardContent className="p-0">
                            <Empty className="p-8 md:p-12">
                                <EmptyMedia variant="icon">
                                    <Mail className="size-6 text-white" />
                                </EmptyMedia>
                                <EmptyHeader>
                                    <EmptyTitle>Check your inbox</EmptyTitle>
                                    <EmptyDescription>
                                        We&apos;ve sent a confirmation link to your email address. Please click the link to activate your account.
                                    </EmptyDescription>
                                </EmptyHeader>
                                <EmptyContent>
                                    <Button asChild variant="outline" className="w-full bg-white/5 border-white/10 text-white hover:bg-white/10 hover:text-white mt-4">
                                        <Link href="/login">
                                            <ArrowLeft className="mr-2 h-4 w-4" />
                                            Return to Sign In
                                        </Link>
                                    </Button>
                                    <p className="text-xs text-zinc-500 mt-4">
                                        Didn&apos;t receive the email? <Link href="#" className="text-zinc-400 underline hover:text-white">Click here to resend</Link>
                                    </p>
                                </EmptyContent>
                            </Empty>
                        </CardContent>
                    </Card>

                </div>
            </div>
        </div>
    );
}
