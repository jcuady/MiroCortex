import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';

// Generate a random share token
function generateToken(length: number = 10): string {
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

// Create a new share
export async function POST(req: NextRequest) {
    try {
        const supabase = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            {
                global: {
                    headers: {
                        Authorization: req.headers.get('Authorization') || '',
                    },
                },
            }
        );

        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await req.json();
        const { resource_type, resource_id, title, permission = 'view', expires_in_days } = body;

        if (!resource_type || !resource_id) {
            return NextResponse.json(
                { error: 'resource_type and resource_id are required' },
                { status: 400 }
            );
        }

        // Generate unique token
        let share_token = generateToken();
        let attempts = 0;
        while (attempts < 5) {
            const { data: existing } = await (supabase
                .from('shares') as any)
                .select('id')
                .eq('share_token', share_token)
                .single();

            if (!existing) break;
            share_token = generateToken();
            attempts++;
        }

        // Calculate expiration
        let expires_at = null;
        if (expires_in_days) {
            expires_at = new Date();
            expires_at.setDate(expires_at.getDate() + expires_in_days);
        }

        // Create share record
        const { data: share, error } = await (supabase
            .from('shares') as any)
            .insert({
                owner_id: user.id,
                resource_type,
                resource_id,
                share_token,
                title: title || 'Shared item',
                permission,
                expires_at
            })
            .select()
            .single();

        if (error) {
            console.error('Share creation error:', error);
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        // Build share URL
        const shareUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/shared/${share_token}`;

        return NextResponse.json({
            success: true,
            share: {
                ...share,
                url: shareUrl
            }
        });

    } catch (error: any) {
        console.error('Share API error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

// Get share info by token (for validation)
export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const token = searchParams.get('token');

        if (!token) {
            return NextResponse.json({ error: 'Token required' }, { status: 400 });
        }

        const supabase = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        );

        // Find share by token
        const { data: share, error } = await (supabase
            .from('shares') as any)
            .select('*')
            .eq('share_token', token)
            .eq('is_active', true)
            .single();

        if (error || !share) {
            return NextResponse.json({ error: 'Share not found or expired' }, { status: 404 });
        }

        // Check expiration
        if (share.expires_at && new Date(share.expires_at) < new Date()) {
            return NextResponse.json({ error: 'Share has expired' }, { status: 410 });
        }

        // Increment view count (non-blocking)
        try {
            supabase.rpc('increment_share_view', { token });
        } catch { /* ignore */ }

        // Fetch the shared resource
        let resource = null;
        if (share.resource_type === 'document') {
            const { data } = await (supabase
                .from('documents') as any)
                .select('id, title, content, type, created_at')
                .eq('id', share.resource_id)
                .single();
            resource = data;
        } else if (share.resource_type === 'conversation') {
            // Get conversation with messages
            const { data: conversation } = await (supabase
                .from('conversations') as any)
                .select('id, title, created_at')
                .eq('id', share.resource_id)
                .single();

            if (conversation) {
                const { data: messages } = await (supabase
                    .from('messages') as any)
                    .select('id, role, content, created_at')
                    .eq('conversation_id', share.resource_id)
                    .order('created_at', { ascending: true });

                resource = { ...conversation, messages: messages || [] };
            }
        }

        if (!resource) {
            return NextResponse.json({ error: 'Shared resource not found' }, { status: 404 });
        }

        return NextResponse.json({
            share: {
                id: share.id,
                title: share.title,
                resource_type: share.resource_type,
                permission: share.permission,
                created_at: share.created_at,
                view_count: share.view_count
            },
            resource
        });

    } catch (error: any) {
        console.error('Get share error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

// Delete/revoke a share
export async function DELETE(req: NextRequest) {
    try {
        const supabase = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            {
                global: {
                    headers: {
                        Authorization: req.headers.get('Authorization') || '',
                    },
                },
            }
        );

        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { searchParams } = new URL(req.url);
        const shareId = searchParams.get('id');

        if (!shareId) {
            return NextResponse.json({ error: 'Share ID required' }, { status: 400 });
        }

        const { error } = await (supabase
            .from('shares') as any)
            .delete()
            .eq('id', shareId)
            .eq('owner_id', user.id);

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({ success: true });

    } catch (error: any) {
        console.error('Delete share error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
