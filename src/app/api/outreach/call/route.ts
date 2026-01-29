import { NextRequest, NextResponse } from 'next/server';

// Serverless function configuration
export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
    try {
        const { phoneNumber, candidateName, summary, skills } = await req.json();

        // 1. Validate Input
        if (!phoneNumber) {
            return NextResponse.json({ error: 'Candidate has no phone number.' }, { status: 400 });
        }

        // Sanitize Phone Number for Bland AI (Requires E.164, e.g., +15555555555)
        let cleanPhone = phoneNumber.replace(/\D/g, ''); // Remove non-digits

        // Simple heuristic for US numbers: if 10 digits, add +1.
        if (cleanPhone.length === 10) {
            cleanPhone = '+91' + cleanPhone;
        } else if (!phoneNumber.startsWith('+')) {
            // If original didn't have +, prefix it. Valid E.164 needs +
            cleanPhone = '+' + cleanPhone;
        }
        // If it was already +1555... cleanPhone replace would strip +. So:
        if (phoneNumber.startsWith('+') && !cleanPhone.startsWith('+')) {
            cleanPhone = '+' + cleanPhone;
        }

        // 2. Check for API Key
        const BLAND_API_KEY = process.env.BLAND_API_KEY;

        if (!BLAND_API_KEY) {
            console.error("Missing BLAND_API_KEY.");
            return NextResponse.json({
                status: 'error',
                message: 'Configuration Missing: BLAND_API_KEY not found in environment variables.'
            }, { status: 500 });
        }

        // 3. Construct the Protocol
        const taskPrompt = `
        You are an AI Recruiter calling ${candidateName}. 
        Resume Summary: ${summary}
        Goal: Verify interest and screen for ${skills}.
        Be concise and professional.
        `;

        console.log(`[Bland AI] Dispatching call to ${cleanPhone} using key ending in ...${BLAND_API_KEY.slice(-4)}`);

        // 4. Call Bland AI API
        const response = await fetch('https://api.bland.ai/v1/calls', {
            method: 'POST',
            headers: {
                'Authorization': BLAND_API_KEY,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                phone_number: cleanPhone,
                task: taskPrompt,
                voice: "nat",
                reduce_latency: true,
                record: true,
            })
        });

        const data = await response.json();
        console.log("[Bland AI] Response:", data);

        if (!response.ok) {
            const errorMessage = data.message || JSON.stringify(data);
            throw new Error(`Bland AI Error: ${errorMessage}`);
        }

        return NextResponse.json({
            success: true,
            call_id: data.call_id,
            status: 'queued',
            message: 'AI Recruiter is dialing...'
        });

    } catch (error: any) {
        console.error('Call Dispatch Error:', error);
        return NextResponse.json({
            status: 'error',
            error: error.message || 'Internal server error'
        }, { status: 500 });
    }
}
