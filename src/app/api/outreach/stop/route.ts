import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
    try {
        const { call_id } = await req.json();

        if (!call_id) {
            return NextResponse.json({ error: 'Missing call_id' }, { status: 400 });
        }

        const BLAND_API_KEY = process.env.BLAND_API_KEY;
        if (!BLAND_API_KEY) {
            return NextResponse.json({ error: 'Configuration Error' }, { status: 500 });
        }

        const response = await fetch(`https://api.bland.ai/v1/calls/${call_id}/end`, {
            method: 'POST',
            headers: {
                'Authorization': BLAND_API_KEY,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            // It's possible the call is already ended, so we handle that gracefully if needed
            const errorData = await response.json().catch(() => ({}));
            console.warn("Allowed fail on stop call:", errorData);
        }

        return NextResponse.json({ success: true });

    } catch (error: any) {
        console.error('End Call Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
