

export enum Persona {
  USER = 'User',
  ARCHITECT = 'Architect',
  UX_ARCHITECT = 'UX Architect',
  CODER = 'Coder',
  TEST_ENGINEER = 'Test Engineer',
}

export interface Message {
  sender: Persona;
  content: string;
  isCode?: boolean;
  download?: {
    filename: string;
    content: FileTree;
  };
}

export interface ImageFile {
    data: string;
    mimeType: string;
}

export type FileTree = {
  files: Record<string, string>;
};

export interface Task {
  id: string;
  text: string;
  completed: boolean;
}

export interface User {
  email: string;
  // NOTE: In a real-world application, you would never store a plain-text password.
  // This is a simplified model for a mock, frontend-only authentication system.
  password: string;
  isAdmin?: boolean;
}