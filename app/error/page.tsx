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
import { AlertCircle, Home } from "lucide-react";
import Link from "next/link";
import {
    Card,
    CardContent,
} from "@/components/ui/card";

export default function ErrorPage() {
    const [showSurface, setShowSurface] = useState(true);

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
                                <EmptyMedia variant="icon" className="bg-red-500/10 border-red-500/20 text-red-500">
                                    <AlertCircle className="size-6 text-red-500" />
                                </EmptyMedia>
                                <EmptyHeader>
                                    <EmptyTitle>Something went wrong</EmptyTitle>
                                    <EmptyDescription>
                                        We encountered an error while processing your request. Please try again later.
                                    </EmptyDescription>
                                </EmptyHeader>
                                <EmptyContent>
                                    <Button asChild className="w-full bg-white text-black hover:bg-zinc-200 mt-4">
                                        <Link href="/">
                                            <Home className="mr-2 h-4 w-4" />
                                            Return Home
                                        </Link>
                                    </Button>
                                </EmptyContent>
                            </Empty>
                        </CardContent>
                    </Card>

                </div>
            </div>
        </div>
    );
}
