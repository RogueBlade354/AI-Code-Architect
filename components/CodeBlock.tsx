import React, { useState, useEffect, useRef, useMemo } from 'react';
import { CopyIcon, CheckIcon, FormatIcon, SpinnerIcon, UndoIcon, RedoIcon } from './icons';

// Add type declarations for Prism and Prettier, which are loaded from a script tag.
declare global {
  interface Window {
    Prism: any;
    prettier: any;
    prettierPlugins: any;
  }
}

interface CodeBlockProps {
    code: string;
    fileName?: string;
    disableHeader?: boolean;
    isEditable?: boolean;
    onCodeChange?: (newCode: string) => void;
}

const getLanguage = (fileName?: string): string => {
    if (!fileName) return 'tsx';
    const extension = fileName.split('.').pop()?.toLowerCase();
    switch (extension) {
        case 'js': return 'javascript';
        case 'jsx': return 'jsx';
        case 'ts': return 'typescript';
        case 'tsx': return 'tsx';
        case 'html': return 'markup';
        case 'css': return 'css';
        case 'json': return 'json';
        case 'md': return 'markdown';
        default: return 'clike';
    }
};

const ChevronIcon: React.FC<{ open: boolean }> = ({ open }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-slate-600 group-hover:text-slate-400 transition-transform duration-200" style={{ transform: open ? 'rotate(90deg)' : 'rotate(0deg)' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
    </svg>
);

/**
 * Parses code to find foldable regions based on curly braces.
 * @param code The code string to parse.
 * @returns A Map where keys are starting line numbers and values are ending line numbers.
 */
const findFoldableRanges = (code: string): Map<number, number> => {
    const ranges = new Map<number, number>();
    const stack: number[] = [];
    const lines = code.split('\n');

    lines.forEach((line, index) => {
        const lineNum = index + 1;
        const openBraces = (line.match(/{/g) || []).length;
        const closeBraces = (line.match(/}/g) || []).length;

        for (let i = 0; i < openBraces; i++) {
            stack.push(lineNum);
        }

        for (let i = 0; i < closeBraces; i++) {
            const startLine = stack.pop();
            if (startLine !== undefined) {
                const endLine = lineNum;
                // Only consider blocks that span more than 2 lines to be usefully foldable.
                if (endLine > startLine && (endLine - startLine) > 1) {
                    if (!ranges.has(startLine)) {
                       ranges.set(startLine, endLine);
                    }
                }
            }
        }
    });
    return ranges;
};


