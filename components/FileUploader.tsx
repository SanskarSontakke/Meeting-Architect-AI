import React, { useRef, useState } from 'react';
import { Upload, FileText, X } from 'lucide-react';
import { Button } from './ui/Button';

interface FileUploaderProps {
  onFileSelect: (file: File) => void;
  selectedFile: File | null;
  onClear: () => void;
}

export const FileUploader: React.FC<FileUploaderProps> = ({ onFileSelect, selectedFile, onClear }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFileSelect(e.target.files[0]);
    }
  };

  if (selectedFile) {
    return (
      <div className="bg-black border-2 border-white rounded-sm p-4 flex items-center justify-between group">
        <div className="flex items-center gap-4 overflow-hidden">
          <div className="w-12 h-12 bg-yellow-400 text-black flex items-center justify-center flex-shrink-0 border-2 border-transparent">
            <FileText size={24} strokeWidth={2.5} />
          </div>
          <div className="min-w-0">
            <p className="text-base font-bold text-white truncate">{selectedFile.name}</p>
            <p className="text-xs font-mono text-zinc-400">{(selectedFile.size / 1024).toFixed(1)} KB</p>
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={onClear} className="text-white hover:text-red-500 hover:bg-black">
          <X size={20} />
        </Button>
      </div>
    );
  }

  return (
    <div
      onClick={() => inputRef.current?.click()}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`
        relative border-2 border-dashed rounded-sm p-8 transition-all cursor-pointer text-center
        ${isDragging 
          ? 'border-yellow-400 bg-zinc-900' 
          : 'border-zinc-600 hover:border-white hover:bg-zinc-900'}
      `}
    >
      <input 
        type="file" 
        className="hidden" 
        ref={inputRef} 
        onChange={handleChange}
        accept=".txt,.md,.json,.csv"
      />
      <div className="flex flex-col items-center gap-3 text-zinc-300">
        <div className="w-14 h-14 rounded-full bg-black border-2 border-zinc-500 flex items-center justify-center mb-2 group-hover:border-yellow-400 transition-colors">
          <Upload size={28} className="text-zinc-300 group-hover:text-yellow-400" />
        </div>
        <p className="text-base font-bold text-white uppercase tracking-wide">Upload Document</p>
        <p className="text-xs font-mono text-zinc-500">.txt, .md, .csv supported</p>
      </div>
    </div>
  );
};