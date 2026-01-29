import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

// Serverless function configuration
export const runtime = 'nodejs';

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'dummy_key');

export async function POST(req: NextRequest) {
    try {
        const { history, candidateName, resumeSummary, context } = await req.json();

        if (!process.env.GEMINI_API_KEY) {
            return NextResponse.json({ error: 'Missing GEMINI_API_KEY' }, { status: 500 });
        }

        const model = genAI.getGenerativeModel({
            model: "gemini-1.5-flash", // Using 1.5-flash for speed/latency which is critical for voice
        });

        // Construct a chat session
        const chat = model.startChat({
            history: history.map((h: any) => ({
                role: h.role === 'ai' ? 'model' : 'user',
                parts: [{ text: h.text }],
            })),
            generationConfig: {
                maxOutputTokens: 150, // Keep it short for voice
            },
        });

        const systemInstruction = `
        You are an AI Recruiter calling a candidate named ${candidateName} for a preliminary screening.
        Resume Summary: ${resumeSummary}
        Additional Context: ${context || 'None'}

        Your goal is to verify their interest, check key skills, and assess communication.
        Be professional but friendly. 
        Keep your responses CONCISE (max 2-3 sentences) as this is a phone conversation.
        Do not output markdown or emojis. Just plain text to be spoken.
        Start by introducing yourself if this is the first message.
        `;

        // We can't set system instruction easily in startChat for all SDK versions, 
        // but we can prepend it to the message or assume history handles it.
        // For simplicity/robustness, we'll send the latest user message with context if it's the start, 
        // or just send the user message.

        // Actually, let's just use generateContent for a single turn if history is complex, 
        // but startChat is better. 
        // Let's prepend the system instruction to the first message if history is empty.

        let msg = history.length > 0 ? history[history.length - 1].text : "Hello";
        if (history.length === 0) {
            msg = `${systemInstruction}\n\nStart the conversation.`;
        }

        // If using startChat, we send the *new* message. 
        // But we already passed history in `startChat`. 
        // Wait, `history` in startChat should explicitly exclude the *current* message we are responding to?
        // Actually, `history` param in startChat is *past* turns.
        // The `sendMessage` takes the *current* user input.

        // Let's re-parse options.
        // Client sends: history = [{role: 'user', text: 'Hi'}, {role: 'ai', text: 'Hello...'}]
        // We want to generate the NEXT response.
        // So we should feed all *previous* messages to history, and the *last* message (if user role) to sendMessage.

        // Refined approach:
        // Filter history to conform to Gemini format.
        const pastHistory = history.slice(0, -1).map((h: any) => ({
            role: h.role === 'ai' ? 'model' : 'user',
            parts: [{ text: h.text }],
        }));

        const lastMessage = history[history.length - 1];

        const chatSession = model.startChat({
            history: pastHistory,
            systemInstruction: {
                role: "system",
                parts: [{ text: systemInstruction }]
            }
        });

        const result = await chatSession.sendMessage(lastMessage.text);
        const response = result.response.text();

        return NextResponse.json({ text: response });

    } catch (error: any) {
        console.error('Gemini Call Error:', error);
        return NextResponse.json({
            error: error.message || 'Call failed'
        }, { status: 500 });
    }
}
