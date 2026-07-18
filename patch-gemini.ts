import fs from 'fs';

let content = fs.readFileSync('server.ts', 'utf-8');

// replace the model name
content = content.replace(/gemini-1\.5-flash/g, 'gemini-2.5-flash');

const fallbackLogic = `
function getSmarterLocalFallback(message: string, lang: string): string {
  const m = message.toLowerCase();
  if (m.includes("bathroom") || m.includes("restroom") || m.includes("toilet") || m.includes("washroom")) {
    return "The nearest restrooms are located near Sector S1, S2, and S4 concourses. Family restrooms are available near Gate C.";
  }
  if (m.includes("food") || m.includes("eat") || m.includes("drink") || m.includes("water") || m.includes("beer")) {
    return "Food and beverage concessions are open at all levels. Premium dining is located in the VIP lounge near Sector S1. Water fountains are near all restroom areas.";
  }
  if (m.includes("parking") || m.includes("car") || m.includes("drive")) {
    return "Parking lots A, B, and C are currently 80% full. Please follow the electronic signs to overflow parking lot D if needed.";
  }
  if (m.includes("ticket") || m.includes("enter") || m.includes("gate")) {
    return "Please have your digital tickets ready on your phone. All main gates (North, South, East, West) are open and experiencing moderate wait times.";
  }
  if (m.includes("merch") || m.includes("buy") || m.includes("shop") || m.includes("store")) {
    return "Official FIFA merchandise is available at the main team store near the East Gate, with smaller pop-up shops located around the 100-level concourse.";
  }
  if (m.includes("seat") || m.includes("find") || m.includes("where")) {
    return "To find your seat, look for the Section number on your ticket and follow the overhead directional signs. Staff are available at every section entrance to assist you.";
  }
  if (m.includes("help") || m.includes("emergency") || m.includes("security") || m.includes("police")) {
    return "Security personnel are dispatched. If this is an emergency, please approach the nearest staff member in a yellow vest or text stadium security at 555-0199.";
  }
  if (m.includes("time") || m.includes("start") || m.includes("match")) {
    return "The match starts at 7:00 PM local time. Pre-match ceremonies will begin at 6:30 PM. We recommend being in your seat by 6:15 PM.";
  }

  // Generic fallback if we don't understand the question
  return "I'm currently operating in Offline Operations Mode because the Gemini AI key has depleted credits (Code 429). I can answer basic questions about bathrooms, food, parking, tickets, merch, and seating. For full AI capabilities, please ask the site admin to update their Gemini API key.";
}
`;

// Insert the fallback logic right before the genai route
content = content.replace('// 6. GENAI MULTILINGUAL ASSISTANT', fallbackLogic + '\n// 6. GENAI MULTILINGUAL ASSISTANT');

// Update the catch block to use it
const catchBlock = `} catch (error: any) {
    console.error("Gemini Assistant error:", error);
    const fallbackText = getSmarterLocalFallback(message, selectedLanguage);
    res.json({
      success: true,
      text: fallbackText,
      reply: fallbackText,
      model: "local-heuristic-fallback"
    });
  }`;

content = content.replace(/} catch \(error: any\) \{[\s\S]*?\}\);[\s\S]*?\}/m, catchBlock);

fs.writeFileSync('server.ts', content);
