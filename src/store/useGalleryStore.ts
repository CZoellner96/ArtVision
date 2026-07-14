import { create } from 'zustand';
import artistsData from '../data/knowledge_base.json';

export interface Artwork {
  id: string;
  title: string;
  year: string;
  imageUrl: string;
  context: string;
  medium: string;
  dimensions: string;
  location: string;
  uniqueKey?: string; 
}

export interface Artist {
  id: string;
  name: string;
  epoch: string;
  activeYears: string;
  biography: string;
  artworks: Artwork[];
}

interface GalleryState {
  artists: Artist[];
  currentArtist: Artist | null;
  is3DMode: boolean; 
  // NEU: Ein Status, um in der UI zu zeigen, dass wir gerade Live-Daten holen
  isFetchingWikidata: boolean; 
  
  // Funktion ist jetzt asynchron (gibt ein Promise zurück)
  setCurrentArtist: (id: string | null) => Promise<void>;
  enter3DMode: () => void; 
  exit3DMode: () => void;  
  viewingArtwork: Artwork | null;
  setViewingArtwork: (artwork: Artwork | null) => void;
}

export const useGalleryStore = create<GalleryState>((set) => ({
  artists: artistsData as any, 
  currentArtist: null,
  is3DMode: false, 
  isFetchingWikidata: false,
  viewingArtwork: null, 
  
  // --- FIX: Progressive Loading Logik ---
  setCurrentArtist: async (id) => {
    if (id === null) {
      set({ currentArtist: null, isFetchingWikidata: false });
    } else {
      const baseArtist = (artistsData as Artist[]).find((a) => a.id === id) || null;
      
      if (baseArtist) {
        // 1. Raum SOFORT mit Demo-Daten öffnen und Lade-Status aktivieren
        set({ currentArtist: baseArtist, isFetchingWikidata: true });

        try {
          // 2. Im Hintergrund Live-Daten holen
          const res = await fetch(`/api/wikidata?artist=${encodeURIComponent(baseArtist.name)}`);
          
          if (res.ok) {
            const data = await res.json();
            
            if (data.artworks && data.artworks.length > 0) {
              // 3. SUCCESS! Wir tauschen die Demo-Bilder gegen die echten Wikidata-Bilder aus
              set({ 
                currentArtist: { ...baseArtist, artworks: data.artworks },
                isFetchingWikidata: false 
              });
            } else {
              // Keine Bilder gefunden -> Fallback auf Demo-Bilder
              set({ isFetchingWikidata: false });
            }
          } else {
            set({ isFetchingWikidata: false });
          }
        } catch (error) {
          console.error("Wikidata Fetch Fehler:", error);
          set({ isFetchingWikidata: false }); // Bei Fehler -> Demo-Bilder behalten
        }
      } else {
        set({ currentArtist: null, isFetchingWikidata: false });
      }
    }
  },

  enter3DMode: () => set({ is3DMode: true }),
  exit3DMode: () => set({ is3DMode: false, currentArtist: null, viewingArtwork: null }),  
  setViewingArtwork: (artwork) => set({ viewingArtwork: artwork }),
}));