'use client';

import { useEffect } from 'react';
import { useGalleryStore } from '../store/useGalleryStore';
import GalleryScene from '../components/3d/GalleryScene';
import ArtworkOverlay from '../components/ui/ArtworkOverlay'; // <-- NEU: Import der echten Komponente

// --- DATEN FÜR DIE TIMELINE ---
const epochYears: Record<string, string> = {
  "Mittelalter": "ca. 1250 – 1450",
  "Renaissance": "ca. 1400 – 1600",
  "Barock": "ca. 1600 – 1750",
  "Rokoko": "ca. 1720 – 1780",
  "Romantik": "ca. 1790 – 1850",
  "Realismus": "ca. 1840 – 1880",
  "Impressionismus": "ca. 1860 – 1900",
  "Postimpressionismus": "ca. 1880 – 1905",
};

const generateStars = (count: number) => {
  const stars = [];
  let seed = 1;
  const random = () => {
    const x = Math.sin(seed++) * 10000;
    return x - Math.floor(x);
  };
  for (let i = 0; i < count; i++) {
    stars.push({
      id: i,
      top: `${Math.floor(random() * 100)}%`,
      left: `${Math.floor(random() * 100)}%`,
      size: Math.floor(random() * 2) + 1,
      delay: Math.floor(random() * 5),
    });
  }
  return stars;
};

const starField = generateStars(140);

