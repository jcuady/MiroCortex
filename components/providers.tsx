"use client";

import React from 'react';
import { BrainProvider } from '@/lib/brain-context';

import { ThemeProvider as NextThemesProvider } from "next-themes";

export function Providers({ children }: { children: React.ReactNode }) {
    return (
        <NextThemesProvider attribute="class" defaultTheme="light" enableSystem={false}>
            <BrainProvider>
                {children}
            </BrainProvider>
        </NextThemesProvider>
    );
}
