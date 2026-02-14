"use client";

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase';

export interface UsageLimits {
    messages: number;
    uploads: number;
    maxMessages: number;
    maxUploads: number;
    percentage: number;
    status: 'green' | 'orange' | 'red';
    isLimited: boolean;
}

const MAX_GUEST_MESSAGES = 5;
const MAX_GUEST_UPLOADS = 3;

export function useUsageLimits() {
    const [limits, setLimits] = useState<UsageLimits>({
        messages: 0,
        uploads: 0,
        maxMessages: MAX_GUEST_MESSAGES,
        maxUploads: MAX_GUEST_UPLOADS,
        percentage: 0,
        status: 'green',
        isLimited: false,
    });
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function checkAuth() {
            const supabase = createClient();
            const { data: { user } } = await supabase.auth.getUser();

            if (user && !user.is_anonymous) {
                // Authenticated users have no limits
                setIsAuthenticated(true);
                setLimits({
                    messages: 0,
                    uploads: 0,
                    maxMessages: Infinity,
                    maxUploads: Infinity,
                    percentage: 0,
                    status: 'green',
                    isLimited: false,
                });
            } else {
                // Guest users - check localStorage
                setIsAuthenticated(false);
                updateGuestLimits();
            }
            setLoading(false);
        }

        checkAuth();
    }, []);

    function updateGuestLimits() {
        const messageCount = parseInt(localStorage.getItem('mirocortex_guest_count') || '0');
        const uploadCount = parseInt(localStorage.getItem('mirocortex_guest_uploads') || '0');

        const totalUsed = messageCount + uploadCount;
        const totalMax = MAX_GUEST_MESSAGES + MAX_GUEST_UPLOADS;
        const percentage = (totalUsed / totalMax) * 100;

        let status: 'green' | 'orange' | 'red' = 'green';
        if (percentage > 80) status = 'red';
        else if (percentage > 50) status = 'orange';

        const isLimited = messageCount >= MAX_GUEST_MESSAGES || uploadCount >= MAX_GUEST_UPLOADS;

        setLimits({
            messages: messageCount,
            uploads: uploadCount,
            maxMessages: MAX_GUEST_MESSAGES,
            maxUploads: MAX_GUEST_UPLOADS,
            percentage,
            status,
            isLimited,
        });
    }

    function incrementMessage() {
        if (isAuthenticated) return;

        const newCount = limits.messages + 1;
        localStorage.setItem('mirocortex_guest_count', newCount.toString());
        updateGuestLimits();
    }

    function incrementUpload() {
        if (isAuthenticated) return;

        const newCount = limits.uploads + 1;
        localStorage.setItem('mirocortex_guest_uploads', newCount.toString());
        updateGuestLimits();
    }

    return {
        limits,
        loading,
        isAuthenticated,
        incrementMessage,
        incrementUpload,
        refresh: updateGuestLimits,
    };
}
