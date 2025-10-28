


import { GoogleGenAI, type Part, type GenerateContentParameters, type GenerateContentResponse } from "@google/genai";
import { 
  CODER_REFINEMENT_SYSTEM_INSTRUCTION,
  ARCHITECT_CODE_REVIEW_SYSTEM_INSTRUCTION,
} from '../constants';
import { type FileTree } from "../types";

const API_KEY = process.env.API_KEY;
if (!API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

/**
 * Calls the Gemini API with a retry mechanism for rate limiting errors.
 * @param params - The parameters for the generateContent call.
 * @returns The response from the Gemini API.
 */
const callGeminiWithRetry = async (params: GenerateContentParameters): Promise<GenerateContentResponse> => {
  const MAX_RETRIES = 3;
  let attempt = 0;
  let delay = 1000; // start with 1 second

  while (attempt < MAX_RETRIES) {
    try {
      const response = await ai.models.generateContent(params);
      return response;
    } catch (error) {
      if (error instanceof Error && (error.message.includes('429') || /resource.*?exhausted/i.test(error.message))) {
        attempt++;
        if (attempt >= MAX_RETRIES) {
          console.error("Gemini API call failed after multiple retries due to rate limiting.", error);
          throw new Error("The AI model is currently overloaded. Please try again in a few moments.");
        }
        console.warn(`Rate limit hit. Retrying in ${delay}ms... (Attempt ${attempt}/${MAX_RETRIES})`);
        await new Promise(resolve => setTimeout(resolve, delay));
        delay *= 2; // Exponential backoff
      } else {
        console.error("Gemini API call failed with a non-retriable error:", error);
        throw error; // Re-throw non-rate-limit errors
      }
    }
  }
  // This should not be reachable if the logic is correct, but it satisfies TypeScript's need for a return path.
  throw new Error("Gemini API call failed unexpectedly after all retries.");
};


const callGemini = async (systemInstruction: string, promptParts: Part[]): Promise<string> => {
  try {
    const response = await callGeminiWithRetry({
      model: 'gemini-2.5-flash',
      contents: { role: 'user', parts: promptParts },
      config: { 
        systemInstruction,
        temperature: 0.2,
      },
    });
    return response.text;
  } catch (error) {
    console.error("Gemini API call failed:", error);
    throw new Error(error instanceof Error ? error.message : "Failed to get a response from the AI model.");
  }
};

const callCoderGemini = async (systemInstruction: string, promptParts: Part[]): Promise<FileTree> => {
  let jsonString: string = '';
  try {
    const response = await callGeminiWithRetry({
      model: 'gemini-2.5-flash',
      contents: { role: 'user', parts: promptParts },
      config: {
        systemInstruction,
        temperature: 0.1,
        responseMimeType: "application/json",
      },
    });
    const jsonText = response.text.trim();
    
    // The model can sometimes surround the JSON with markdown or other text.
    // We'll find the main JSON object within the response.
    const firstBrace = jsonText.indexOf('{');
    const lastBrace = jsonText.lastIndexOf('}');

    if (firstBrace === -1 || lastBrace === -1 || lastBrace < firstBrace) {
      console.error("Invalid JSON response format from Coder AI:", jsonText);
      throw new Error("AI Coder returned an invalid format. Could not find a JSON object.");
    }

    jsonString = jsonText.substring(firstBrace, lastBrace + 1);
    
    const parsed = JSON.parse(jsonString);
    
    if (!parsed.files || typeof parsed.files !== 'object') {
        throw new Error("AI response did not contain a 'files' object.");
    }
    return parsed as FileTree;
  } catch (error) {
    console.error("Gemini API call for coder failed:", error);
    if (error instanceof SyntaxError) {
        console.error("Attempted to parse the following string:", jsonString);
    }
    throw new Error(error instanceof Error ? error.message : "Failed to get a valid JSON response from the AI Coder model.");
  }
};

const runCoderRefinement = (previousProject: FileTree, architectFeedback: string): Promise<FileTree> => {
    const projectString = JSON.stringify(previousProject, null, 2);
    const prompt = `
    Here is my previous project structure:
    \`\`\`json
    ${projectString}
    \`\`\`
    Here is the Architect's instruction based on user feedback: "${architectFeedback}"

    Please update the code in the relevant files based on the instruction. Provide the full, updated JSON object.
    `;
    return callCoderGemini(CODER_REFINEMENT_SYSTEM_INSTRUCTION, [{text: prompt}]);
};

const runArchitectCodeReview = (project: FileTree): Promise<string> => {
  const projectFilesString = Object.entries(project.files)
    .map(([path, content]) => `--- FILE: ${path} ---\n\n\`\`\`\n${content}\n\`\`\``)
    .join('\n\n');
  const prompt = `Please review the following project files:\n\n${projectFilesString}`;
  return callGemini(ARCHITECT_CODE_REVIEW_SYSTEM_INSTRUCTION, [{ text: prompt }]);
};


export const geminiService = {
  runCoderRefinement,
  runArchitectCodeReview,
};
