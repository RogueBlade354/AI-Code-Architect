

import React, { useState } from 'react';
import { UploadIcon, CodeReviewIcon, FileIcon } from './icons';
import { type FileTree } from '../types';

interface CodeInputProps {
  onSubmit: (files: FileTree) => void;
  isLoading: boolean;
}

const CodeInput: React.FC<CodeInputProps> = ({ onSubmit, isLoading }) => {
  const [pastedCode, setPastedCode] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const processFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    
    // 1MB per file, 5MB total, 20 files max
    let totalSize = 0;
    if (files.length > 20) {
      setError('You can upload a maximum of 20 files.');
      return;
    }

    for (const file of files) {
        if (file.size > 1 * 1024 * 1024) {
            setError(`File ${file.name} exceeds the 1MB limit.`);
            return;
        }
        totalSize += file.size;
    }

    if (totalSize > 5 * 1024 * 1024) {
        setError('Total file size should not exceed 5MB.');
        return;
    }

    const filePromises = Array.from(files).map((file: File) => {
        return new Promise<{ name: string, content: string }>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (event) => {
                const content = event.target?.result as string;
                resolve({ name: file.webkitRelativePath || file.name, content });
            };
            reader.onerror = (err) => reject(err);
            reader.readAsText(file);
        });
    });

    Promise.all(filePromises)
      .then(results => {
          const newFiles: Record<string, string> = {};
          results.forEach(result => {
              newFiles[result.name] = result.content;
          });
          setUploadedFiles(newFiles);
          setPastedCode(''); // Clear pasted code
          setError('');
      })
      .catch(() => {
          setError('Failed to read one or more files.');
      });
  };
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    processFiles(e.target.files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isLoading) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };
  
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (!isLoading) {
      processFiles(e.dataTransfer.files);
    }
  };


  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const hasUploadedFiles = Object.keys(uploadedFiles).length > 0;
    const hasPastedCode = pastedCode.trim().length > 0;

    if (!hasUploadedFiles && !hasPastedCode) {
        setError('Please paste code or upload files to review.');
        return;
    }

    let filesToSubmit: FileTree;
    if (hasUploadedFiles) {
        filesToSubmit = { files: uploadedFiles };
    } else {
        filesToSubmit = { files: { 'pasted_code.tsx': pastedCode } };
    }
    onSubmit(filesToSubmit);
  };

  const hasContent = pastedCode.trim().length > 0 || Object.keys(uploadedFiles).length > 0;

  return (
    <div 
        className="w-full glass-card p-6 rounded-xl shadow-2xl relative"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
    >
      <div className={`transition-opacity duration-300 ${isDragging ? 'opacity-10' : 'opacity-100'}`}>
        <h2 className="text-xl font-bold text-center text-white mb-1">Review Your Code</h2>
        <p className="text-center text-slate-400 mb-6">Paste a snippet, or drag & drop your project files for the AI Architect to review.</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <textarea
            value={pastedCode}
            onChange={(e) => {
              setPastedCode(e.target.value);
              if (Object.keys(uploadedFiles).length > 0) setUploadedFiles({}); // Clear files if user types
            }}
            placeholder="Paste your code here..."
            className="w-full h-48 p-3 bg-slate-900 border border-slate-700 rounded-md focus:ring-2 focus:ring-purple-500 focus:outline-none transition-shadow text-slate-200 resize-y font-mono text-sm"
            disabled={isLoading}
          />
          <div className="flex items-center justify-center text-slate-500 my-2">
              <span className="px-2">OR</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <label htmlFor="code-file-upload" className="flex-1 cursor-pointer relative block p-4 text-center border-2 border-dashed border-slate-700 rounded-md hover:border-purple-500 transition-colors">
              <input id="code-file-upload" name="code-file-upload" type="file" className="sr-only" onChange={handleFileChange} accept=".js,.ts,.jsx,.tsx,.html,.css,.json,.md" disabled={isLoading} multiple />
              <div className="flex items-center justify-center gap-2 text-slate-400">
                  <UploadIcon />
                  <span>{Object.keys(uploadedFiles).length > 0 ? `Change Files` : 'Upload Project Files'}</span>
              </div>
            </label>
          </div>
          {Object.keys(uploadedFiles).length > 0 && (
            <div className="max-h-32 overflow-y-auto bg-slate-900/50 rounded-md p-2 border border-slate-700">
              <p className="text-xs font-semibold text-slate-400 mb-2 pl-1">Uploaded files:</p>
              <ul className="space-y-1">
                {Object.keys(uploadedFiles).map(name => (
                  <li key={name} className="flex items-center gap-2 text-sm text-slate-300">
                    <FileIcon />
                    <span className="truncate">{name}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {error && <p className="text-red-400 text-sm text-center">{error}</p>}
          <button
            type="submit"
            disabled={isLoading || !hasContent}
            className="w-full flex items-center justify-center gap-2 bg-purple-600 text-white font-bold py-3 px-4 rounded-md hover:bg-purple-500 disabled:bg-slate-700 disabled:cursor-not-allowed transition-all transform hover:scale-105"
          >
            {isLoading ? (
              'Analyzing...'
            ) : (
              <>
                <CodeReviewIcon />
                Review My Code
              </>
            )}
          </button>
        </form>
      </div>
      {isDragging && (
        <div className="absolute inset-0 border-2 border-dashed border-cyan-400 bg-slate-800/80 backdrop-blur-sm rounded-xl flex flex-col items-center justify-center pointer-events-none">
            <UploadIcon />
            <p className="text-white font-semibold mt-2 text-lg">Drop Your Files Here</p>
        </div>
      )}
    </div>
  );
};

export default CodeInput;
