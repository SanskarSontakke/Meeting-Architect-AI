
import { GoogleGenAI, Type } from "@google/genai";
import { MeetingAgenda, Stakeholder } from "../types";

// Helper to initialize the client
const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API_KEY environment variable is missing");
  }
  return new GoogleGenAI({ apiKey });
};

// Generate Meeting Agenda
export const generateMeetingAgenda = async (fileContent: string): Promise<MeetingAgenda> => {
  const ai = getClient();
  
  const prompt = `
    Analyze the following document content and structure a detailed meeting agenda.
    The output must be a valid JSON object.
    
    Document Content:
    ${fileContent.substring(0, 30000)} 
    
    (Note: Content truncated if too long, focus on the available text).
  `;

  // Define the schema for structured output
  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING, description: "A concise and professional title for the meeting." },
      overview: { type: Type.STRING, description: "A brief 1-2 sentence goal or overview of the meeting." },
      stakeholders: { 
        type: Type.ARRAY, 
        items: { 
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING, description: "Name of the stakeholder" },
            role: { type: Type.STRING, description: "Job title or official role (e.g. 'Project Manager', 'CFO')" },
            notes: { type: Type.STRING, description: "Brief 1-sentence note about their specific responsibility in this meeting." },
            email: { type: Type.STRING, description: "Email address if mentioned in doc, otherwise empty string." }
          },
          required: ["name", "role", "notes"]
        },
        description: "List of key people involved based on the doc." 
      },
      items: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            time: { type: Type.STRING, description: "Start time (e.g., '10:00 AM') or relative time (e.g., '00:00')" },
            duration: { type: Type.STRING, description: "Duration (e.g., '15 min')" },
            topic: { type: Type.STRING, description: "Main topic header" },
            description: { type: Type.STRING, description: "Details about what will be discussed" },
            speaker: { type: Type.STRING, description: "Suggested speaker or lead for this item" },
          },
          required: ["time", "duration", "topic", "description", "speaker"]
        }
      },
      notes: { type: Type.STRING, description: "Initial empty notes field" }
    },
    required: ["title", "stakeholders", "items", "overview"]
  };

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        systemInstruction: "You are an expert project manager and executive assistant. Your goal is to extract actionable meeting plans from unstructured documents.",
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from Gemini");
    
    const parsed = JSON.parse(text) as MeetingAgenda;
    
    // Post-process to ensure IDs and dependencies structure exist
    parsed.items = parsed.items.map((item, idx) => ({
      ...item,
      id: `item-${Date.now()}-${idx}`,
      dependencies: [],
      completed: false
    }));
    
    // Ensure notes field exists
    if (!parsed.notes) parsed.notes = "";

    return parsed;
  } catch (error) {
    console.error("Gemini Agenda Error:", error);
    throw error;
  }
};

// Suggest Roles for Stakeholders
export const suggestStakeholderRoles = async (
  stakeholders: Stakeholder[], 
  context: string
): Promise<Stakeholder[]> => {
  const ai = getClient();
  
  const names = stakeholders.map(s => s.name).join(", ");
  
  const prompt = `
    Based on the document context provided below, suggest a professional Job Title (role) and a brief context note for each of the following stakeholders.
    
    Stakeholders: ${names}
    
    Document Context:
    ${context.substring(0, 20000)}
  `;

  const responseSchema = {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING },
        role: { type: Type.STRING, description: "Suggested Job Title or Role." },
        notes: { type: Type.STRING, description: "Brief context on why they are needed." }
      },
      required: ["name", "role", "notes"]
    }
  };

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        systemInstruction: "You are an expert meeting facilitator. Keep roles concise and action-oriented.",
      }
    });

    const text = response.text;
    if (!text) return stakeholders; // Fallback

    const suggestions = JSON.parse(text) as {name: string, role: string, notes: string}[];
    
    // Merge suggestions with existing stakeholders to preserve order/integrity
    return stakeholders.map(s => {
      const suggestion = suggestions.find(sugg => sugg.name.toLowerCase() === s.name.toLowerCase());
      return suggestion ? { ...s, role: suggestion.role, notes: suggestion.notes } : s;
    });

  } catch (error) {
    console.error("Gemini Role Suggestion Error:", error);
    return stakeholders;
  }
};

// Suggest Topic for Agenda Item
export const suggestAgendaItemTopic = async (
  currentTopic: string,
  currentDescription: string,
  context: string
): Promise<string> => {
  const ai = getClient();

  const prompt = `
    Based on the document context and the agenda item description below, suggest a concise, professional, and action-oriented topic header for this meeting agenda item.
    The current topic is "${currentTopic}".
    The description is: "${currentDescription}".

    Document Context:
    ${context.substring(0, 10000)}

    Return ONLY the suggested topic string as plain text. Do not use quotes or markdown.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "text/plain",
      }
    });

    return response.text?.trim() || currentTopic;
  } catch (error) {
    console.error("Gemini Topic Suggestion Error:", error);
    return currentTopic;
  }
};

// Chat Functionality
export const generateChatResponse = async (
  history: { role: string; parts: { text: string }[] }[],
  currentMessage: string,
  context?: string
): Promise<string> => {
  const ai = getClient();
  const model = "gemini-2.5-flash"; // Switch to flash for faster chat

  let systemInstruction = "You are a helpful AI assistant embedded in a meeting planning application. Answer questions concisely.";
  
  if (context) {
    systemInstruction += `\n\nUser has the following document context loaded:\n${context.substring(0, 10000)}...`;
  }

  const chat = ai.chats.create({
    model,
    config: {
      systemInstruction,
    },
    history: history, // Pass previous chat history
  });

  const result = await chat.sendMessage({ message: currentMessage });
  return result.text || "I'm sorry, I couldn't generate a response.";
};
