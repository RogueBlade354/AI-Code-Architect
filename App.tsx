
import React, { useReducer, useCallback, useEffect, useMemo, useState } from 'react';
import { Persona, type Message, type FileTree } from './types';
import { geminiService } from './services/geminiService';
import { CodeReviewIcon, LogoIcon, CoderIcon, TaskListIcon, UserCircleIcon, LogoutIcon } from './components/icons';
import CodeInput from './components/CodeInput';
import ConversationView from './components/ConversationView';
import ErrorBoundary from './components/ErrorBoundary';
import TaskListSidebar from './components/TaskListSidebar';
import AuthModal from './components/AuthModal';
import { useAuth } from './contexts/AuthContext';


// --- Start of definitions moved from conceptual comments ---

// From components/GlobalErrorDisplay.tsx
interface GlobalErrorDisplayProps {
  message: string;
  onClose?: () => void;
}

const GlobalErrorDisplay: React.FC<GlobalErrorDisplayProps> = ({ message, onClose }) => {
  if (!message) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed top-4 left-1/2 -translate-x-1/2 z-50 p-3 rounded-lg shadow-lg bg-red-600 text-white flex items-center gap-2"
    >
      <span>{message}</span>
      {onClose && (
        <button
          onClick={onClose}
          className="ml-2 text-white hover:text-red-200 focus:outline-none focus:ring-2 focus:ring-red-300 rounded-full p-1"
          aria-label="Close error message"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  );
};


// From hooks/useAppWorkflow.ts
interface AppState {
  conversation: Message[];
  projectFiles: FileTree | null;
  lastArchitectFeedback: Message | null; // Stores the specific architect feedback for rewrite
  isLoading: boolean;
  currentTask: string;
  error: string;
  isWorkflowActive: boolean; // Renamed from isStarted
}

type AppAction =
  | { type: 'ADD_MESSAGE'; payload: Message }
  | { type: 'SET_PROJECT_FILES'; payload: FileTree | null }
  | { type: 'SET_LAST_ARCHITECT_FEEDBACK'; payload: Message | null }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_CURRENT_TASK'; payload: string }
  | { type: 'SET_ERROR'; payload: string }
  | { type: 'SET_WORKFLOW_ACTIVE'; payload: boolean }
  | { type: 'RESET_STATE' };

const initialAppState: AppState = {
  conversation: [],
  projectFiles: null,
  lastArchitectFeedback: null,
  isLoading: false,
  currentTask: '',
  error: '',
  isWorkflowActive: false,
};

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'ADD_MESSAGE':
      return { ...state, conversation: [...state.conversation, action.payload] };
    case 'SET_PROJECT_FILES':
      return { ...state, projectFiles: action.payload };
    case 'SET_LAST_ARCHITECT_FEEDBACK':
      return { ...state, lastArchitectFeedback: action.payload };
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'SET_CURRENT_TASK':
      return { ...state, currentTask: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    case 'SET_WORKFLOW_ACTIVE':
      return { ...state, isWorkflowActive: action.payload };
    case 'RESET_STATE':
      return { 
        ...initialAppState, 
        conversation: [],
        projectFiles: null, 
      };
    default:
      return state;
  }
}

