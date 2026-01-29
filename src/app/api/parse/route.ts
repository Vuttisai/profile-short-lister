import { NextRequest, NextResponse } from 'next/server';
import PDFParser from 'pdf2json';
import mammoth from 'mammoth';

// Standard Nodejs runtime for file processing
export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
    try {
        const formData = await req.formData();
        const file = formData.get('file') as File;

        if (!file) {
            return NextResponse.json({ error: 'No file provided' }, { status: 400 });
        }

        const buffer = Buffer.from(await file.arrayBuffer());
        let text = '';

        if (file.type === 'application/pdf') {
            try {
                const pdfParser = new PDFParser(null, true);

                text = await new Promise((resolve, reject) => {
                    pdfParser.on("pdfParser_dataError", (errData: any) => reject(errData.parserError));
                    pdfParser.on("pdfParser_dataReady", () => {
                        // Extract raw text from the parsed JSON
                        const rawText = pdfParser.getRawTextContent();
                        resolve(rawText);
                    });
                    pdfParser.parseBuffer(buffer);
                });
            } catch (e) {
                console.error("PDF2JSON Error:", e);
                text = "Failed to parse PDF content.";
            }
        } else if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
            try {
                const result = await mammoth.extractRawText({ buffer });
                text = result.value;
            } catch (e) {
                text = "Error parsing DOCX";
            }
        } else if (file.type === 'text/plain') {
            text = await file.text();
        } else {
            // Fallback for unknown types if needed, or just warn
            text = `Unsupported file type: ${file.type}. Name: ${file.name}`;
        }

        // cleanup text
        const cleanText = (text as string).replace(/\s+/g, ' ').trim().slice(0, 50000);

        return NextResponse.json({ text: cleanText });
    } catch (error) {
        console.error('Parse error:', error);
        return NextResponse.json({ error: 'Failed to parse file' }, { status: 500 });
    }
}
