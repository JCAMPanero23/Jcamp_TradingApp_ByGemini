import { GoogleGenAI } from "@google/genai";

const getClient = () => {
    const apiKey = process.env.API_KEY;
    if (!apiKey) throw new Error("API Key not found");
    return new GoogleGenAI({ apiKey });
}

export const generateMQL5Code = async (strategyDescription: string): Promise<string> => {
    try {
        const client = getClient();
        const prompt = `
        You are an expert MQL5 Algorithmic Trading Developer.
        Task: Convert the following natural language trading strategy into a valid MQL5 code snippet for an Expert Advisor (EA).
        
        Strategy Description: "${strategyDescription}"
        
        Requirements:
        1. Only return the necessary 'OnTick' function logic or helper functions.
        2. Assume standard variables (Ask, Bid, positions) are available.
        3. Do not wrap in markdown code blocks. Just plain text code.
        4. Add comments explaining the logic.
        `;

        const response = await client.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });

        return response.text || "// Error generating code.";
    } catch (error) {
        console.error("Gemini Error:", error);
        return "// Error: Could not connect to AI service. Ensure API Key is valid.";
    }
};

export const analyzeSentiment = async (newsHeadlines: string[]): Promise<string> => {
     try {
        const client = getClient();
        const prompt = `
        Analyze the sentiment of these financial news headlines:
        ${newsHeadlines.join('\n')}
        
        Return a single string: "BULLISH", "BEARISH", or "NEUTRAL" followed by a very short reasoning (1 sentence).
        `;

        const response = await client.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });

        return response.text || "NEUTRAL";
    } catch (error) {
        return "NEUTRAL (AI Unavailable)";
    }
}
