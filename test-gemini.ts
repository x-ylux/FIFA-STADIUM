import { GoogleGenAI } from "@google/genai";
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
async function run() {
  try {
    const res = await ai.models.generateContent({ model: "gemini-2.5-flash", contents: "Hi" });
    console.log("2.5 SUCCESS:", res.text);
  } catch (e) {
    console.log("2.5 ERROR:", e.message);
  }
}
run();
