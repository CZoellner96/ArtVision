export interface Artwork {
  id: string;          // Eindeutiger ID-String (z.B. 'rembrandt-nachtwache')
  title: string;       // Name des Gemäldes
  year: string;        // Entstehungsjahr (als String, da oft Schätzungen wie 'ca. 1304')
  imageUrl: string;    // Der direkte Wikimedia-Commons-Link für die R3F-Textur
  context: string;     // Die verifizierte Beschreibung für den KI-System-Prompt
}

export interface Artist {
  id: string;          // Eindeutiger ID-String (z.B. 'rembrandt-van-rijn')
  name: string;        // Name des Künstlers
  epoch: string;       // Die exakte Kunstepoche
  activeYears: string; // Lebens- oder Schaffensdaten
  biography: string;   // Kurzbiografie für das 2D-Overlay
  artworks: Artwork[]; // Ein Array aus den Kunstwerken dieses Künstlers
}