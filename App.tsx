import React, { useState, useEffect } from 'react';
import { Menu, Wand2 } from 'lucide-react';
import { GenerateResponse, HistoryItem } from './types';
import { generatePrompt } from './services/api';
import { encodeStateToHash, decodeStateFromHash } from './utils/urlUtils';
import InputSection from './components/InputSection';
import ResultSection from './components/ResultSection';
import HistorySidebar from './components/HistorySidebar';

function App() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [currentResult, setCurrentResult] = useState<GenerateResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load history on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem('prompt-maker-history');
      if (stored) {
        setHistory(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Failed to load history", e);
    }

    // Check URL hash for shared state
    const sharedData = decodeStateFromHash();
    if (sharedData) {
      // Cast partial to full if possible, or handle missing fields. 
      // For simplicity, assuming sharedData has enough to display.
      // We fill missing with defaults for safety
      const fullData = {
        prompt: sharedData.prompt || "",
        negative_prompt: sharedData.negative_prompt || "",
        style_tags: sharedData.style_tags || [],
        params: sharedData.params || { aspect_ratio: "1:1", steps: 20, cfg: 7, sampler: "None" },
        variants: sharedData.variants || [],
        used_fallback: false
      } as GenerateResponse;
      setCurrentResult(fullData);
    }
  }, []);

  const addToHistory = (response: GenerateResponse, sourceValue: string, sourceType: 'upload' | 'url') => {
    const newItem: HistoryItem = {
      ...response,
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      sourceType,
      sourceValue
    };

    setHistory(prev => {
      const updated = [newItem, ...prev].slice(0, 10);
      localStorage.setItem('prompt-maker-history', JSON.stringify(updated));
      return updated;
    });
  };

  const handleGenerate = async (file: File | null, url: string, detail: number, preset: string) => {
    setIsLoading(true);
    setError(null);
    setCurrentResult(null);

    try {
      const result = await generatePrompt(file, url, detail, preset);
      setCurrentResult(result);
      
      const sourceName = file ? file.name : (url || "Unknown");
      const sourceType = file ? 'upload' : 'url';
      addToHistory(result, sourceName, sourceType);
      
      // Auto-update URL hash
      encodeStateToHash(result);

    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleHistorySelect = (item: HistoryItem) => {
    setCurrentResult(item);
    setError(null);
    encodeStateToHash(item);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const copyShareLink = () => {
    if (currentResult) {
      encodeStateToHash(currentResult);
      navigator.clipboard.writeText(window.location.href);
      alert("Link copied to clipboard!"); // Simple alert for now, could be a toast
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans text-slate-900">
      
      {/* Sidebar */}
      <HistorySidebar 
        history={history} 
        onSelect={handleHistorySelect} 
        isOpen={sidebarOpen} 
        onClose={() => setSidebarOpen(false)} 
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        
        {/* Header */}
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between shrink-0 z-10">
          <div className="flex items-center gap-3">
             <button 
               onClick={() => setSidebarOpen(!sidebarOpen)}
               className="md:hidden text-slate-500 hover:text-primary p-1"
             >
               <Menu className="w-6 h-6" />
             </button>
             <div className="flex items-center gap-2">
               <div className="bg-primary/10 p-2 rounded-lg text-primary">
                 <Wand2 className="w-5 h-5" />
               </div>
               <div>
                 <h1 className="text-xl font-bold tracking-tight text-slate-800 leading-none">Prompt Maker</h1>
                 <p className="text-xs text-slate-500 font-medium">Image to Prompt Converter</p>
               </div>
             </div>
          </div>
          <div className="hidden sm:block text-xs font-semibold text-slate-400 bg-slate-100 px-3 py-1.5 rounded-full">
            Local & Open Source
          </div>
        </header>

        {/* Scrollable Area */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar">
          <div className="max-w-4xl mx-auto space-y-8 pb-12">
            
            <div className="text-center mb-10 mt-4">
              <h2 className="text-3xl md:text-4xl font-extrabold text-slate-800 mb-3 tracking-tight">
                Create Perfect Prompts <span className="text-primary">Instantly</span>
              </h2>
              <p className="text-lg text-slate-500 max-w-2xl mx-auto">
                Upload an image or paste a URL to generate detailed, style-aware prompts for Stable Diffusion, Midjourney, and more using local vision AI.
              </p>
            </div>

            <InputSection onGenerate={handleGenerate} isLoading={isLoading} />

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-3 animate-fade-in">
                <span className="font-bold">Error:</span> {error}
              </div>
            )}

            {currentResult && (
              <ResultSection data={currentResult} onCopyLink={copyShareLink} />
            )}
            
            {!currentResult && !isLoading && !error && (
               <div className="text-center py-20 opacity-40">
                 <p className="text-sm font-medium uppercase tracking-widest text-slate-400">Waiting for input...</p>
               </div>
            )}

            <footer className="pt-12 text-center">
              <p className="text-xs font-medium text-slate-400">Made by Mohtasham Raza</p>
            </footer>

          </div>
        </main>

      </div>
    </div>
  );
}

export default App;
