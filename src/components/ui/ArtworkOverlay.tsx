'use client';

import { useEffect, useState, useRef } from 'react';
import { useGalleryStore } from '../../store/useGalleryStore';

export default function ArtworkOverlay() {
  const { viewingArtwork, setViewingArtwork, currentArtist } = useGalleryStore();
  const [wikiText, setWikiText] = useState<string>("");
  const [isWikiLoading, setIsWikiLoading] = useState<boolean>(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const [inputValue, setInputValue] = useState("");
  const [messages, setMessages] = useState<{role: string, content: string}[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (viewingArtwork) {
      document.exitPointerLock?.();
      const timer = setTimeout(() => inputRef.current?.focus(), 250);
      return () => clearTimeout(timer);
    }
  }, [viewingArtwork]);

  useEffect(() => {
    if (!viewingArtwork) return;
    
    setIsWikiLoading(true);
    fetch(`https://de.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(viewingArtwork.title)}`)
      .then(res => res.json())
      .then(data => setWikiText(data.extract || viewingArtwork.context || "Keine historischen Fakten auf Wikipedia gefunden."))
      .catch(() => setWikiText("Fehler beim Laden der Daten."))
      .finally(() => setIsWikiLoading(false));
  }, [viewingArtwork]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;

    const userMsg = inputValue;
    setInputValue("");
    setErrorMsg("");
    setIsLoading(true);

    const newMessages = [...messages, { role: 'user', content: userMsg }];
    setMessages(newMessages);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          messages: newMessages, 
          artworkContext: wikiText,
          artistName: currentArtist?.name,
          artworkTitle: viewingArtwork?.title 
        })
      });

      if (!response.ok) throw new Error("Netzwerkantwort war nicht ok");

      setMessages(prev => [...prev, { role: 'assistant', content: "" }]);

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let aiText = "";

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          aiText += decoder.decode(value, { stream: true });
          
          setMessages(prev => {
            const updated = [...prev];
            updated[updated.length - 1].content = aiText;
            return updated;
          });
        }
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Verbindungsfehler");
    } finally {
      setIsLoading(false);
    }
  };

  if (!viewingArtwork) return null;

  return (
    <div 
      className="absolute inset-0 z-[100] flex bg-black/85 backdrop-blur-sm animate-in fade-in duration-500 ease-out"
      onPointerDown={(e) => e.stopPropagation()} 
      onClick={(e) => e.stopPropagation()}
    >
      <button 
        onClick={() => setViewingArtwork(null)}
        className="absolute top-8 right-8 text-white/60 hover:text-white text-5xl font-light z-50 transition-colors cursor-pointer"
      >
        &times;
      </button>

      {/* ✨ ANIMATION FÜR DAS BILD: Weiches Einzoomen */}
      <div className="w-2/3 p-12 flex items-center justify-center relative animate-in zoom-in-95 duration-700 ease-out">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img 
          src={viewingArtwork.imageUrl} 
          alt={viewingArtwork.title}
          className="max-h-full max-w-full object-contain shadow-[0_0_50px_rgba(0,0,0,0.8)] rounded-sm"
        />
      </div>

      {/* ✨ ANIMATION FÜR DAS CHAT-PANEL: Gleitet von rechts rein */}
      <div className="w-1/3 bg-gray-900/95 border-l border-white/10 p-12 flex flex-col h-full relative shadow-[-20px_0_50px_rgba(0,0,0,0.5)] overflow-hidden animate-in slide-in-from-right-12 duration-500 ease-out">
        
        <div className="mb-6 shrink-0">
          <p className="text-cyan-400 tracking-[0.2em] uppercase text-xs font-mono mb-2">
            {viewingArtwork.year}
          </p>
          <h2 className="text-3xl font-light text-white mb-4">
            {viewingArtwork.title}
          </h2>
          <div className="text-gray-400 leading-relaxed text-sm max-h-32 overflow-y-auto scrollbar-thin">
            {isWikiLoading ? "Lade historische Fakten..." : wikiText}
          </div>
        </div>

        <div className="flex-1 flex flex-col border border-dashed border-white/20 rounded-xl p-5 bg-white/5 overflow-hidden">
          <div className="text-center mb-4 shrink-0">
            <p className="text-white/60 text-xs tracking-wider uppercase font-mono">
              KI-Kunstguide
            </p>
          </div>

          <div className="flex-1 overflow-y-auto space-y-4 pr-1 mb-4 scrollbar-thin">
            {messages.length === 0 && (
              <div className="bg-white/5 border border-white/10 rounded-lg p-4 text-sm text-gray-300 max-w-[90%] shadow-sm animate-in fade-in duration-500">
                Hallo! Stelle mir gerne Fragen zu diesem Kunstwerk.
              </div>
            )}
            
            {messages.map((m, i) => (
              <div 
                key={i} 
                /* ✨ ANIMATION FÜR NACHRICHTEN: Gleiten von unten rein */
                className={`p-3 rounded-lg text-sm max-w-[90%] shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-300 ease-out ${
                  m.role === 'user' 
                    ? 'bg-cyan-900/30 text-cyan-100 border border-cyan-800/30 ml-auto' 
                    : 'bg-white/5 border border-white/10 text-gray-300 mr-auto whitespace-pre-wrap'
                }`}
              >
                {m.content}
              </div>
            ))}

            {errorMsg && (
              <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-3 rounded-lg text-sm mt-4 animate-in fade-in">
                <strong>Fehler:</strong> {errorMsg}
              </div>
            )}
          </div>

          <form 
            onSubmit={sendMessage} 
            className="mt-auto shrink-0 flex gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            <input 
              ref={inputRef}
              type="text"
              value={inputValue} 
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => e.stopPropagation()} 
              disabled={isLoading}
              placeholder={isLoading ? "KI denkt nach..." : "Frage etwas zum Kunstwerk..."} 
              className="flex-1 bg-black/40 border border-white/10 rounded-lg p-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500 transition-colors disabled:opacity-50"
            />
            <button 
              type="submit" 
              disabled={isLoading || !inputValue.trim()} 
              className="bg-cyan-600/30 border border-cyan-500/30 text-cyan-400 px-4 rounded-lg hover:bg-cyan-600/50 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? "..." : "Senden"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}