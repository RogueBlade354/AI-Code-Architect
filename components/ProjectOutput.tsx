import React, { useState, useEffect, useMemo } from 'react';
import { type FileTree } from '../types';
import { CodeBlock } from './CodeBlock';
import { FileIcon, FolderIcon, FolderOpenIcon, RefreshIcon, SearchIcon, CloseIcon } from './icons';
import CodePreview from './CodePreview';

interface ProjectOutputProps {
  project: FileTree;
  onFileUpdate: (filePath: string, newContent: string) => void;
  isEditable: boolean;
}

type Tab = 'code' | 'preview';

// --- File Explorer Types and Logic ---

interface FileNode {
  type: 'file';
  name: string;
}

interface DirectoryNode {
  type: 'directory';
  name: string;
  children: Record<string, FileNode | DirectoryNode>;
}

type TreeNode = FileNode | DirectoryNode;
type FileTreeData = Record<string, TreeNode>;

const buildFileTree = (files: Record<string, string>): FileTreeData => {
    const tree: FileTreeData = {};

    Object.keys(files).forEach(path => {
        const parts = path.split('/');
        let currentLevel: FileTreeData = tree;

        parts.forEach((part, index) => {
            if (!part) return; // Skip empty parts from paths like "/file.js"
            const isFile = index === parts.length - 1;

            if (isFile) {
                currentLevel[part] = { type: 'file', name: part };
            } else {
                if (!currentLevel[part] || (currentLevel[part] as TreeNode).type !== 'directory') {
                    currentLevel[part] = {
                        type: 'directory',
                        name: part,
                        children: {}
                    };
                }
                currentLevel = (currentLevel[part] as DirectoryNode).children;
            }
        });
    });

    return tree;
};

const HighlightedName: React.FC<{ name: string; query: string; isDir?: boolean }> = ({ name, query, isDir = false }) => {
    if (!query) {
        return <span className={`truncate ${isDir ? 'font-semibold' : ''}`}>{name}</span>;
    }
    const parts = name.split(new RegExp(`(${query})`, 'gi'));
    return (
        <span className={`truncate ${isDir ? 'font-semibold' : ''}`}>
            {parts.map((part, i) =>
                part.toLowerCase() === query.toLowerCase() ? (
                    <span key={i} className="bg-cyan-500/30 text-cyan-300 rounded px-0.5">{part}</span>
                ) : (
                    part
                )
            )}
        </span>
    );
};

const DirectoryItem: React.FC<{ name: string; node: DirectoryNode; path: string; depth: number; selectedFile: string | null; onFileSelect: (path: string) => void; searchQuery: string; }> = ({ name, node, path, depth, selectedFile, onFileSelect, searchQuery }) => {
    const [isOpen, setIsOpen] = useState(true);

    // FIX: Explicitly typed the destructured parameters to prevent TypeScript from inferring them as 'unknown'.
    const sortedChildren = Object.entries(node.children).sort(([aName, aNode]: [string, TreeNode], [bName, bNode]: [string, TreeNode]) => {
      if (aNode.type === 'directory' && bNode.type === 'file') return -1;
      if (aNode.type === 'file' && bNode.type === 'directory') return 1;
      return aName.localeCompare(bName);
    });

    return (
        <li>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full text-left text-sm flex items-center gap-2 p-2 rounded-md transition-colors text-slate-300 hover:bg-slate-700/50"
                style={{ paddingLeft: `${depth * 1.25 + 0.5}rem` }}
                aria-expanded={isOpen}
            >
                {isOpen ? <FolderOpenIcon /> : <FolderIcon />}
                <HighlightedName name={name} query={searchQuery} isDir />
            </button>
            {isOpen && (
                <ul>
                    {/* FIX: Explicitly typed the destructured parameters to prevent TypeScript from inferring them as 'unknown'. */}
                    {sortedChildren.map(([childName, childNode]: [string, TreeNode]) => {
                        const childPath = `${path}/${childName}`;
                        if (childNode.type === 'directory') {
                            return <DirectoryItem key={childPath} name={childName} node={childNode} path={childPath} depth={depth + 1} selectedFile={selectedFile} onFileSelect={onFileSelect} searchQuery={searchQuery} />;
                        }
                        return <FileItem key={childPath} name={childName} path={childPath} depth={depth + 1} selectedFile={selectedFile} onFileSelect={onFileSelect} searchQuery={searchQuery} />;
                    })}
                </ul>
            )}
        </li>
    );
};

