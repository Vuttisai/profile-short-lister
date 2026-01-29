import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const callId = searchParams.get('call_id');

        if (!callId) {
            return NextResponse.json({ error: 'Missing call_id' }, { status: 400 });
        }

        const BLAND_API_KEY = process.env.BLAND_API_KEY;
        if (!BLAND_API_KEY) {
            return NextResponse.json({ error: 'Configuration Error' }, { status: 500 });
        }

        const response = await fetch(`https://api.bland.ai/v1/calls/${callId}`, {
            method: 'GET',
            headers: {
                'Authorization': BLAND_API_KEY
            }
        });

        if (!response.ok) {
            throw new Error(`Bland API Error: ${response.statusText}`);
        }

        const data = await response.json();

        // Map Bland response to our domain model
        const status = data.status === 'completed' ? 'completed'
            : data.status === 'in-progress' ? 'calling'
                : 'idle'; // simplifies

        return NextResponse.json({
            status: data.status, // "completed", "in-progress", etc.
            summary: data.summary,
            analysis: data.analysis, // specific analysis if configured
            transcript: data.concatenated_transcript,
            duration: data.call_length,
            variables: data.variables
        });

    } catch (error: any) {
        console.error('Call Status Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
