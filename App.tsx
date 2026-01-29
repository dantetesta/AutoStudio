import React, { useState, useEffect, useCallback } from 'react';
import { CarView, GeneratedImage, UploadedImages, LogoSettings } from './types';
import { ImageUploadCard } from './components/ImageUploadCard';
import { ResultCard } from './components/ResultCard';
import { LogoEditor } from './components/LogoEditor';
import { generateStudioImage } from './services/geminiService';

const COLORS = [
  { name: 'Original', value: 'Original', bg: 'bg-gradient-to-br from-gray-500 to-gray-700', border: 'border-gray-400' },
  { name: 'Preto Onyx', value: 'Glossy Black', bg: 'bg-black', border: 'border-gray-600' },
  { name: 'Branco Pérola', value: 'Pearl White', bg: 'bg-white', border: 'border-gray-300' },
  { name: 'Prata', value: 'Silver Metallic', bg: 'bg-gray-300', border: 'border-gray-400' },
  { name: 'Vermelho', value: 'Racing Red', bg: 'bg-red-600', border: 'border-red-800' },
  { name: 'Azul', value: 'Midnight Blue', bg: 'bg-blue-900', border: 'border-blue-700' },
  { name: 'Verde', value: 'British Racing Green', bg: 'bg-green-900', border: 'border-green-700' },
];

const STUDIO_STYLES = [
  { 
    id: 'Dark Cinematic', 
    name: 'Dark Cinematic', 
    description: 'Fundo preto, luzes dramáticas.',
    previewClass: 'bg-slate-950 border-slate-700 shadow-inner' 
  },
  { 
    id: 'White Studio', 
    name: 'Estúdio Branco', 
    description: 'Fundo branco puro, iluminação limpa.',
    previewClass: 'bg-gray-100 border-gray-300 shadow-inner' 
  },
  { 
    id: 'Modern Grey', 
    name: 'Moderno Grey', 
    description: 'Fundo cinza suave, iluminação softbox.',
    previewClass: 'bg-gray-700 border-gray-600 shadow-inner' 
  },
  { 
    id: 'Urban Sunset', 
    name: 'Urbano Golden Hour', 
    description: 'Rua da cidade ao entardecer.',
    previewClass: 'bg-gradient-to-r from-orange-900 to-purple-900 border-orange-800 shadow-inner' 
  },
];

