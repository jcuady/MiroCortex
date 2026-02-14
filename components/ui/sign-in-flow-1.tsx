"use client";

import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { MiroCortexNavbar } from "./mirocortex-navbar";
import { CanvasRevealEffect } from "./mirocortex-layout";
import { DottedSurface } from "@/components/ui/dotted-surface";

type SignInPageProps = {
    className?: string;
};

export const SignInPage = ({ className }: SignInPageProps) => {
    const router = useRouter();

    useEffect(() => {
        const checkSession = async () => {
            const { createClient } = await import('@/lib/supabase');
            const supabase = createClient();
            const { data: { session } } = await supabase.auth.getSession();
            if (session && !session.user.is_anonymous) {
                router.replace('/chat');
            }
        };
        checkSession();
    }, [router]);

    const [email, setEmail] = useState("");
    const [step, setStep] = useState<"email" | "code" | "success">("email");
    const [code, setCode] = useState(["", "", "", "", "", ""]);

    const [showSurface, setShowSurface] = useState(true);

    const codeInputRefs = useRef<(HTMLInputElement | null)[]>([]);

    useEffect(() => {
        if (step === "code") {
            setTimeout(() => {
                codeInputRefs.current[0]?.focus();
            }, 500);
        }
    }, [step]);

    // --- Handlers ---
    const handleEmailSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (email.trim().length > 0) {
            setStep("code");
        }
    };

    const handleCodeChange = (index: number, value: string) => {
        if (value.length <= 1) {
            const newCode = [...code];
            newCode[index] = value;
            setCode(newCode);

            if (value && index < 5) {
                codeInputRefs.current[index + 1]?.focus();
            }

            if (index === 5 && value) {
                const isComplete = newCode.every(digit => digit.length === 1);
                if (isComplete) {
                    // Success 
                    setTimeout(() => setShowSurface(false), 200); // Fade out surface
                    setTimeout(() => setStep("success"), 1500);
                }
            }
        } else if (value.length > 1) {
            const pasted = value.split("").slice(0, 6);
            const newCode = [...code];
            pasted.forEach((char, i) => {
                if (i < 6) newCode[i] = char;
            });
            setCode(newCode);
            if (pasted.length === 6) {
                codeInputRefs.current[Math.min(5, pasted.length)]?.focus();
            }
        }
    };

    const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
        if (e.key === "Backspace" && !code[index] && index > 0) {
            codeInputRefs.current[index - 1]?.focus();
        }
    };

    const handleBackClick = () => {
        setStep("email");
        setCode(["", "", "", "", "", ""]);
        setShowSurface(true);
    };

    const enterApp = () => {
        router.push("/chat");
    };

    return (
        <div className={cn("flex w-[100%] flex-col min-h-screen bg-black relative overflow-hidden", className)}>

            {/* Background Layer - 3D Dotted Surface */}
            <div className="fixed inset-0 z-0 h-full w-full pointer-events-none transition-opacity duration-1000" style={{ opacity: showSurface ? 1 : 0 }}>
                <DottedSurface className="h-full w-full" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_transparent_10%,_black_90%)] opacity-40" />
            </div>

            {/* Content Layer */}
            <div className="relative z-10 flex flex-col flex-1">
                <MiroCortexNavbar />

                <div className="flex flex-1 flex-col items-center justify-center min-h-[60vh] w-full px-4">

                    <AnimatePresence mode="wait">
                        {step === "email" ? (
                            <motion.div
                                key="email-step"
                                initial={{ opacity: 0, x: -100 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -100 }}
                                transition={{ duration: 0.4, ease: "easeOut" }}
                                className="space-y-6 text-center w-full max-w-sm"
                            >
                                <div className="space-y-1">
                                    <h1 className="text-[2.5rem] font-bold leading-[1.1] tracking-tight text-white">Welcome to MiroCortex</h1>
                                    <p className="text-[1.8rem] text-white/70 font-light">Your Virtual Brain</p>
                                </div>


                                <div className="space-y-4 pt-4">
                                    {/* Google Login */}
                                    <button
                                        onClick={async () => {
                                            const { createClient } = await import('@/lib/supabase');
                                            const supabase = createClient();
                                            await supabase.auth.signInWithOAuth({
                                                provider: 'google',
                                                options: {
                                                    redirectTo: `${window.location.origin}/auth/callback`,
                                                    queryParams: {
                                                        access_type: 'offline',
                                                        prompt: 'select_account',
                                                    },
                                                },
                                            });
                                        }}
                                        className="backdrop-blur-[2px] w-full flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-full py-3 px-4 transition-colors"
                                    >
                                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="white">
                                            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                                            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                                            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                                            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                                        </svg>
                                        <span>Sign in with Google</span>
                                    </button>

                                    {/* Sign Up Button (NEW) */}
                                    <button
                                        onClick={() => router.push('/signup')}
                                        className="backdrop-blur-[2px] w-full flex items-center justify-center gap-2 bg-transparent hover:bg-white/5 text-white/70 border border-white/10 rounded-full py-3 px-4 transition-colors"
                                    >
                                        <span>Create an Account</span>
                                    </button>

                                    <div className="flex items-center gap-4">
                                        <div className="h-px bg-white/10 flex-1" />
                                        <span className="text-white/40 text-sm">or</span>
                                        <div className="h-px bg-white/10 flex-1" />
                                    </div>

                                    <form onSubmit={handleEmailSubmit}>
                                        <div className="relative">
                                            <input
                                                type="email"
                                                placeholder="info@mirocortex.ai"
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                className="w-full backdrop-blur-[1px] text-white border-1 border-white/10 rounded-full py-3 px-4 focus:outline-none focus:border-white/30 text-center bg-transparent placeholder-white/30"
                                                required
                                            />
                                            <button
                                                type="submit"
                                                className="absolute right-1.5 top-1.5 text-white w-9 h-9 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-colors group overflow-hidden"
                                            >
                                                <span className="relative w-full h-full block overflow-hidden">
                                                    <span className="absolute inset-0 flex items-center justify-center transition-transform duration-300 group-hover:translate-x-full">
                                                        →
                                                    </span>
                                                    <span className="absolute inset-0 flex items-center justify-center transition-transform duration-300 -translate-x-full group-hover:translate-x-0">
                                                        →
                                                    </span>
                                                </span>
                                            </button>
                                        </div>
                                    </form>
                                </div>

                                <div className="pt-4">
                                    <button
                                        onClick={enterApp}
                                        className="text-white/60 hover:text-white underline text-sm transition-colors"
                                    >
                                        Just exploring? Continue as Guest.
                                    </button>
                                </div>

                                <p className="text-xs text-white/40 pt-6">
                                    By continuing, you verify that you are a highly intelligent being.
                                </p>
                            </motion.div>
                        ) : step === "code" ? (
                            <motion.div
                                key="code-step"
                                initial={{ opacity: 0, x: 100 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 100 }}
                                transition={{ duration: 0.4, ease: "easeOut" }}
                                className="space-y-6 text-center w-full max-w-sm"
                            >
                                <div className="space-y-1">
                                    <h1 className="text-[2.5rem] font-bold leading-[1.1] tracking-tight text-white">We sent you a code</h1>
                                    <p className="text-[1.25rem] text-white/50 font-light">Please enter it</p>
                                </div>

                                <div className="w-full">
                                    <div className="relative rounded-full py-4 px-5 border border-white/10 bg-transparent">
                                        <div className="flex items-center justify-center">
                                            {code.map((digit, i) => (
                                                <div key={i} className="flex items-center">
                                                    <div className="relative">
                                                        <input
                                                            ref={(el) => {
                                                                codeInputRefs.current[i] = el;
                                                            }}
                                                            type="text"
                                                            inputMode="numeric"
                                                            pattern="[0-9]*"
                                                            maxLength={1}
                                                            value={digit}
                                                            onChange={e => handleCodeChange(i, e.target.value)}
                                                            onKeyDown={e => handleKeyDown(i, e)}
                                                            className="w-8 text-center text-xl bg-transparent text-white border-none focus:outline-none focus:ring-0 appearance-none"
                                                            style={{ caretColor: 'transparent' }}
                                                        />
                                                        {!digit && (
                                                            <div className="absolute top-0 left-0 w-full h-full flex items-center justify-center pointer-events-none">
                                                                <span className="text-xl text-white/20">0</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                    {i < 5 && <span className="text-white/20 text-xl mx-1">|</span>}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <motion.p
                                        className="text-white/50 hover:text-white/70 transition-colors cursor-pointer text-sm"
                                        whileHover={{ scale: 1.02 }}
                                        transition={{ duration: 0.2 }}
                                    >
                                        Resend code
                                    </motion.p>
                                </div>

                                <div className="flex w-full gap-3">
                                    <motion.button
                                        onClick={handleBackClick}
                                        className="rounded-full bg-white text-black font-medium px-8 py-3 hover:bg-white/90 transition-colors w-[30%]"
                                        whileHover={{ scale: 1.02 }}
                                        whileTap={{ scale: 0.98 }}
                                        transition={{ duration: 0.2 }}
                                    >
                                        Back
                                    </motion.button>
                                    <motion.button
                                        className={`flex-1 rounded-full font-medium py-3 border transition-all duration-300 ${code.every(d => d !== "")
                                            ? "bg-white text-black border-transparent hover:bg-white/90 cursor-pointer"
                                            : "bg-[#111] text-white/50 border-white/10 cursor-not-allowed"
                                            }`}
                                        disabled={!code.every(d => d !== "")}
                                    >
                                        Verify
                                    </motion.button>
                                </div>
                            </motion.div>
                        ) : (
                            <motion.div
                                key="success-step"
                                initial={{ opacity: 0, y: 50 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.4, ease: "easeOut", delay: 0.3 }}
                                className="space-y-6 text-center"
                            >
                                <div className="space-y-1">
                                    <h1 className="text-[2.5rem] font-bold leading-[1.1] tracking-tight text-white">Verified</h1>
                                    <p className="text-[1.25rem] text-white/50 font-light">Entering Neural Link...</p>
                                </div>

                                <motion.div
                                    initial={{ scale: 0.8, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    transition={{ duration: 0.5, delay: 0.5 }}
                                    className="py-10"
                                >
                                    <div className="mx-auto w-16 h-16 rounded-full bg-gradient-to-br from-white to-white/70 flex items-center justify-center">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-black" viewBox="0 0 20 20" fill="currentColor">
                                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                        </svg>
                                    </div>
                                </motion.div>

                                <motion.button
                                    onClick={enterApp}
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    transition={{ delay: 1 }}
                                    className="w-full rounded-full bg-white text-black font-medium py-3 hover:bg-white/90 transition-colors"
                                >
                                    Enter Dashboard
                                </motion.button>
                            </motion.div>
                        )}
                    </AnimatePresence>

                </div>
            </div>
        </div>
    );
};
