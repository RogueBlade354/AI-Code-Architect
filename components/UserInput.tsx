
import React, { useState } from 'react';
import { type ImageFile } from '../types';
import { UploadIcon, SparklesIcon } from './icons';

interface UserInputProps {
  onSubmit: (prompt: string, image: ImageFile | null) => void;
  isLoading: boolean;
}

const UserInput: React.FC<UserInputProps> = ({ onSubmit, isLoading }) => {
  const [prompt, setPrompt] = useState('');
  const [image, setImage] = useState<ImageFile | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [error, setError] = useState('');

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 4 * 1024 * 1024) { // 4MB limit
        setError('Image size should be less than 4MB.');
        return;
      }
      setError('');
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(',')[1];
        setImage({ data: base64String, mimeType: file.type });
        setImagePreview(reader.result as string);
      };
      reader.onerror = () => {
        setError('Failed to read the image file.');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(prompt, image);
  };

  return (
    <div className="w-full glass-card p-6 rounded-xl shadow-2xl">
      <h2 className="text-xl font-bold text-center text-white mb-1">Describe Your App Idea</h2>
      <p className="text-center text-slate-400 mb-6">Provide a description and optionally upload a wireframe or sketch.</p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="e.g., A simple pomodoro timer with a clean interface and a task list..."
          className="w-full h-32 p-3 bg-slate-900 border border-slate-700 rounded-md focus:ring-2 focus:ring-cyan-500 focus:outline-none transition-shadow text-slate-200 resize-none"
          disabled={isLoading}
        />
        <div className="flex items-center justify-between gap-4">
          <label htmlFor="file-upload" className="flex-1 cursor-pointer relative block p-4 text-center border-2 border-dashed border-slate-700 rounded-md hover:border-cyan-500 transition-colors">
            <input id="file-upload" name="file-upload" type="file" className="sr-only" onChange={handleImageChange} accept="image/*" disabled={isLoading} />
            <div className="flex items-center justify-center gap-2 text-slate-400">
                <UploadIcon />
                <span>{imagePreview ? 'Change Image' : 'Upload Sketch'}</span>
            </div>
          </label>
          {imagePreview && (
            <div className="w-24 h-24 rounded-md overflow-hidden border border-slate-700">
                <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
            </div>
          )}
        </div>
        {error && <p className="text-red-400 text-sm">{error}</p>}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full flex items-center justify-center gap-2 bg-cyan-600 text-white font-bold py-3 px-4 rounded-md hover:bg-cyan-500 disabled:bg-slate-700 disabled:cursor-not-allowed transition-all transform hover:scale-105"
        >
          {isLoading ? (
            'Generating...'
          ) : (
            <>
              <SparklesIcon />
              Build My App
            </>
          )}
        </button>
      </form>
    </div>
  );
};

export default UserInput;