const FileItem: React.FC<{ name: string; path: string; depth: number; selectedFile: string | null; onFileSelect: (path: string) => void; searchQuery: string; }> = ({ name, path, depth, selectedFile, onFileSelect, searchQuery }) => {
    const isSelected = selectedFile === path;
    return (
        <li>
            <button
                onClick={() => onFileSelect(path)}
                className={`w-full text-left text-sm flex items-center gap-2 p-2 rounded-md transition-colors ${isSelected ? 'bg-cyan-800/80 text-white' : 'text-slate-400 hover:bg-slate-700/50'}`}
                style={{ paddingLeft: `${depth * 1.25 + 0.5}rem` }}
            >
                <FileIcon />
                <HighlightedName name={name} query={searchQuery} />
            </button>
        </li>
    );
};


const FileExplorer: React.FC<{ tree: FileTreeData; selectedFile: string | null; onFileSelect: (path: string) => void; searchQuery: string; }> = ({ tree, selectedFile, onFileSelect, searchQuery }) => {
    // FIX: Explicitly typed the destructured parameters to prevent TypeScript from inferring them as 'unknown'.
    const sortedTree = Object.entries(tree).sort(([aName, aNode]: [string, TreeNode], [bName, bNode]: [string, TreeNode]) => {
      if (aNode.type === 'directory' && bNode.type === 'file') return -1;
      if (aNode.type === 'file' && bNode.type === 'directory') return 1;
      return aName.localeCompare(bName);
    });

    return (
        <ul>
            {/* FIX: Explicitly typed the destructured parameters to prevent TypeScript from inferring them as 'unknown'. */}
            {sortedTree.map(([name, node]: [string, TreeNode]) => {
                if (node.type === 'directory') {
                    return <DirectoryItem key={name} name={name} node={node} path={name} depth={0} selectedFile={selectedFile} onFileSelect={onFileSelect} searchQuery={searchQuery} />;
                }
                return <FileItem key={name} name={name} path={name} depth={0} selectedFile={selectedFile} onFileSelect={onFileSelect} searchQuery={searchQuery} />;
            })}
        </ul>
    );
};

// --- Main Component ---

