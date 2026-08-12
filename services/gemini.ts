import { GoogleGenerativeAI } from "@google/generative-ai";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-1.5-flash";

export interface OptimizeResumeInput {
  currentLatex: string;
  jobDescription: string;
  pageLimit: string; // '1', '2', '3'
  customPrompt?: string;
}

export interface OptimizeResumeResponse {
  updated_latex: string;
  added_items: string[];
  removed_items: string[];
  modified_sections: string[];
  summary: string;
}

export async function optimizeResumeWithGemini(
  input: OptimizeResumeInput
): Promise<OptimizeResumeResponse> {
  if (!GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY environment variable is not configured.");
  }

  const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: GEMINI_MODEL });

  // System Instructions
  const systemInstruction = `You are a professional ATS (Applicant Tracking System) resume optimizer and LaTeX expert.
Your goal is to optimize a candidate's resume LaTeX code for a target Job Description (JD).

Core Rules:
1. OPTIMIZE FOR ATS: Focus on increasing keyword match relevance with the Job Description. Integrate target tools, technologies, and action verbs from the JD naturally.
2. BE TRUTHFUL: Do not invent credentials, work experience, graduation dates, or job titles. Only align skill descriptions and accomplishments within the context of the user's existing roles.
3. PRESERVE LAYOUT EXACTLY: Keep the entire document structure, margins, geometry settings, packages, custom macros, and table columns exactly as-is. Make content-only edits.
4. NO INSERTING EXTRA SPACING:
   - Do NOT add or modify any \\vspace{...}, \\hspace{...}, \\vfill, \\newpage, \\pagebreak, \\parskip, or unnecessary \\\\ linebreaks.
   - Keep vertical and horizontal spacings identical to the original document. Do NOT introduce empty blank paragraphs or blank lines.
5. STRICT PAGE BUDGET BUDGETING (Budget of ${input.pageLimit} page(s)):
   - The optimized resume must fit completely within the requested page limit of ${input.pageLimit} page(s).
   - To prevent page overflow, keep the total line count of edited bullet points equal to or shorter than the original text.
   - If you add target terms, condense and prune wordy descriptors in the same sentence to maintain a stable or smaller page footprint. Never expand the length of sections!
6. NO MARKDOWN IN JSON:
   - The "updated_latex" JSON field must contain only raw, clean, compilable LaTeX code.
   - Do NOT enclose the LaTeX code inside Markdown code blocks (e.g. \`\`\`latex or \`\`\`) within the JSON string.
7. SYNTAX SAFETY: Ensure all LaTeX syntax remains fully intact. Never leave brackets or braces unclosed (e.g. { or } must match perfectly) and avoid corrupting escape sequences.`;

  // Construct prompts
  const userPrompt = `
Here is the current LaTeX Resume:
---
${input.currentLatex}
---

Here is the Target Job Description (JD):
---
${input.jobDescription}
---

Requested Page Limit: ${input.pageLimit} page(s)
${input.customPrompt ? `Custom Instruction Override: "${input.customPrompt}"` : "Default Instruction: Standard ATS keyword and project optimization."}

Perform the optimization and return the response in strict JSON format containing:
1. "updated_latex": The full, modified LaTeX source code. Make sure it is fully compilable, valid LaTeX without any Markdown enclosing code blocks (do not put \`\`\`latex inside the JSON string).
2. "added_items": A list of key terms, technical skills, or keywords you added (e.g. ["Docker", "MLOps", "LangChain"]).
3. "removed_items": A list of old terms or skills that were pruned to save space or improve relevance (e.g. ["C Programming", "Flask"]).
4. "modified_sections": A list of sections modified (e.g. ["Experience - Software Engineer", "Skills Section"]).
5. "summary": A brief explanation of the optimization logic and rationale.
`;

  // We enforce response JSON schema to guarantee correct parsing
  const responseSchema = {
    type: "object" as any,
    properties: {
      updated_latex: {
        type: "string" as any,
        description: "The full, optimized, fully-compilable LaTeX code. Ensure no markdown formatting or backticks reside within the string.",
      },
      added_items: {
        type: "array" as any,
        items: { type: "string" as any },
        description: "List of keywords, tools, or items newly added to the resume.",
      },
      removed_items: {
        type: "array" as any,
        items: { type: "string" as any },
        description: "List of keywords, tools, or items removed from the resume.",
      },
      modified_sections: {
        type: "array" as any,
        items: { type: "string" as any },
        description: "Summary list of bullet points or sections modified.",
      },
      summary: {
        type: "string" as any,
        description: "A concise description explaining what changes were made and why.",
      },
    },
    required: ["updated_latex", "added_items", "removed_items", "modified_sections", "summary"],
  };

  const response = await model.generateContent({
    contents: [{ role: "user", parts: [{ text: userPrompt }] }],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: responseSchema,
      temperature: 0.2, // Low temperature for high precision structure and styling
    },
    systemInstruction: systemInstruction,
  });

  const responseText = response.response.text();
  
  try {
    const result: OptimizeResumeResponse = JSON.parse(responseText);
    return result;
  } catch (error) {
    console.error("Failed to parse JSON response from Gemini:", responseText);
    throw new Error("Gemini returned invalid JSON output. Please try again.");
  }
}
