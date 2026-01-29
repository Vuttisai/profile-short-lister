import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

// Serverless function configuration
export const runtime = 'nodejs';

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'dummy_key');

export async function POST(req: NextRequest) {
    try {
        const { text, jobDescription } = await req.json();

        // Check for API Key presence first
        if (!process.env.GEMINI_API_KEY) {
            console.error("Server Error: Missing GEMINI_API_KEY in environment");
            return NextResponse.json({
                error: 'Configuration Error: Missing API Key. check .env.local'
            }, { status: 500 });
        }

        // Configure Model
        const model = genAI.getGenerativeModel({
            model: "gemini-2.5-flash",
        });

        const prompt = `
    You are an expert HR Resume Analyzer. Analyze the following resume text.
    ${jobDescription ? `Compare it strictly against this Job Description: ${jobDescription}` : ''}
    
    Extract the following details in strict JSON format:
    {
      "atsScore": number (0-100),
      "matchScore": number (0-100),
      "candidateName": string,
      "email": string,
      "phone": string,
      "skills": string[],
      "experienceYears": number (total years),
      "visaStatus": string (Infer from text: "Citizen", "Green Card", "H1B", "OPT", "Cpt" or "Unknown"),
      "summary": string (professional summary, max 3 sentences),
      "location": string (City, Country),
      "redFlags": string[] (e.g. "Frequent job changes", "Gaps")
    }

    Resume Text:
    ${text.slice(0, 30000)}
    `;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const textResponse = response.text();

        // Validate JSON parsing
        let json;
        try {
            // Clean markdown code blocks if present (common in gemini-pro)
            const cleanText = textResponse.replace(/```json/g, '').replace(/```/g, '').trim();
            json = JSON.parse(cleanText);
        } catch (e) {
            console.error("Gemini returned invalid JSON:", textResponse);
            return NextResponse.json({ error: 'AI Analysis returned invalid format' }, { status: 500 });
        }

        return NextResponse.json(json);

    } catch (error: any) {
        console.error('Gemini Analysis Error:', error);
        return NextResponse.json({
            error: error.message || 'Analysis failed due to internal error'
        }, { status: 500 });
    }
}