export const CodeBlock: React.FC<CodeBlockProps> = ({ code, fileName, disableHeader = false, isEditable = false, onCodeChange }) => {
    const [copied, setCopied] = useState(false);
    const [localCode, setLocalCode] = useState(code);
    const [history, setHistory] = useState<string[]>([code]);
    const [historyIndex, setHistoryIndex] = useState(0);
    const isNavigatingHistory = useRef(false);
    const [foldedLines, setFoldedLines] = useState(new Set<number>());
    const [isFormatting, setIsFormatting] = useState(false);
    const [formatError, setFormatError] = useState('');

    const codeEl = useRef<HTMLElement>(null);
    const preEl = useRef<HTMLPreElement>(null);
    const textareaEl = useRef<HTMLTextAreaElement>(null);

    const language = getLanguage(fileName);
    const foldableRanges = useMemo(() => findFoldableRanges(localCode), [localCode]);
    const onCodeChangeRef = useRef(onCodeChange);
    onCodeChangeRef.current = onCodeChange;

    useEffect(() => {
        // This effect syncs the component with external changes to the 'code' prop.
        // An external change happens when the AI rewrites the code, for instance.
        // We compare with the last known state in our history to avoid resetting
        // on a simple re-render caused by our own debounced update.
        if (code !== history[historyIndex]) {
            setLocalCode(code);
            setHistory([code]);
            setHistoryIndex(0);
        }
    }, [code]);

    // Debounced effect for history and parent update
    useEffect(() => {
        if (!isEditable || isNavigatingHistory.current) return;

        const handler = setTimeout(() => {
            if (localCode !== history[historyIndex]) {
                const newHistory = history.slice(0, historyIndex + 1);
                newHistory.push(localCode);
                setHistory(newHistory);
                setHistoryIndex(newHistory.length - 1);
                onCodeChangeRef.current?.(localCode);
            }
        }, 500);

        return () => clearTimeout(handler);
    }, [localCode, isEditable, history, historyIndex]);

    const toggleFold = (lineNumber: number) => {
        setFoldedLines(prev => {
            const newSet = new Set(prev);
            if (newSet.has(lineNumber)) {
                newSet.delete(lineNumber);
            } else {
                newSet.add(lineNumber);
            }
            return newSet;
        });
    };

    // Process code for display, handling folded sections
    const { displayCode, displayLineNumbers } = useMemo(() => {
        const originalLines = localCode.split('\n');
        if (foldedLines.size === 0) {
            return { 
                displayCode: localCode, 
                displayLineNumbers: Array.from({ length: originalLines.length }, (_, i) => ({ num: i + 1, originalNum: i+1 }))
            };
        }

        const newDisplayLines: string[] = [];
        const newDisplayLineNumbers: {num: number | string, originalNum: number}[] = [];
        let isInsideFold = false;
        let foldEndLine = -1;

        for (let i = 0; i < originalLines.length; i++) {
            const currentLineNumber = i + 1;

            if (isInsideFold) {
                if (currentLineNumber > foldEndLine) {
                    isInsideFold = false;
                } else {
                    continue; // Skip lines within a folded region
                }
            }
            
            if (foldedLines.has(currentLineNumber) && foldableRanges.has(currentLineNumber)) {
                isInsideFold = true;
                foldEndLine = foldableRanges.get(currentLineNumber)!;
                const lineContent = originalLines[i];
                const indentation = lineContent.match(/^\s*/)?.[0] || '';
                newDisplayLines.push(lineContent);
                newDisplayLineNumbers.push({ num: currentLineNumber, originalNum: currentLineNumber });
                newDisplayLines.push(indentation + '  ...');
                newDisplayLineNumbers.push({ num: '...', originalNum: -1 }); // Placeholder
            } else {
                newDisplayLines.push(originalLines[i]);
                newDisplayLineNumbers.push({ num: currentLineNumber, originalNum: currentLineNumber });
            }
        }
        return { displayCode: newDisplayLines.join('\n'), displayLineNumbers: newDisplayLineNumbers };
    }, [localCode, foldedLines, foldableRanges]);


    // Effect for syntax highlighting
    useEffect(() => {
        if (codeEl.current && window.Prism) {
            // Dynamically set the language class before highlighting
            codeEl.current.className = `language-${language}`;
            // Directly manipulate textContent for reliable updates before highlighting
            codeEl.current.textContent = displayCode + '\n';
            window.Prism.highlightElement(codeEl.current);
        }
    }, [displayCode, language]);


    const handleCopy = () => {
        navigator.clipboard.writeText(localCode).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };

    const handleFormat = async () => {
        if (!window.prettier || !window.prettierPlugins) {
          setFormatError("Prettier is not available.");
          setTimeout(() => setFormatError(''), 3000);
          return;
        }
        
        setIsFormatting(true);
        setFormatError('');

        try {
            const parserMap: { [key: string]: string } = {
                'javascript': 'babel-ts', 'jsx': 'babel-ts', 'typescript': 'babel-ts',
                'tsx': 'babel-ts', 'json': 'json', 'html': 'html',
                'markup': 'html', 'css': 'css', 'markdown': 'markdown',
            };
            const parser = parserMap[language] || 'babel-ts';

            const plugins = [
              window.prettierPlugins.babel, window.prettierPlugins.html,
              window.prettierPlugins.postcss, window.prettierPlugins.typescript,
            ];

            const formattedCode = await window.prettier.format(localCode, {
                parser, plugins, semi: true, singleQuote: true,
                trailingComma: 'es5', printWidth: 80, tabWidth: 2,
            });

            isNavigatingHistory.current = true;
            const newHistory = history.slice(0, historyIndex + 1);
            newHistory.push(formattedCode);

            setLocalCode(formattedCode);
            setHistory(newHistory);
            setHistoryIndex(newHistory.length - 1);
            onCodeChangeRef.current?.(formattedCode);

            requestAnimationFrame(() => { isNavigatingHistory.current = false; });
        } catch (error) {
            console.error("Error formatting code:", error);
            setFormatError(error instanceof Error ? error.message : 'Formatting failed.');
            setTimeout(() => setFormatError(''), 5000);
        } finally {
            setIsFormatting(false);
        }
    };

    const handleUndo = () => {
        if (historyIndex > 0) {
            isNavigatingHistory.current = true;
            const newIndex = historyIndex - 1;
            const newCode = history[newIndex];
            setLocalCode(newCode);
            setHistoryIndex(newIndex);
            onCodeChangeRef.current?.(newCode);
            requestAnimationFrame(() => { isNavigatingHistory.current = false; });
        }
    };

    const handleRedo = () => {
        if (historyIndex < history.length - 1) {
            isNavigatingHistory.current = true;
            const newIndex = historyIndex + 1;
            const newCode = history[newIndex];
            setLocalCode(newCode);
            setHistoryIndex(newIndex);
            onCodeChangeRef.current?.(newCode);
            requestAnimationFrame(() => { isNavigatingHistory.current = false; });
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
        const isUndo = (isMac ? e.metaKey : e.ctrlKey) && e.key === 'z' && !e.shiftKey;
        const isRedo = (isMac ? e.metaKey : e.ctrlKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey));

        if (isUndo) {
            e.preventDefault();
            handleUndo();
        } else if (isRedo) {
            e.preventDefault();
            handleRedo();
        }
    };
    
    const syncScroll = (e: React.UIEvent<HTMLTextAreaElement | HTMLPreElement>) => {
        const target = e.currentTarget;
        const elements = [preEl.current, textareaEl.current];
        for (const el of elements) {
            if (el && (el.scrollTop !== target.scrollTop || el.scrollLeft !== target.scrollLeft)) {
                el.scrollTop = target.scrollTop;
                el.scrollLeft = target.scrollLeft;
            }
        }
    };
    
    const editorClasses = "py-4 pr-4 m-0 font-mono text-sm leading-6 whitespace-pre break-words";

    return (
        <div className="bg-slate-900 rounded-lg font-mono h-full flex flex-col relative text-sm">
            {!disableHeader && (
                 <div className="flex items-center justify-between px-4 py-2 bg-slate-800/50 h-10 border-b border-slate-700 flex-shrink-0">
                    <span className="text-xs text-slate-400 truncate">{fileName || 'Code'}</span>
                    <div className="flex items-center gap-2">
                        {isEditable && (
                            <>
                                <div className="flex items-center gap-1">
                                    <button
                                        onClick={handleUndo}
                                        disabled={historyIndex <= 0}
                                        className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-600 disabled:text-slate-600 disabled:bg-transparent disabled:cursor-not-allowed transition-colors"
                                        aria-label="Undo change"
                                        title="Undo (Ctrl+Z)"
                                    >
                                        <UndoIcon />
                                    </button>
                                    <button
                                        onClick={handleRedo}
                                        disabled={historyIndex >= history.length - 1}
                                        className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-600 disabled:text-slate-600 disabled:bg-transparent disabled:cursor-not-allowed transition-colors"
                                        aria-label="Redo change"
                                        title="Redo (Ctrl+Y)"
                                    >
                                        <RedoIcon />
                                    </button>
                                </div>
                                <div className="w-px h-4 bg-slate-700" />
                            </>
                        )}
                        {isEditable && (
                             <button 
                                onClick={handleFormat} 
                                disabled={isFormatting}
                                className={`flex items-center gap-1.5 text-xs px-2 py-1 rounded-md transition-colors ${
                                    isFormatting
                                    ? 'bg-slate-600 text-slate-400'
                                    : 'bg-slate-700/50 text-slate-400 hover:text-white hover:bg-slate-600'
                                }`}
                                aria-label={isFormatting ? "Formatting code" : "Format code"}
                            >
                                {isFormatting ? <SpinnerIcon /> : <FormatIcon />}
                                {isFormatting ? 'Formatting' : 'Format'}
                            </button>
                        )}
                        <button 
                            onClick={handleCopy} 
                            className={`flex items-center gap-1.5 text-xs px-2 py-1 rounded-md transition-colors ${
                                copied 
                                ? 'bg-green-600/30 text-green-300' 
                                : 'bg-slate-700/50 text-slate-400 hover:text-white hover:bg-slate-600'
                            }`}
                            aria-label={copied ? "Copied code" : "Copy code"}
                        >
                            {copied ? <CheckIcon /> : <CopyIcon />}
                            {copied ? 'Copied' : 'Copy'}
                        </button>
                    </div>
                </div>
            )}
            
            <div className="flex-1 overflow-hidden flex">
                <div 
                    className="py-4 pl-4 pr-3 text-right text-slate-500 select-none sticky left-0 bg-slate-900 leading-6" 
                    aria-hidden="true"
                >
                    {displayLineNumbers.map((line, i) => {
                         if (line.num === '...') {
                            return <div key={`${line.originalNum}-${i}`} className="h-6 text-slate-600">...</div>
                         }
                         const isFoldable = foldableRanges.has(line.originalNum);
                         const isFolded = foldedLines.has(line.originalNum);
                         return (
                            <div key={`${line.originalNum}-${i}`} className="flex items-center justify-end h-6">
                               {isFoldable ? (
                                   <button
                                        onClick={() => toggleFold(line.originalNum)}
                                        className="group flex items-center text-slate-500 hover:text-slate-300 transition-colors"
                                        aria-label={`Line ${line.originalNum}, ${isFolded ? 'unfold' : 'fold'} code block`}
                                    >
                                       <ChevronIcon open={!isFolded} />
                                       <span className="ml-1 tabular-nums">{line.num}</span>
                                   </button>
                               ) : (
                                   <>
                                     <span className="w-3"></span> {/* Spacer for alignment, same width as ChevronIcon */}
                                     <span className="ml-1 tabular-nums">{line.num}</span>
                                   </>
                               )}
                            </div>
                         )
                    })}
                </div>
                {isEditable ? (
                    <div className="relative flex-1 w-full h-full">
                        <pre ref={preEl} className={`${editorClasses} absolute inset-0 pointer-events-none overflow-auto`} aria-hidden="true">
                            <code ref={codeEl}>
                                {/* Content is set by useEffect */}
                            </code>
                        </pre>
                        <textarea
                            ref={textareaEl}
                            value={localCode}
                            onChange={(e) => setLocalCode(e.target.value)}
                            onKeyDown={handleKeyDown}
                            onScroll={syncScroll}
                            spellCheck="false"
                            className={`${editorClasses} absolute inset-0 z-10 w-full h-full block bg-transparent border-none outline-none resize-none text-transparent caret-white overflow-auto`}
                        />
                    </div>
                ) : (
                    <pre className={`${editorClasses} flex-1 overflow-auto`}>
                        <code ref={codeEl}>
                            {/* Content is set by useEffect */}
                        </code>
                    </pre>
                )}
            </div>
            {formatError && (
                 <div className="absolute bottom-2 right-4 bg-red-500/80 text-white text-xs rounded-md px-3 py-1.5 shadow-lg" role="alert">
                     {formatError}
                 </div>
            )}
        </div>
    )
}