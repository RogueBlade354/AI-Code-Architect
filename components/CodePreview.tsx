import React, { useMemo } from 'react';
import { type FileTree } from '../types';

interface CodePreviewProps {
  project: FileTree;
  resetTrigger?: number;
}

const CodePreview: React.FC<CodePreviewProps> = ({ project, resetTrigger }) => {
  // By changing the previewId whenever the project object or resetTrigger changes,
  // we ensure React remounts the iframe with a new src, forcing a reload.
  const previewId = useMemo(() => Date.now().toString(), [project, resetTrigger]);

  const iframeSrc = `/_preview/${previewId}/`;

  return (
    <div className="w-full h-full bg-white rounded-lg">
      <iframe
        key={previewId}
        src={iframeSrc}
        title="Live Preview"
        className="w-full h-full border-0"
        sandbox="allow-scripts allow-same-origin allow-forms allow-modals"
        aria-label="Live preview of the generated application"
      />
    </div>
  );
};

export default CodePreview;