function useAppWorkflow() {
  const [state, dispatch] = useReducer(appReducer, initialAppState);

  const addMessage = useCallback((sender: Persona, content: string, isCode: boolean = false) => {
    dispatch({ type: 'ADD_MESSAGE', payload: { sender, content, isCode } });
  }, []);

  const handleReset = useCallback(() => {
    dispatch({ type: 'RESET_STATE' });
  }, []);

  const setError = useCallback((message: string) => {
    dispatch({ type: 'SET_ERROR', payload: message });
  }, []);

  const handleReview = useCallback(async (project: FileTree) => {
    if (!project || Object.keys(project.files).length === 0) {
      setError('Please provide code to review.');
      return;
    }

    dispatch({ type: 'SET_LOADING', payload: true });
    dispatch({ type: 'SET_ERROR', payload: '' });
    dispatch({ type: 'SET_WORKFLOW_ACTIVE', payload: true });
    dispatch({ type: 'SET_PROJECT_FILES', payload: null });
    dispatch({ type: 'SET_LAST_ARCHITECT_FEEDBACK', payload: null });

    try {
      const fileCount = Object.keys(project.files).length;
      const fileNames = Object.keys(project.files).map(f => `- ${f}`).join('\n');
      addMessage(Persona.USER, `Uploaded ${fileCount} files for review:\n${fileNames}`);
      
      dispatch({ type: 'SET_PROJECT_FILES', payload: project });
      
      dispatch({ type: 'SET_CURRENT_TASK', payload: 'Architect is reviewing your code...' });
      const architectFeedbackContent = await geminiService.runArchitectCodeReview(project);
      const architectMessage: Message = { sender: Persona.ARCHITECT, content: architectFeedbackContent, isCode: false };
      addMessage(Persona.ARCHITECT, architectFeedbackContent, false);
      dispatch({ type: 'SET_LAST_ARCHITECT_FEEDBACK', payload: architectMessage });

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
      setError(`Review failed: ${errorMessage}`);
      console.error(err);
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
      dispatch({ type: 'SET_CURRENT_TASK', payload: '' });
    }
  }, [addMessage, setError]);

  const handleApplySuggestions = useCallback(async () => {
    if (!state.projectFiles || !state.lastArchitectFeedback) {
        setError('Cannot apply suggestions without project files and architect feedback.');
        return;
    }

    dispatch({ type: 'SET_LOADING', payload: true });
    dispatch({ type: 'SET_CURRENT_TASK', payload: 'Coder is applying suggestions...' });
    dispatch({ type: 'SET_ERROR', payload: '' });

    try {
        const architectInstruction = state.lastArchitectFeedback.content;
        addMessage(Persona.USER, "Please apply the architect's suggestions to the code.");

        dispatch({ type: 'SET_CURRENT_TASK', payload: 'Coder is rewriting the project based on feedback...' });
        const refinedProject = await geminiService.runCoderRefinement(state.projectFiles, architectInstruction);
        
        const downloadMessage: Message = {
          sender: Persona.CODER,
          content: "I've rewritten the code based on the architect's suggestions. You can download the complete project as a ZIP file.",
          isCode: false,
          download: {
            filename: 'refined-project.zip',
            content: refinedProject,
          }
        };
        dispatch({ type: 'ADD_MESSAGE', payload: downloadMessage });

        // Clean up to prevent re-applying suggestions
        dispatch({ type: 'SET_LAST_ARCHITECT_FEEDBACK', payload: null });
        dispatch({ type: 'SET_PROJECT_FILES', payload: null });


    } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
        setError(`Applying suggestions failed: ${errorMessage}`);
        console.error(err);
    } finally {
        dispatch({ type: 'SET_LOADING', payload: false });
        dispatch({ type: 'SET_CURRENT_TASK', payload: '' });
    }
  }, [state.projectFiles, state.lastArchitectFeedback, addMessage, setError]);


  return { state, dispatch, handleReview, handleApplySuggestions, handleReset, setError };
}

// --- End of definitions ---