const App: React.FC = () => {
  const [apiKeyReady, setApiKeyReady] = useState<boolean>(false);
  const [step, setStep] = useState<number>(1);
  
  // State for Images (Now 4 slots)
  const [uploadedImages, setUploadedImages] = useState<UploadedImages>({
    ref1: null,
    ref2: null,
    ref3: null,
    ref4: null
  });
  
  // State for Style
  const [selectedColor, setSelectedColor] = useState<string>('Original');
  const [customColor, setCustomColor] = useState<string>('#f59e0b');
  const [isCustomColor, setIsCustomColor] = useState<boolean>(false);
  const [selectedStudio, setSelectedStudio] = useState<string>('Dark Cinematic');
  
  // State for Logo
  const [logoSettings, setLogoSettings] = useState<LogoSettings>({
    file: null,
    previewUrl: null,
    position: 'top-left',
    scale: 15,
    style: 'original'
  });
  
  // State for Generation/Results
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [currentGeneratingView, setCurrentGeneratingView] = useState<string>('');
  const [results, setResults] = useState<GeneratedImage[]>([]);
  const [error, setError] = useState<string | null>(null);
  
  // Gallery Carousel State
  const [zoomedIndex, setZoomedIndex] = useState<number | null>(null);

  // Effects
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

  // Keyboard navigation for gallery
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (zoomedIndex === null) return;
      if (e.key === 'ArrowRight') handleNextImage();
      if (e.key === 'ArrowLeft') handlePrevImage();
      if (e.key === 'Escape') setZoomedIndex(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [zoomedIndex, results.length]);

  useEffect(() => {
    const checkApiKey = async () => {
      try {
        if (window.aistudio && window.aistudio.hasSelectedApiKey) {
          const hasKey = await window.aistudio.hasSelectedApiKey();
          if (hasKey) setApiKeyReady(true);
        }
      } catch (e) {
        console.error("Error checking API key status", e);
      }
    };
    checkApiKey();
  }, []);

  const handleSelectKey = async () => {
    if (window.aistudio && window.aistudio.openSelectKey) {
      try {
        await window.aistudio.openSelectKey();
        setApiKeyReady(true);
      } catch (e) {
        console.error("User failed to select key", e);
        setError("Falha ao selecionar chave de API.");
      }
    } else {
      setApiKeyReady(true);
    }
  };

  const handleRefSelect = (slot: keyof UploadedImages) => (file: File) => {
    setUploadedImages(prev => ({ ...prev, [slot]: file }));
    setError(null);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.type === 'image/svg+xml') {
        alert("Arquivos SVG não são suportados. Use PNG, JPEG, WEBP.");
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        setLogoSettings(prev => ({
          ...prev,
          file: file,
          previewUrl: event.target?.result as string
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  // Gallery Navigation Handlers
  const handleNextImage = useCallback(() => {
    setZoomedIndex((prev) => (prev === null ? null : (prev + 1) % results.length));
  }, [results.length]);

  const handlePrevImage = useCallback(() => {
    setZoomedIndex((prev) => (prev === null ? null : (prev - 1 + results.length) % results.length));
  }, [results.length]);

  const handleGenerate = async () => {
    if (!uploadedImages.ref1 || !uploadedImages.ref2 || !uploadedImages.ref3 || !uploadedImages.ref4) {
      setError("Por favor, carregue as 4 imagens de referência.");
      return;
    }

    if (!apiKeyReady) {
      setError("Chave da API necessária.");
      await handleSelectKey();
      return;
    }

    setStep(3); // Move to Results step
    setIsGenerating(true);
    setError(null);
    setResults([]);

    const finalColor = isCustomColor ? `Custom Hex Color ${customColor}` : selectedColor;

    // Define the sequence of tasks
    const tasks = [
      { view: CarView.FRONT_ANGLE, label: 'Frente' },
      { view: CarView.REAR_ANGLE, label: 'Traseira' },
      { view: CarView.SIDE, label: 'Lateral' },
      { view: CarView.INTERIOR, label: 'Interior' }
    ];

    try {
      // Sequential Execution Loop
      for (const task of tasks) {
        setCurrentGeneratingView(task.label);
        try {
          const url = await generateStudioImage({
            ref1: uploadedImages.ref1!,
            ref2: uploadedImages.ref2!,
            ref3: uploadedImages.ref3!,
            ref4: uploadedImages.ref4!,
            targetView: task.view,
            targetColor: finalColor,
            studioStyle: selectedStudio,
            logoSettings: logoSettings
          });
          setResults(prev => [...prev, { view: task.view, imageUrl: url, loading: false }]);
        } catch (e) {
          console.error(`Error generating ${task.view}:`, e);
          // PUSH ERROR STATE so the grid maintains 4 items
          setResults(prev => [...prev, { view: task.view, imageUrl: 'error', loading: false }]);
        }
      }
    } catch (e: any) {
      setError(e.message || "Ocorreu um erro durante a geração.");
      console.error(e);
    } finally {
      setIsGenerating(false);
      setCurrentGeneratingView('');
    }
  };

  const allFilesUploaded = !!uploadedImages.ref1 && !!uploadedImages.ref2 && !!uploadedImages.ref3 && !!uploadedImages.ref4;

  // Simplified Step Title Helper
  const getStepTitle = () => {
    if (step === 1) return { title: "Studio Setup", subtitle: "Carregue as fotos e configure o logo." };
    if (step === 2) return { title: "Configuração de Estilo", subtitle: "Defina a atmosfera e a pintura." };
    return { title: "Galeria Final", subtitle: "Seus renders profissionais estão prontos." };
  };

  const pageHeader = getStepTitle();

  return (
    <div className="min-h-screen bg-[#0A0F1C] text-slate-100 font-inter selection:bg-blue-500/30">
      
      {/* Gallery Carousel Modal */}
      {zoomedIndex !== null && results[zoomedIndex] && results[zoomedIndex].imageUrl !== 'error' && (
        <div 
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex flex-col items-center justify-center p-4 animate-fade-in select-none"
          onClick={() => setZoomedIndex(null)}
        >
           <button 
             onClick={() => setZoomedIndex(null)}
             className="absolute top-6 right-6 text-white hover:text-gray-300 z-50 bg-white/10 rounded-full p-2 transition-colors backdrop-blur-md"
           >
             <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
           </button>

           <div className="relative w-full max-w-7xl h-full flex items-center justify-center px-4" onClick={(e) => e.stopPropagation()}>
             <button onClick={handlePrevImage} className="absolute left-4 p-4 rounded-full bg-white/5 hover:bg-white/10 text-white transition-all backdrop-blur-sm z-20">
               <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
             </button>

             <div className="flex flex-col items-center gap-6 max-h-full w-full">
               <img 
                 src={results[zoomedIndex].imageUrl} 
                 className="max-h-[75vh] w-auto max-w-full rounded-sm shadow-2xl object-contain ring-1 ring-white/10" 
                 alt={results[zoomedIndex].view}
               />
               
               <div className="flex items-center gap-4 bg-white/5 backdrop-blur-md px-6 py-3 rounded-full border border-white/10">
                 <span className="text-sm font-medium text-slate-200 border-r border-white/10 pr-4">{results[zoomedIndex].view}</span>
                 <a 
                    href={results[zoomedIndex].imageUrl} 
                    download={`autostudio-${results[zoomedIndex].view.replace(/\s/g, '-')}.png`}
                    className="text-xs font-semibold text-blue-400 hover:text-blue-300 flex items-center gap-2 uppercase tracking-wide"
                  >
                    Baixar
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                  </a>
               </div>
             </div>

             <button onClick={handleNextImage} className="absolute right-4 p-4 rounded-full bg-white/5 hover:bg-white/10 text-white transition-all backdrop-blur-sm z-20">
               <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
             </button>
           </div>
        </div>
      )}

      {/* Modern Minimal Header */}
      <header className="border-b border-white/5 bg-[#0A0F1C]/80 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
             <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/20">
                <span className="font-bold text-white text-lg">A</span>
             </div>
             <h1 className="text-lg font-semibold tracking-tight text-white">AutoStudio <span className="text-slate-500 font-normal">Pro</span></h1>
          </div>
          
          <div className="flex items-center gap-4">
             {apiKeyReady ? (
               <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                 <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
                 <span className="text-xs font-medium text-emerald-400">API Connected</span>
               </div>
             ) : (
                <button onClick={handleSelectKey} className="text-xs font-semibold bg-white text-black hover:bg-gray-200 px-4 py-2 rounded-lg transition-colors">
                  Conectar API
                </button>
             )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        
        {/* Page Title - Dynamic based on step */}
        <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
           <div>
              <h2 className="text-2xl font-semibold text-white tracking-tight">{pageHeader.title}</h2>
              <p className="text-slate-400 text-sm mt-1">{pageHeader.subtitle}</p>
           </div>
           
           {/* Step Indicator (Minimal) */}
           <div className="text-xs font-mono text-slate-500 bg-white/5 px-3 py-1 rounded border border-white/5">
              PASSO {step} / 3
           </div>
        </div>

        {/* ERROR DISPLAY */}
        {error && (
             <div className="animate-fade-in mb-6 px-6 py-4 bg-red-500/10 border border-red-500/20 rounded-lg text-red-200 text-sm flex items-center gap-3">
               <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
               {error}
             </div>
        )}

        {/* --- STEP 1: ASSETS (Single Line 4-Col Layout) --- */}
        {step === 1 && (
          <div className="animate-fade-in space-y-6">
            
            {/* 4-COLUMN IMAGE GRID */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <ImageUploadCard label="Frente" subLabel="Obrigatório" view={"Frente" as any} file={uploadedImages.ref1} onFileSelect={handleRefSelect('ref1')} />
                <ImageUploadCard label="Lateral" subLabel="Perfil" view={"Lateral" as any} file={uploadedImages.ref2} onFileSelect={handleRefSelect('ref2')} />
                <ImageUploadCard label="Traseira" subLabel="Detalhes" view={"Traseira" as any} file={uploadedImages.ref3} onFileSelect={handleRefSelect('ref3')} />
                <ImageUploadCard label="Interior" subLabel="Cockpit" view={"Interior" as any} file={uploadedImages.ref4} onFileSelect={handleRefSelect('ref4')} />
            </div>

            {/* LOGO & ACTIONS BAR */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-2">
               {/* Logo Section - Compact */}
               <div className="lg:col-span-2 bg-slate-800/30 border border-white/5 rounded-xl p-5 flex flex-col md:flex-row items-start md:items-center gap-6 backdrop-blur-sm">
                  <div className="flex-1">
                     <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-indigo-400"><path d="M12 19l7-7 3 3-7 7-3-3z"></path><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"></path><path d="M2 2l7.586 7.586"></path><circle cx="11" cy="11" r="2"></circle></svg>
                        Branding (Opcional)
                     </h3>
                     <p className="text-xs text-slate-500 mt-1">Adicione o logotipo da marca para aplicar nos renders.</p>
                  </div>

                  <div className="flex-shrink-0 w-full md:w-auto">
                    {!logoSettings.file ? (
                      <label className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg cursor-pointer transition-all text-sm text-slate-300 hover:text-white">
                         <input type="file" className="hidden" accept="image/png, image/jpeg, image/webp" onChange={handleLogoUpload} />
                         <span>Carregar Logo</span>
                      </label>
                    ) : (
                      <div className="flex items-center gap-4 bg-black/20 px-4 py-2 rounded-lg border border-white/5">
                         <div className="w-8 h-8 relative">
                            <img src={logoSettings.previewUrl!} alt="logo" className="w-full h-full object-contain" />
                         </div>
                         <div className="flex flex-col">
                            <span className="text-xs font-medium text-white truncate max-w-[100px]">{logoSettings.file.name}</span>
                            <button onClick={() => setLogoSettings({ ...logoSettings, file: null, previewUrl: null })} className="text-[10px] text-red-400 hover:text-red-300 text-left">Remover</button>
                         </div>
                         <div className="h-6 w-[1px] bg-white/10 mx-2"></div>
                         <LogoEditor settings={logoSettings} onChange={setLogoSettings} compact />
                      </div>
                    )}
                  </div>
               </div>

               {/* Action Button */}
               <div className="flex items-center justify-end lg:justify-end">
                  <button 
                    onClick={() => {
                      if (allFilesUploaded) setStep(2);
                      else setError("Por favor, carregue todas as 4 referências do veículo.");
                    }}
                    disabled={!allFilesUploaded}
                    className={`
                      h-full w-full md:w-auto px-8 py-4 rounded-xl font-semibold text-sm tracking-wide transition-all flex items-center justify-center gap-2
                      ${allFilesUploaded 
                        ? 'bg-white text-black hover:bg-slate-200 shadow-lg shadow-white/5' 
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-white/5'}
                    `}
                  >
                    Próximo Passo
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>
                  </button>
               </div>
            </div>
          </div>
        )}

        {/* --- STEP 2: STYLES --- */}
        {step === 2 && (
          <div className="animate-fade-in space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full">
              
              {/* Color Section */}
              <section className="lg:col-span-5 bg-slate-800/30 border border-white/5 p-6 rounded-xl backdrop-blur-sm">
                <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>
                  Pintura & Acabamento
                </h3>
                
                <div className="grid grid-cols-2 gap-2">
                  {COLORS.map((color) => (
                    <button
                      key={color.name}
                      onClick={() => { setIsCustomColor(false); setSelectedColor(color.value); }}
                      className={`
                        relative flex items-center p-2.5 rounded-lg border transition-all duration-200 gap-3 group text-left
                        ${selectedColor === color.value && !isCustomColor 
                          ? 'bg-white/10 border-emerald-500/50' 
                          : 'bg-transparent border-white/5 hover:bg-white/5 hover:border-white/10'}
                      `}
                    >
                      <div className={`w-6 h-6 rounded-full shadow-sm ${color.bg} ${color.border} border flex-shrink-0`}></div>
                      <span className={`text-xs font-medium ${selectedColor === color.value && !isCustomColor ? 'text-white' : 'text-slate-400'}`}>
                        {color.name}
                      </span>
                    </button>
                  ))}
                  
                  {/* Custom Color Button */}
                  <button
                      onClick={() => setIsCustomColor(true)}
                      className={`
                        relative flex items-center p-2.5 rounded-lg border transition-all duration-200 gap-3 text-left
                        ${isCustomColor 
                          ? 'bg-white/10 border-emerald-500/50' 
                          : 'bg-transparent border-white/5 hover:bg-white/5 hover:border-white/10'}
                      `}
                    >
                      <div className="relative w-6 h-6 flex-shrink-0 rounded-full bg-gradient-to-tr from-blue-500 via-purple-500 to-pink-500 p-[1px]">
                         <input 
                            type="color" 
                            value={customColor}
                            onChange={(e) => { setCustomColor(e.target.value); setIsCustomColor(true); }}
                            className="opacity-0 absolute inset-0 cursor-pointer"
                          />
                          <div className="w-full h-full rounded-full" style={{ backgroundColor: customColor }}></div>
                      </div>
                      <span className={`text-xs font-medium ${isCustomColor ? 'text-white' : 'text-slate-400'}`}>
                        Custom
                      </span>
                    </button>
                </div>
              </section>

              {/* Environment Section */}
              <section className="lg:col-span-7 bg-slate-800/30 border border-white/5 p-6 rounded-xl backdrop-blur-sm">
                <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-purple-500 rounded-full shadow-[0_0_8px_rgba(168,85,247,0.5)]"></span>
                  Ambiente de Estúdio
                </h3>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {STUDIO_STYLES.map((studio) => (
                    <button
                      key={studio.id}
                      onClick={() => setSelectedStudio(studio.id)}
                      className={`
                        flex items-start gap-4 p-4 rounded-lg border transition-all text-left group
                        ${selectedStudio === studio.id 
                          ? 'bg-purple-500/10 border-purple-500/40' 
                          : 'bg-transparent border-white/5 hover:border-white/10 hover:bg-white/5'}
                      `}
                    >
                      <div className={`w-12 h-12 rounded-md flex-shrink-0 ${studio.previewClass} shadow-sm mt-0.5`}></div>
                      <div>
                        <h4 className={`text-sm font-semibold ${selectedStudio === studio.id ? 'text-purple-200' : 'text-slate-200'}`}>
                          {studio.name}
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-1 leading-tight">{studio.description}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            </div>

            <div className="flex justify-between items-center pt-6 border-t border-white/5">
              <button 
                onClick={() => setStep(1)}
                className="text-slate-400 hover:text-white text-sm font-medium flex items-center gap-2 px-4 py-2 hover:bg-white/5 rounded-lg transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"></path></svg>
                Voltar
              </button>

              <button
                onClick={handleGenerate}
                className={`
                  px-8 py-3 rounded-lg font-semibold text-sm shadow-xl transition-all
                  bg-white text-black hover:bg-slate-200 hover:scale-[1.01] flex items-center gap-2
                `}
              >
                 <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72Z"></path><path d="m14 7 3 3"></path><path d="M5 6v4"></path><path d="M19 14v4"></path><path d="M10 2v2"></path><path d="M7 8H3"></path><path d="M21 16h-4"></path><path d="M11 3H9"></path></svg>
                 Gerar 4 Renders
              </button>
            </div>
          </div>
        )}

        {/* --- STEP 3: RESULTS (LIVE LOADING) --- */}
        {step === 3 && (
          <div className="animate-fade-in space-y-6">
            
            {/* Header Status - Simplified */}
            {isGenerating && (
              <div className="flex items-center gap-3 bg-blue-500/10 border border-blue-500/20 px-4 py-3 rounded-lg max-w-max mx-auto mb-8">
                   <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse"></div>
                   <p className="text-sm font-medium text-blue-200">
                     Processando: <span className="text-white font-bold">{currentGeneratingView}</span>
                     <span className="opacity-60 text-xs ml-2 font-normal">(Isso pode levar alguns instantes)</span>
                   </p>
              </div>
            )}
            
            {/* The Grid - Fills up one by one */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {results.map((result, idx) => (
                <div key={idx} className={`animate-fade-in animation-delay-${idx * 200}`} onClick={() => result.imageUrl !== 'error' && setZoomedIndex(idx)}>
                  <ResultCard data={result} onZoom={(url) => result.imageUrl !== 'error' && setZoomedIndex(idx)} />
                </div>
              ))}
              
              {/* Skeleton Loader for Next Item */}
              {isGenerating && (
                <div className="animate-pulse bg-white/5 border border-white/5 rounded-xl aspect-video flex flex-col items-center justify-center gap-4">
                   <div className="w-6 h-6 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                   <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Gerando...</span>
                </div>
              )}
            </div>

            {/* Actions (Only show when complete) */}
            {!isGenerating && results.length > 0 && (
              <div className="flex justify-center pt-8 animate-fade-in border-t border-white/5 mt-8">
                 <button 
                   onClick={() => setStep(2)} 
                   className="bg-white/5 hover:bg-white/10 text-white border border-white/10 px-6 py-2.5 rounded-lg text-sm font-medium transition-all flex items-center gap-2"
                 >
                   <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2"/></svg>
                   Nova Variação (Mesmo Carro)
                 </button>
              </div>
            )}
          </div>
        )}

      </main>
    </div>
  );
};

export default App;