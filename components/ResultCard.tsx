import React from 'react';
import { GeneratedImage } from '../types';

interface ResultCardProps {
  data: GeneratedImage;
  onZoom: (url: string) => void;
}

export const ResultCard: React.FC<ResultCardProps> = ({ data, onZoom }) => {
  if (data.loading) return null; // Logic moved to parent, but safety check

  // Error State Display
  if (data.imageUrl === 'error') {
     return (
        <div className="flex flex-col gap-3 animate-fade-in-up w-full h-full">
            <div className="flex justify-between items-center px-1">
                <span className="text-sm font-semibold text-red-400 uppercase tracking-wide">
                {data.view} (Falhou)
                </span>
            </div>
            <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-red-900/10 border border-red-500/20 flex flex-col items-center justify-center p-4 text-center">
                 <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-red-500 mb-2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
                 <span className="text-xs text-red-300">Não foi possível gerar.</span>
                 <span className="text-[10px] text-red-400/60 mt-1">Tente novamente.</span>
            </div>
        </div>
     )
  }

  return (
    <div className="flex flex-col gap-3 animate-fade-in-up">
      <div className="flex justify-between items-center px-1">
        <span className="text-sm font-semibold text-blue-300 uppercase tracking-wide">
          {data.view}
        </span>
      </div>
      
      <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black border border-gray-700 shadow-2xl group cursor-pointer" onClick={() => onZoom(data.imageUrl)}>
        <img 
          src={data.imageUrl} 
          alt={`Renderizado ${data.view}`} 
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        
        {/* Actions Overlay */}
        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center gap-3 backdrop-blur-[2px]">
           <button
             onClick={(e) => {
               e.stopPropagation();
               onZoom(data.imageUrl);
             }}
             className="text-white hover:text-blue-300 transition-colors transform hover:scale-110"
             title="Dar Zoom"
           >
             <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line><line x1="11" y1="8" x2="11" y2="14"></line><line x1="8" y1="11" x2="14" y2="11"></line></svg>
           </button>
           
          <a 
            href={data.imageUrl} 
            download={`autostudio-${data.view}.png`}
            onClick={(e) => e.stopPropagation()}
            className="bg-white text-gray-900 px-6 py-2 rounded-full font-bold text-sm flex items-center gap-2 hover:bg-blue-50 hover:scale-105 transition-all shadow-lg"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="7 10 12 15 17 10"></polyline>
              <line x1="12" y1="15" x2="12" y2="3"></line>
            </svg>
            Baixar
          </a>
        </div>
      </div>
    </div>
  );
};