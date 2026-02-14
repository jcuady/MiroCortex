"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useBrain } from "@/lib/brain-context";
import { ThemeToggle } from "./theme-toggle";

const AnimatedNavLink = ({ href, children, isActive }: { href: string; children: React.ReactNode; isActive?: boolean }) => {
    const defaultTextColor = isActive ? 'text-primary' : 'text-muted-foreground';
    const hoverTextColor = 'text-foreground';
    const textSizeClass = 'text-sm font-medium tracking-wide';

    return (
        <Link href={href} className={`group relative inline-block overflow-hidden h-5 flex items-center ${textSizeClass}`}>
            <div className="flex flex-col transition-transform duration-400 ease-out transform group-hover:-translate-y-1/2">
                <span className={defaultTextColor}>{children}</span>
                <span className={hoverTextColor}>{children}</span>
            </div>
        </Link>
    );
};

export function MiroCortexNavbar() {
    const [isOpen, setIsOpen] = useState(false);
    const [headerShapeClass, setHeaderShapeClass] = useState('rounded-full');
    const shapeTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const pathname = usePathname();
    // Use Brain Context for Session
    const { session } = useBrain();
    // DEMO MODE: treat demo session as authenticated
    const isGuest = !session;

    const toggleMenu = () => {
        setIsOpen(!isOpen);
    };

    const handleSignOut = async () => {
        const { createClient } = await import('@/lib/supabase');
        const supabase = createClient();
        await supabase.auth.signOut();
        window.location.href = '/';
    };

    useEffect(() => {
        if (shapeTimeoutRef.current) {
            clearTimeout(shapeTimeoutRef.current);
        }

        if (isOpen) {
            setHeaderShapeClass('rounded-xl');
        } else {
            shapeTimeoutRef.current = setTimeout(() => {
                setHeaderShapeClass('rounded-full');
            }, 300);
        }

        return () => {
            if (shapeTimeoutRef.current) {
                clearTimeout(shapeTimeoutRef.current);
            }
        };
    }, [isOpen]);

    const logoElement = (
        <Link href="/" className="relative w-5 h-5 flex items-center justify-center">
            <span className="absolute w-1.5 h-1.5 rounded-full bg-foreground/80 top-0 left-1/2 transform -translate-x-1/2"></span>
            <span className="absolute w-1.5 h-1.5 rounded-full bg-foreground/80 left-0 top-1/2 transform -translate-y-1/2"></span>
            <span className="absolute w-1.5 h-1.5 rounded-full bg-foreground/80 right-0 top-1/2 transform -translate-y-1/2"></span>
            <span className="absolute w-1.5 h-1.5 rounded-full bg-foreground/80 bottom-0 left-1/2 transform -translate-x-1/2"></span>
        </Link>
    );

    const navLinksData = [
        { label: 'Boards', href: '/mind' },
        { label: 'Knowledge', href: '/memory' },
        { label: 'Connections', href: '/network' },
    ];

    return (
        <header className={`fixed top-6 left-1/2 transform -translate-x-1/2 z-50
                       flex flex-col items-center
                       pl-6 pr-6 py-3 backdrop-blur-md
                       ${headerShapeClass}
                       border border-border bg-background/80
                       w-[calc(100%-2rem)] sm:w-auto min-w-[320px]
                       transition-[border-radius] duration-0 ease-in-out shadow-lg shadow-black/5 dark:shadow-black/20`}>

            <div className="flex items-center justify-between w-full gap-x-6 sm:gap-x-12">
                <div className="flex items-center gap-3">
                    <Link href="/" className="flex items-center gap-2">
                        <img src="/logo/logo.png" alt="Miro Cortex" className="h-8 w-auto hidden sm:block" />
                        <img src="/logo/logo.png" alt="Miro Cortex" className="h-6 w-auto sm:hidden" />
                        <span className="text-xl font-bold tracking-tight text-[#050038] hidden sm:block">MiroCortex</span>
                    </Link>
                </div>

                <nav className="hidden sm:flex items-center space-x-8 text-sm">
                    {navLinksData.map((link) => (
                        <AnimatedNavLink key={link.href} href={link.href} isActive={pathname === link.href}>
                            {link.label}
                        </AnimatedNavLink>
                    ))}
                </nav>

                <div className="hidden sm:flex items-center gap-2 sm:gap-3">
                    <ThemeToggle />
                    {/* Auth Button Logic */}
                    {!isGuest ? (
                        <button
                            onClick={handleSignOut}
                            className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors uppercase tracking-wide px-3"
                        >
                            Sign Out
                        </button>
                    ) : (
                        pathname === '/login' ? (
                            <Link href="/signup" className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors uppercase tracking-wide px-3">
                                Sign Up
                            </Link>
                        ) : (
                            <Link href="/login" className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors uppercase tracking-wide px-3">
                                Sign In
                            </Link>
                        )
                    )}

                    <Link href="/chat">
                        <button className="px-5 py-2 text-xs font-semibold border border-input bg-secondary text-secondary-foreground rounded-full hover:bg-primary hover:text-primary-foreground transition-all duration-300 w-full sm:w-auto tracking-wide">
                            ENTER
                        </button>
                    </Link>
                </div>

                <button className="sm:hidden flex items-center justify-center w-8 h-8 text-foreground focus:outline-none" onClick={toggleMenu} aria-label={isOpen ? 'Close Menu' : 'Open Menu'}>
                    {isOpen ? (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    ) : (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path></svg>
                    )}
                </button>
            </div>

            <div className={`sm:hidden flex flex-col items-center w-full transition-all ease-in-out duration-300 overflow-hidden
                       ${isOpen ? 'max-h-[1000px] opacity-100 pt-6 pb-2' : 'max-h-0 opacity-0 pt-0 pointer-events-none'}`}>
                <nav className="flex flex-col items-center space-y-6 text-base w-full">
                    {navLinksData.map((link) => (
                        <Link key={link.href} href={link.href} className="text-muted-foreground hover:text-foreground transition-colors w-full text-center text-sm font-medium tracking-wide">
                            {link.label}
                        </Link>
                    ))}
                    {!isGuest && (
                        <button
                            onClick={handleSignOut}
                            className="text-gray-300 hover:text-white transition-colors w-full text-center text-sm font-medium tracking-wide"
                        >
                            Sign Out
                        </button>
                    )}
                    {isGuest && (
                        pathname === '/login' ? (
                            <Link href="/signup" className="text-gray-300 hover:text-white transition-colors w-full text-center text-sm font-medium tracking-wide">
                                Sign Up
                            </Link>
                        ) : (
                            <Link href="/login" className="text-gray-300 hover:text-white transition-colors w-full text-center text-sm font-medium tracking-wide">
                                Sign In
                            </Link>
                        )
                    )}
                </nav>
                <div className="flex flex-col items-center space-y-4 mt-6 w-full border-t border-white/5 pt-6">
                    <Link href="/chat" className="w-full">
                        <button className="w-full px-4 py-3 border border-white/10 bg-white/5 text-white rounded-full hover:bg-white hover:text-black transition-all duration-300 text-sm font-semibold tracking-wide">
                            ENTER MIROCORTEX
                        </button>
                    </Link>
                </div>
            </div>
        </header>
    );
}