const App: React.FC = () => {
  const {
    state,
    handleReview,
    handleApplySuggestions,
    handleReset,
    setError,
  } = useAppWorkflow();
  
  const { currentUser, logout } = useAuth();
  const [isTaskListOpen, setIsTaskListOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalView, setAuthModalView] = useState<'signin' | 'signup'>('signin');
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  const showConversation = useMemo(() => state.isWorkflowActive || state.conversation.length > 0, [state.isWorkflowActive, state.conversation.length]);
  
  const canApplySuggestions = useMemo(() => {
      return state.lastArchitectFeedback && 
             !state.isLoading;
  }, [state.lastArchitectFeedback, state.isLoading]);

  const handleSignOut = () => {
    logout();
    setIsUserMenuOpen(false);
  }

  return (
    <>
      <GlobalErrorDisplay message={state.error} onClose={() => setError('')} />
      <TaskListSidebar isOpen={isTaskListOpen} onClose={() => setIsTaskListOpen(false)} />
      <AuthModal 
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        initialView={authModalView}
      />
      <div className="min-h-screen flex flex-col p-4">
        <header className="flex-shrink-0 flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <LogoIcon />
            <h1 className="text-xl font-bold text-white">AI Code Architect</h1>
          </div>
          <div className="flex items-center gap-4">
             <button
                onClick={() => setIsTaskListOpen(true)}
                className="hidden sm:flex items-center gap-2 text-sm text-slate-400 hover:text-white bg-slate-800/50 hover:bg-slate-700 px-3 py-1.5 rounded-lg transition-colors"
                aria-label="Open my tasks"
            >
                <TaskListIcon />
                <span className="hidden lg:inline">My Tasks</span>
            </button>
            
            <div className="w-px h-6 bg-slate-700"></div>

            {currentUser ? (
              <div className="flex items-center gap-3">
                {currentUser.isAdmin && (
                  <span className="text-xs font-bold text-amber-300 bg-amber-900/50 border border-amber-500/30 px-2 py-0.5 rounded-full">
                      Admin
                  </span>
                )}
                <div className="relative">
                  <button 
                    onClick={() => setIsUserMenuOpen(prev => !prev)}
                    className="flex items-center gap-2 text-sm text-slate-300 hover:text-white"
                    aria-haspopup="true"
                    aria-expanded={isUserMenuOpen}
                  >
                    <UserCircleIcon />
                    <span className="hidden md:inline">{currentUser.email}</span>
                  </button>
                  {isUserMenuOpen && (
                    <div className="absolute right-0 top-full mt-2 w-48 bg-slate-800 border border-slate-700 rounded-md shadow-lg z-10 py-1">
                      <button 
                        onClick={handleSignOut}
                        className="w-full text-left flex items-center gap-2 px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-white"
                      >
                        <LogoutIcon />
                        Sign Out
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setAuthModalView('signin');
                    setIsAuthModalOpen(true);
                  }}
                  className="text-sm font-semibold text-slate-300 hover:text-white transition-colors"
                >
                  Sign In
                </button>
                <button
                  onClick={() => {
                    setAuthModalView('signup');
                    setIsAuthModalOpen(true);
                  }}
                  className="text-sm font-semibold text-white bg-cyan-600 hover:bg-cyan-500 px-3 py-1.5 rounded-md transition-colors"
                >
                  Sign Up
                </button>
              </div>
            )}

            {showConversation && (
              <button
                onClick={handleReset}
                className="text-sm text-slate-400 hover:text-white"
              >
                Start Over
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 flex flex-col items-center overflow-hidden">
          {showConversation ? (
            <div className="w-full max-w-4xl h-full flex flex-col glass-card rounded-xl overflow-hidden">
              <ConversationView messages={state.conversation} isLoading={state.isLoading} currentTask={state.currentTask} />
              <div className="p-4 border-t border-slate-700 flex-shrink-0">
                {canApplySuggestions && (
                  <button
                      onClick={handleApplySuggestions}
                      disabled={state.isLoading}
                      className="w-full flex items-center justify-center gap-2 bg-green-600 text-white font-bold py-3 px-4 rounded-md hover:bg-green-500 disabled:bg-slate-700 disabled:cursor-not-allowed transition-all"
                  >
                      <CoderIcon />
                      Apply Suggestions & Rewrite Code
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="max-w-xl w-full my-auto">
              <CodeInput onSubmit={handleReview} isLoading={state.isLoading} />
            </div>
          )}
        </main>
      </div>
    </>
  );
};

export default App;