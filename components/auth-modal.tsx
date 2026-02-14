"use client";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Sparkles, Lock } from "lucide-react";

interface AuthModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function AuthModal({ open, onOpenChange }: AuthModalProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md bg-zinc-950 border-zinc-900 text-white">
                <DialogHeader className="space-y-4">
                    <div className="mx-auto bg-zinc-900 p-3 rounded-full w-fit border border-zinc-800">
                        <Sparkles className="w-6 h-6 text-white" />
                    </div>
                    <DialogTitle className="text-center text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-br from-white to-zinc-500">
                        Create your Second Brain
                    </DialogTitle>
                    <DialogDescription className="text-center text-zinc-400">
                        You've reached the free guest limit. Sign up to continue building your personal MiroCortex and unlock unlimited memory.
                    </DialogDescription>
                </DialogHeader>

                <div className="flex flex-col gap-3 py-6">
                    <Link href="/signup" className="w-full">
                        <Button className="w-full bg-white text-black hover:bg-zinc-200 rounded-full h-11 font-medium text-base transition-all hover:scale-[1.02]">
                            Sign up free
                        </Button>
                    </Link>
                    <Link href="/login" className="w-full">
                        <Button variant="outline" className="w-full border-zinc-800 text-white hover:bg-zinc-900 hover:text-white rounded-full h-11 bg-transparent transition-all">
                            Log in
                        </Button>
                    </Link>
                </div>

                <DialogFooter className="sm:justify-center border-t border-zinc-900/50 pt-4">
                    <p className="text-xs text-zinc-600 text-center flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        Your knowledge is private and secure.
                    </p>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
