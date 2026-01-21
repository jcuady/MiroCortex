"use client";

import React from 'react';
import { BrainProvider } from '@/lib/brain-context';

export function Providers({ children }: { children: React.ReactNode }) {
    return (
        <BrainProvider>
            {children}
        </BrainProvider>
    );
}