const ProjectOutput: React.FC<ProjectOutputProps> = ({ project, onFileUpdate, isEditable }) => {
    const [selectedFile, setSelectedFile] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<Tab>('code');
    const [previewResetTrigger, setPreviewResetTrigger] = useState(0);
    const [searchQuery, setSearchQuery] = useState('');
    const filePaths = Object.keys(project.files).sort();

    const filteredFiles = useMemo(() => {
        if (!searchQuery) {
            return project.files;
        }
        const lowerCaseQuery = searchQuery.toLowerCase();
        const filtered: Record<string, string> = {};
        for (const path in project.files) {
            if (path.toLowerCase().includes(lowerCaseQuery)) {
                filtered[path] = project.files[path];
            }
        }
        return filtered;
    }, [project.files, searchQuery]);
    
    const fileTree = useMemo(() => buildFileTree(filteredFiles), [filteredFiles]);

    useEffect(() => {
        if (filePaths.length > 0 && (!selectedFile || !filePaths.includes(selectedFile))) {
            const defaultFile = 
                filePaths.find(p => p.endsWith('App.tsx')) || 
                filePaths.find(p => p.endsWith('index.tsx')) || 
                filePaths[0];
            setSelectedFile(defaultFile);
        } else if (filePaths.length === 0) {
            setSelectedFile(null);
        }
    }, [project, filePaths, selectedFile]);

    const handleCodeChange = (newCode: string) => {
        if (selectedFile) {
            onFileUpdate(selectedFile, newCode);
        }
    }
    
    const handlePreviewReset = () => {
        setPreviewResetTrigger(c => c + 1);
    };

    return (
        <div className="w-full h-full glass-card rounded-xl flex flex-col overflow-hidden">
            <div className="flex-shrink-0 bg-slate-900/50 border-b border-slate-700 flex items-center justify-between px-2">
                <div className="flex items-end">
                    <button
                        onClick={() => setActiveTab('code')}
                        className={`px-4 py-2 text-sm font-medium border-b-2 ${activeTab === 'code' ? 'border-cyan-500 text-white' : 'border-transparent text-slate-400 hover:bg-slate-700/50'}`}
                        role="tab"
                        aria-selected={activeTab === 'code'}
                    >
                        Code
                    </button>
                    {isEditable && (
                        <button
                            onClick={() => setActiveTab('preview')}
                            className={`px-4 py-2 text-sm font-medium border-b-2 ${activeTab === 'preview' ? 'border-cyan-500 text-white' : 'border-transparent text-slate-400 hover:bg-slate-700/50'}`}
                            role="tab"
                            aria-selected={activeTab === 'preview'}
                        >
                            Preview
                        </button>
                    )}
                </div>
                 {activeTab === 'preview' && isEditable && (
                    <button
                        onClick={handlePreviewReset}
                        className="flex items-center gap-1.5 text-xs px-2 py-1 rounded-md transition-colors bg-slate-700/50 text-slate-400 hover:text-white hover:bg-slate-600"
                        title="Reset Preview"
                        aria-label="Reset the live preview to its initial state"
                    >
                        <RefreshIcon />
                        Reset
                    </button>
                )}
            </div>
            <div className="flex flex-1 overflow-hidden">
                {activeTab === 'code' ? (
                    <>
                        <div className="w-1/3 max-w-xs bg-slate-900/50 border-r border-slate-700 flex flex-col">
                            <div className="p-2 border-b border-slate-800">
                                <div className="relative">
                                    <input
                                        type="text"
                                        placeholder="Search files..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="w-full bg-slate-800 border border-slate-700 rounded-md pl-8 pr-8 py-1.5 text-sm text-slate-200 focus:ring-1 focus:ring-cyan-500 focus:outline-none"
                                        aria-label="Search project files"
                                    />
                                    <div className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
                                        <SearchIcon />
                                    </div>
                                    {searchQuery && (
                                        <button
                                            onClick={() => setSearchQuery('')}
                                            className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-slate-500 hover:text-white hover:bg-slate-700"
                                            aria-label="Clear search"
                                        >
                                            <CloseIcon />
                                        </button>
                                    )}
                                </div>
                            </div>
                            <div className="flex-1 overflow-y-auto p-2">
                                <FileExplorer 
                                    tree={fileTree} 
                                    selectedFile={selectedFile}
                                    onFileSelect={setSelectedFile}
                                    searchQuery={searchQuery}
                                />
                            </div>
                        </div>
                        <div className="w-2/3 flex-1 flex flex-col">
                            {selectedFile && typeof project.files[selectedFile] === 'string' ? (
                                <CodeBlock 
                                    key={selectedFile}
                                    code={project.files[selectedFile]} 
                                    fileName={selectedFile} 
                                    isEditable={isEditable}
                                    onCodeChange={handleCodeChange}
                                />
                            ) : (
                                <div className="flex-1 flex items-center justify-center text-slate-500 p-4 text-center">
                                    <p>{searchQuery ? 'No matching files found.' : 'Select a file to view its content.'}</p>
                                </div>
                            )}
                        </div>
                    </>
                ) : (
                    <div className="flex-1">
                        <CodePreview project={project} resetTrigger={previewResetTrigger} />
                    </div>
                )}
            </div>
        </div>
    )
}

export default ProjectOutput;
