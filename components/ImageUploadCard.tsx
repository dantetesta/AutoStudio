import React, { useCallback, useState } from 'react';
import { CarView } from '../types';

interface ImageUploadCardProps {
  view: CarView;
  label: string; // Simplified label
  subLabel: string;
  file: File | null;
  onFileSelect: (file: File) => void;
}

export const ImageUploadCard: React.FC<ImageUploadCardProps> = ({ view, label, subLabel, file, onFileSelect }) => {
  const [preview, setPreview] = useState<string | null>(null);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      
      if (selectedFile.type === 'image/svg+xml') {
        alert("Arquivos SVG não são suportados. Por favor, use PNG, JPEG, WEBP ou HEIC.");
        return;
      }

      onFileSelect(selectedFile);
      
      const reader = new FileReader();
      reader.onload = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(selectedFile);
    }
  }, [onFileSelect]);

  return (
    <div className="relative group w-full aspect-[4/3] rounded-xl bg-slate-800/30 border border-white/10 hover:border-blue-500/50 transition-all duration-300 overflow-hidden backdrop-blur-sm">
      <input 
        type="file" 
        accept="image/png, image/jpeg, image/webp, image/heic, image/heif"
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
        onChange={handleFileChange}
      />
      
      {preview ? (
        <>
          <img 
            src={preview} 
            alt={`${view} preview`} 
            className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none"></div>
          
          <div className="absolute bottom-3 left-3 pointer-events-none">
             <div className="flex items-center gap-1.5 text-emerald-400 mb-0.5">
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                <span className="text-[10px] font-bold uppercase tracking-wider">Carregado</span>
             </div>
             <p className="text-white font-semibold text-sm">{label}</p>
          </div>

          <div className="absolute top-2 right-2 bg-black/50 p-1.5 rounded-full backdrop-blur-md opacity-0 group-hover:opacity-100 transition-opacity">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
          </div>
        </>
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 group-hover:text-blue-400 transition-colors p-4 text-center">
          <div className="bg-white/5 p-3 rounded-full mb-3 group-hover:bg-blue-500/10 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
              <circle cx="8.5" cy="8.5" r="1.5"></circle>
              <polyline points="21 15 16 10 5 21"></polyline>
            </svg>
          </div>
          <span className="text-sm font-semibold text-slate-300">{label}</span>
          <span className="text-[10px] text-slate-600 uppercase tracking-wider mt-1">{subLabel}</span>
        </div>
      )}
    </div>
  );
};