export default function Home() {
  const { 
    currentArtist, 
    artists, 
    setCurrentArtist, 
    is3DMode, 
    enter3DMode, 
    exit3DMode, 
    viewingArtwork, 
    setViewingArtwork 
  } = useGalleryStore();

  // Tastatur-Listener zum Schließen des Overlays via ESC oder ENTER
  useEffect(() => {
    if (!viewingArtwork) return;
    
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        setViewingArtwork(null);
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewingArtwork, setViewingArtwork]);

  const epochColors = [
    'bg-purple-600/30 border-purple-500 text-purple-400', 
    'bg-emerald-600/30 border-emerald-500 text-emerald-400', 
    'bg-blue-600/30 border-blue-500 text-blue-400', 
    'bg-amber-600/30 border-amber-500 text-amber-400', 
    'bg-rose-600/30 border-rose-500 text-rose-400', 
    'bg-cyan-600/30 border-cyan-500 text-cyan-400', 
    'bg-indigo-600/30 border-indigo-500 text-indigo-400', 
    'bg-teal-600/30 border-teal-500 text-teal-400'
  ];

  const allowedEpochs = Object.keys(epochYears);
  const filteredArtists = artists.filter(a => allowedEpochs.includes(a.epoch));
  const uniqueEpochs = Array.from(new Set(filteredArtists.map(a => a.epoch)));
  
  const groupedByEpoch = uniqueEpochs.map((epoch) => ({
    name: epoch,
    artists: filteredArtists.filter(a => a.epoch === epoch)
  }));

  let globalArtistIndex = 0;

  const getInitials = (name: string) => {
    if (!name) return '??';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  // ==========================================
  // 3D MODUS & OVERLAY LOGIK
  // ==========================================
  if (is3DMode) {
    return (
      <main className="relative h-screen w-screen bg-black overflow-hidden font-sans text-white">
        <GalleryScene />
        
        {/* UI-Steuerungselemente der Galerie */}
        {!viewingArtwork && (
          <>
            <div className="absolute top-8 left-8 z-50">
              <button 
                onClick={exit3DMode} 
                className="px-6 py-2 bg-gray-900/80 border border-white/20 rounded-full hover:bg-gray-800 transition-colors backdrop-blur-md"
              >
                ← Zurück zur Übersicht
              </button>
            </div>
            <div className="absolute top-8 right-8 z-50 text-right pointer-events-none">
              <h2 className="text-2xl font-light tracking-widest">{currentArtist?.name}</h2>
              <p className="text-cyan-400 text-sm uppercase tracking-widest">{currentArtist?.epoch}</p>
            </div>
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-50 text-white/50 text-sm tracking-widest font-mono pointer-events-none">
              [WASD] BEWEGEN • [ENTER] BILD BETRACHTEN
            </div>
          </>
        )}

        {/* ECHTES OVERLAY: Hier rufen wir jetzt unsere richtige Datei auf! */}
        <ArtworkOverlay />
      </main>
    );
  }

  // --- RENDERING DES 2D ZEITSTRAHLS ---
  return (
    <main className="relative h-screen w-screen bg-black overflow-hidden font-sans text-white">
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-900/20 via-black to-black"></div>
        {starField.map((star) => (
          <div key={`star-${star.id}`} className="absolute bg-white rounded-full animate-pulse" style={{ top: star.top, left: star.left, width: `${star.size}px`, height: `${star.size}px`, animationDelay: `${star.delay}s`, opacity: star.size > 1 ? 0.8 : 0.4 }} />
        ))}
      </div>

      <header className="absolute top-8 left-0 w-full text-center z-20 pointer-events-none">
        <h1 className="text-2xl md:text-3xl font-light tracking-[0.4em] text-white/60 uppercase">Kosmos der Kunst</h1>
      </header>

      <div className="absolute inset-0 z-10 overflow-x-auto overflow-y-hidden hide-scrollbar flex items-center">
        <div className="relative min-w-max flex items-center px-48 h-full">
          <div className="absolute left-0 right-0 h-[2px] bg-cyan-900/40 top-1/2 -translate-y-1/2 z-0"></div>

          <div className="flex gap-4 relative z-10">
            {groupedByEpoch.map((epochGroup, epochIdx) => {
              const comboColor = epochColors[epochIdx % epochColors.length];
              const [bgClass, borderClass, textAccentClass] = comboColor.split(' ');

              return (
                <div key={`epoch-${epochIdx}`} className={`relative flex flex-col justify-center px-6 py-12 rounded-2xl border ${borderClass} ${bgClass} backdrop-blur-sm transition-all duration-300 shadow-[0_0_20px_rgba(0,0,0,0.5)]`}>
                  <div className="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 z-30 pointer-events-none text-center bg-black/90 px-4 py-1.5 rounded-full border border-white/10 min-w-[140px] shadow-md">
                    <p className={`text-[11px] font-bold uppercase tracking-widest ${textAccentClass}`}>{epochGroup.name}</p>
                    <p className="text-[9px] font-medium text-white/50 mt-0.5 tracking-wider">{epochYears[epochGroup.name] || ""}</p>
                  </div>

                  <div className="flex gap-20 md:gap-24 relative z-10">
                    {epochGroup.artists.map((artist) => {
                      const isTop = globalArtistIndex % 2 === 0;
                      globalArtistIndex++;
                      const isActive = currentArtist?.id === artist.id;

                      return (
                        <div key={`artist-${artist.id}`} className="relative w-24 flex justify-center shrink-0 group">
                          {isTop ? (
                            <div className="absolute bottom-1/2 mb-8 flex flex-col items-center">
                              <button onClick={() => setCurrentArtist(artist.id)} className="relative flex flex-col items-center justify-center z-20">
                                <span className={`absolute -top-7 whitespace-nowrap text-xs tracking-wider transition-all duration-300 drop-shadow-lg ${isActive ? 'text-cyan-300 font-bold scale-105' : 'text-gray-400 group-hover:text-white group-hover:scale-105'}`}>{artist.name}</span>
                                <div className={`w-16 h-16 md:w-20 md:h-20 rounded-full overflow-hidden relative ring-2 transition-all duration-300 bg-neutral-900 flex items-center justify-center ${isActive ? 'ring-cyan-400 scale-125 shadow-[0_0_25px_rgba(34,211,238,0.6)]' : 'ring-white/10 group-hover:ring-white/60 group-hover:scale-110'}`}>
                                  {artist.artworks[0]?.imageUrl ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={artist.artworks[0].imageUrl} alt={artist.name} className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${isActive ? 'opacity-100' : 'opacity-60 group-hover:opacity-100'}`} />
                                  ) : (
                                    <div className="flex w-full h-full items-center justify-center text-sm font-semibold tracking-wider text-white/40 bg-neutral-900">{getInitials(artist.name)}</div>
                                  )}
                                </div>
                              </button>
                              <div className={`w-0 h-16 md:h-20 border-l-[2px] border-dashed transition-all duration-300 mt-2 ${isActive ? 'border-cyan-400' : `border-white/20 group-hover:${borderClass}`}`}></div>
                            </div>
                          ) : (
                            <div className="absolute top-1/2 mt-8 flex flex-col items-center">
                              <div className={`w-0 h-16 md:h-20 border-l-[2px] border-dashed transition-all duration-300 mb-2 ${isActive ? 'border-cyan-400' : `border-white/20 group-hover:${borderClass}`}`}></div>
                              <button onClick={() => setCurrentArtist(artist.id)} className="relative flex flex-col items-center justify-center z-20">
                                <div className={`w-16 h-16 md:w-20 md:h-20 rounded-full overflow-hidden relative ring-2 transition-all duration-300 bg-neutral-900 flex items-center justify-center ${isActive ? 'ring-cyan-400 scale-125 shadow-[0_0_25px_rgba(34,211,238,0.6)]' : 'ring-white/10 group-hover:ring-white/60 group-hover:scale-110'}`}>
                                  {artist.artworks[0]?.imageUrl ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={artist.artworks[0].imageUrl} alt={artist.name} className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${isActive ? 'opacity-100' : 'opacity-60 group-hover:opacity-100'}`} />
                                  ) : (
                                    <div className="flex w-full h-full items-center justify-center text-sm font-semibold tracking-wider text-white/40 bg-neutral-900">{getInitials(artist.name)}</div>
                                  )}
                                </div>
                                <span className={`absolute -bottom-7 whitespace-nowrap text-xs tracking-wider transition-all duration-300 drop-shadow-lg ${isActive ? 'text-cyan-300 font-bold scale-105' : 'text-gray-400 group-hover:text-white group-hover:scale-105'}`}>{artist.name}</span>
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {currentArtist && (
        <div className="absolute inset-0 z-50 pointer-events-none flex items-center justify-center bg-black/70 backdrop-blur-md transition-all duration-500">
          <div className="pointer-events-auto bg-gray-900 border border-white/10 p-10 rounded-2xl text-center max-w-lg shadow-[0_0_50px_rgba(0,0,0,1)]">
            <p className="text-cyan-400 text-sm tracking-[0.2em] uppercase mb-2">Quanten-Port: Bereit</p>
            <h2 className="text-4xl font-light text-white mb-6">{currentArtist.name}</h2>
            <p className="text-gray-400 text-sm mb-10 leading-relaxed">
              Verbindung zum 3D-Raum der Epoche <span className="text-white font-medium">[{currentArtist.epoch}]</span> wird hergestellt...
            </p>
            <div className="flex gap-4 justify-center">
              <button onClick={() => setCurrentArtist(null)} className="px-6 py-3 rounded-lg border border-gray-600 text-gray-300 hover:bg-gray-800 transition-colors">Abbrechen</button>
              <button onClick={() => enter3DMode()} className="px-8 py-3 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-medium tracking-wide shadow-[0_0_15px_rgba(8,145,178,0.6)] transition-all hover:scale-105">
                3D Galerie Betreten
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}