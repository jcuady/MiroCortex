import { createClient as createClientPrimitive } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// Singleton instance to avoid multiple GoTrueClient instances
let supabaseInstance: ReturnType<typeof createClientPrimitive> | null = null;

export const supabase = (() => {
    if (!supabaseInstance) {
        supabaseInstance = createClientPrimitive(supabaseUrl, supabaseAnonKey, {
            auth: {
                persistSession: true,
                autoRefreshToken: true,
                detectSessionInUrl: true,
                storage: typeof window !== 'undefined' ? window.localStorage : undefined,
            },
        });
    }
    return supabaseInstance;
})();

export function createClient() {
    // Return the same singleton instance
    return supabase;
}
