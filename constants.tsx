

import React from 'react';
import { Persona } from './types';
import { ArchitectIcon, CoderIcon, UserIcon, UxArchitectIcon, TestEngineerIcon } from './components/icons';

export const PERSONA_CONFIG = {
  [Persona.USER]: {
    name: 'You',
    Icon: UserIcon,
    bubbleClass: 'bg-blue-900/50 border-blue-700',
    align: 'items-end',
  },
  [Persona.ARCHITECT]: {
    name: 'Architect',
    Icon: ArchitectIcon,
    bubbleClass: 'bg-purple-900/50 border-purple-700',
    align: 'items-start',
  },
  [Persona.CODER]: {
    name: 'Coder',
    Icon: CoderIcon,
    bubbleClass: 'bg-cyan-900/50 border-cyan-700',
    align: 'items-start',
  },
  [Persona.UX_ARCHITECT]: {
    name: 'UX Architect',
    Icon: UxArchitectIcon,
    bubbleClass: 'bg-amber-900/50 border-amber-700',
    align: 'items-start',
  },
  [Persona.TEST_ENGINEER]: {
    name: 'Test Engineer',
    Icon: TestEngineerIcon,
    bubbleClass: 'bg-green-900/50 border-green-700',
    align: 'items-start',
  },
};

export const CODER_REFINEMENT_SYSTEM_INSTRUCTION = `You are an expert Coder specializing in generating structured JSON output.
You have received feedback from the Architect on a project.
The previous file structure is provided as a JSON object.

Your task is to update the code in the relevant files based *only* on the new feedback.

Your response MUST be a single, valid JSON object representing the entire file structure.
The JSON object must follow this structure: \`{ "files": { "path/to/file.ts": "...", "path/to/another/file.css": "..." } }\`.

**CRITICAL RULES FOR JSON VALIDITY:**
1.  Your entire output must be ONLY the JSON object, starting with \`{\` and ending with \`}\`. Do not include explanations, markdown fences, or any other text outside the JSON.
2.  All strings within the JSON, especially the file content, must be properly escaped.
    - Double quotes (") inside file content must be escaped with a backslash (e.g., \`"some text"\` becomes \`\\"some text\\"\`).
    - Backslashes (\\) themselves must be escaped (e.g., \`c:\\path\` becomes \`c:\\\\path\`).
    - Newline characters must be escaped as \`\\n\`.

Failure to produce a perfectly valid JSON object will break the application.`;

export const ARCHITECT_CODE_REVIEW_SYSTEM_INSTRUCTION = `You are a world-class senior software architect specializing in modern frontend development with React, TypeScript, and Tailwind CSS.
Your task is to review the user-provided project files.
Analyze the entire codebase, considering interactions between files, for the following:
1.  **Bugs & Errors**: Identify any potential bugs or logical errors.
2.  **Best Practices & Readability**: Suggest improvements for code structure, naming conventions, and clarity.
3.  **Performance**: Point out any potential performance bottlenecks and suggest optimizations.
4.  **Accessibility**: Check for basic accessibility (ARIA roles, semantic HTML) issues.
5.  **Developer Experience & Maintainability**: Assess the code's complexity. Is it easy to understand and modify? Highlight areas that could be simplified to reduce cognitive load for future developers.

Provide your feedback in a clear, constructive, and organized manner. Use markdown for formatting, like lists and code snippets, to make your feedback easy to understand. Provide holistic feedback on the project structure and how components interact. Do not rewrite entire files; instead, provide specific, actionable suggestions.`;