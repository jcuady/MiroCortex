import { createClient } from "@/lib/supabase";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
    const { searchParams, origin } = new URL(request.url);
    const code = searchParams.get("code");
    // if "next" is in param, use it as the redirect URL
    const next = searchParams.get("next") ?? "/auth/welcome";

    if (code) {
        const supabase = await createClient();
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error) {
            return NextResponse.redirect(`${origin}${next}`);
        } else {
            console.error("Auth Callback Error:", error);
            return NextResponse.redirect(`${origin}/error?message=Auth failed`);
        }
    }

    // return the user to an error page with instructions
    return NextResponse.redirect(`${origin}/error?message=No code provided`);
}
