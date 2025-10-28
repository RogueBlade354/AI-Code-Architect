import React from 'react';
import { CodeBlock } from './CodeBlock';

/**
 * Renders inline markdown elements like bold, italics, and inline code.
 * @param text The string to render.
 * @returns An array of React nodes and strings.
 */
const renderInline = (text: string) => {
    // Split by markdown delimiters, keeping the delimiters. This allows us to process them.
    const parts = text.split(/(\*\*.*?\*\*|__.*?__|\*.*?\*|_.*?_|`.*?`)/g);

    return parts.filter(Boolean).map((part, index) => {
        if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={index}>{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith('__') && part.endsWith('__')) {
            return <strong key={index}>{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith('*') && part.endsWith('*')) {
            return <em key={index}>{part.slice(1, -1)}</em>;
        }
        if (part.startsWith('_') && part.endsWith('_')) {
            return <em key={index}>{part.slice(1, -1)}</em>;
        }
        if (part.startsWith('`') && part.endsWith('`')) {
            return <code key={index} className="bg-slate-800 text-cyan-400 font-mono rounded-sm px-1.5 py-0.5 text-xs">{part.slice(1, -1)}</code>;
        }
        return part;
    });
};

/**
 * A component that parses a string of markdown and renders it as styled React components.
 * Supports headings, lists, code blocks, and inline formatting.
 * @param content The markdown string to render.
 */
const MarkdownRenderer: React.FC<{ content: string }> = ({ content }) => {
    // 1. Split content into sections, separating out the full code blocks.
    // The regex splits by ``` blocks and keeps them in the array.
    const blocks = content.trim().split(/(^```[\s\S]*?^```)/gm).filter(Boolean);

    const elements = blocks.map((block, blockIndex) => {
        // Check if the current block is a fenced code block
        const codeBlockMatch = block.match(/^```(\w+)?\n([\s\S]+?)\n```\s*$/);
        if (codeBlockMatch) {
            const [, lang, code] = codeBlockMatch;
            // Use the existing CodeBlock component for syntax highlighting
            return <div key={blockIndex} className="my-4"><CodeBlock code={code.trim()} fileName={`snippet.${lang || 'txt'}`} /></div>;
        }

        // Process non-code blocks line by line
        const lines = block.trim().split('\n');
        let listType: 'ul' | 'ol' | null = null;
        let listItems: React.ReactNode[] = [];
        const renderedBlock: React.ReactNode[] = [];

        // Helper to render any pending list items
        const flushList = () => {
            if (listItems.length > 0) {
                if (listType === 'ul') {
                    renderedBlock.push(<ul key={`ul-${blockIndex}-${renderedBlock.length}`} className="list-disc list-inside space-y-1.5 my-3 pl-4">{listItems}</ul>);
                } else if (listType === 'ol') {
                    renderedBlock.push(<ol key={`ol-${blockIndex}-${renderedBlock.length}`} className="list-decimal list-inside space-y-1.5 my-3 pl-4">{listItems}</ol>);
                }
                listItems = [];
                listType = null;
            }
        };

        lines.forEach((line, lineIndex) => {
            // Headings - Use h2, h3, h4 for semantic structure within the component
            if (line.startsWith('# ')) {
                flushList();
                renderedBlock.push(<h2 key={`${blockIndex}-${lineIndex}`} className="text-xl font-bold mt-6 mb-3 pb-2 border-b border-slate-700">{renderInline(line.substring(2))}</h2>);
                return;
            }
            if (line.startsWith('## ')) {
                flushList();
                renderedBlock.push(<h3 key={`${blockIndex}-${lineIndex}`} className="text-lg font-semibold mt-5 mb-2">{renderInline(line.substring(3))}</h3>);
                return;
            }
            if (line.startsWith('### ')) {
                flushList();
                renderedBlock.push(<h4 key={`${blockIndex}-${lineIndex}`} className="text-base font-semibold mt-4 mb-1">{renderInline(line.substring(4))}</h4>);
                return;
            }

            // Unordered List
            const ulMatch = line.match(/^\s*[-*]\s(.+)/);
            if (ulMatch) {
                if (listType !== 'ul') {
                    flushList();
                    listType = 'ul';
                }
                listItems.push(<li key={`${blockIndex}-${lineIndex}`}>{renderInline(ulMatch[1])}</li>);
                return;
            }

            // Ordered List
            const olMatch = line.match(/^\s*\d+\.\s(.+)/);
            if (olMatch) {
                if (listType !== 'ol') {
                    flushList();
                    listType = 'ol';
                }
                listItems.push(<li key={`${blockIndex}-${lineIndex}`}>{renderInline(olMatch[1])}</li>);
                return;
            }

            // It's a paragraph, or an empty line which will be filtered out.
            flushList();
            if (line.trim()) {
                renderedBlock.push(<p key={`${blockIndex}-${lineIndex}`} className="my-2">{renderInline(line)}</p>);
            }
        });

        flushList(); // Render any remaining list items at the end of the block

        return renderedBlock;
    });

    return <div className="text-sm text-slate-300 whitespace-normal font-sans leading-relaxed">{elements}</div>;
};

export default MarkdownRenderer;