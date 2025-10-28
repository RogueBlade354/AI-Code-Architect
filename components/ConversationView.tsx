
import React, { useRef, useEffect, useState } from 'react';
import { type Message, Persona } from '../types';
import { PERSONA_CONFIG } from '../constants';
import { CodeBlock } from './CodeBlock';
import MarkdownRenderer from './MarkdownRenderer';
import { DownloadIcon, SpinnerIcon } from './icons';

// Add type declaration for JSZip, which is loaded from a script tag.
declare var JSZip: any;

interface ConversationViewProps {
  messages: Message[];
  isLoading: boolean;
  currentTask: string;
}

const MessageBubble: React.FC<{ message: Message }> = ({ message }) => {
  const config = PERSONA_CONFIG[message.sender];
  const Icon = config.Icon;
  const isUser = message.sender === Persona.USER;
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');

  const handleDownload = async () => {
    // FIX: Use JSZip directly as it is declared globally.
    if (!message.download || !JSZip) {
      setDownloadError('Download library is not available.');
      return;
    }

    setIsDownloading(true);
    setDownloadError('');

    try {
      const zip = new JSZip();
      const project = message.download.content;
      Object.entries(project.files).forEach(([path, content]) => {
        zip.file(path, content);
      });

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = message.download.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Failed to create or download zip file", error);
      setDownloadError('Failed to create ZIP file.');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className={`flex flex-col ${config.align} w-full`}>
      <div className={`flex items-center gap-2 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        <div className="w-8 h-8 rounded-full flex items-center justify-center bg-slate-800 border border-slate-700">
            <Icon />
        </div>
        <span className="font-semibold text-sm text-slate-300">{config.name}</span>
      </div>
      <div className={`mt-2 w-[90%] ${isUser ? 'ml-auto' : ''}`}>
        <div className={`p-4 rounded-xl border ${config.bubbleClass}`}>
          {message.isCode ? (
            <CodeBlock code={message.content} disableHeader={true} />
          ) : message.sender === Persona.ARCHITECT ? (
            <MarkdownRenderer content={message.content} />
          ) : (
            <pre className="text-sm text-slate-200 whitespace-pre-wrap font-sans">
              {message.content}
            </pre>
          )}
          {message.download && (
            <div className="mt-4">
              <button
                onClick={handleDownload}
                disabled={isDownloading}
                className="w-full flex items-center justify-center gap-2 bg-cyan-600 text-white font-semibold py-2.5 px-4 rounded-md hover:bg-cyan-500 disabled:bg-slate-700 disabled:cursor-not-allowed transition-all"
              >
                {isDownloading ? <SpinnerIcon /> : <DownloadIcon />}
                {isDownloading ? 'Zipping...' : 'Download Project (.zip)'}
              </button>
              {downloadError && <p className="text-red-400 text-xs mt-2 text-center">{downloadError}</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};


const ConversationView: React.FC<ConversationViewProps> = ({ messages, isLoading, currentTask }) => {
  const endOfMessagesRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  return (
    <div className="h-full flex flex-col p-4 space-y-6 overflow-y-auto">
      {messages.map((msg, index) => (
        <MessageBubble key={index} message={msg} />
      ))}
      {isLoading && (
        <div className="flex items-center gap-3 text-slate-400 p-4">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-cyan-400"></div>
            <span>{currentTask}</span>
        </div>
      )}
      <div ref={endOfMessagesRef} />
    </div>
  );
};

export default ConversationView;
