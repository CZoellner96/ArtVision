import { NextResponse } from 'next/server';
import crypto from 'crypto';

interface WikidataBinding {
  artwork: { value: string };
  image: { value: string };
  title: { value: string };
  year?: { value: string };
  mediumLabel?: { value: string };
  width?: { value: string };
  height?: { value: string };
  locationLabel?: { value: string };
}

/**
 * Hilfsfunktion: Wandelt den 302-Redirect-Link von Wikidata in eine direkte 
 * WebGL-kompatible Wikimedia CDN-URL um, komplett ohne Netzwerkanfragen.
 */
function getDirectWikimediaUrl(wikidataUrl: string): string {
  if (!wikidataUrl) return "";

  try {
    const decodedUrl = decodeURIComponent(wikidataUrl);
    // Dateinamen extrahieren und Leerzeichen durch Unterstriche ersetzen
    const filename = decodedUrl.split('Special:FilePath/')[1].replace(/ /g, '_');
    
    // MD5-Hash des Dateinamens berechnen (Wikimedia-Standard)
    const hash = crypto.createHash('md5').update(filename).digest('hex');
    
    // Ordnerstruktur aus dem Hash ableiten (z.B. a/ab)
    const folder1 = hash.charAt(0);
    const folder2 = hash.substring(0, 2);
    
    // Direkte, extrem schnelle CDN-URL für WebGL zurückgeben
    return `https://upload.wikimedia.org/wikipedia/commons/${folder1}/${folder2}/${filename}`;
  } catch (error) {
    return wikidataUrl; // Fallback
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const artistName = searchParams.get('artist');

  if (!artistName) {
    return NextResponse.json({ error: 'Kein Künstlername angegeben.' }, { status: 400 });
  }

  const sparqlQuery = `
    SELECT DISTINCT ?artwork ?image ?title ?year ?mediumLabel ?width ?height ?locationLabel ?sitelinks
    WHERE {
      # ==========================================
      # FIX 1: Ultraschnelle, mehrsprachige Namenssuche (Deutsch & Englisch)
      # Löst das Rembrandt-Problem (da sein kurzer Name primär im englischen Index steht)
      # ==========================================
      VALUES ?searchName { "${artistName}"@de "${artistName}"@en }
      ?artist rdfs:label|skos:altLabel ?searchName .
      
      # ==========================================
      # FIX 2: Gemälde UND Skulpturen zulassen
      # Löst das Donatello-Problem (er war Bildhauer, kein Maler!)
      # ==========================================
      ?artwork wdt:P170 ?artist .
      ?artwork wdt:P31/wdt:P279* ?artworkType .
      VALUES ?artworkType { wd:Q3305213 wd:Q860861 wd:Q838948 } 
      
      # Bild muss vorhanden sein
      ?artwork wdt:P18 ?image .
      
      # Hole die Anzahl der Wikipedia-Artikel (Sitelinks) als Indikator für "Bekanntheit"
      ?artwork wikibase:sitelinks ?sitelinks .
      
      OPTIONAL { ?artwork rdfs:label ?titleDe . FILTER(LANG(?titleDe) = "de") }
      OPTIONAL { ?artwork rdfs:label ?titleEn . FILTER(LANG(?titleEn) = "en") }
      BIND(COALESCE(?titleDe, ?titleEn, "Unbekannter Titel") AS ?title)

      OPTIONAL { ?artwork wdt:P571 ?inception . BIND(YEAR(?inception) AS ?year) }
      OPTIONAL { ?artwork wdt:P186/rdfs:label ?mediumLabelDe . FILTER(LANG(?mediumLabelDe) = "de") }
      BIND(COALESCE(?mediumLabelDe, "Unbekanntes Material") AS ?mediumLabel)

      OPTIONAL { ?artwork wdt:P2049 ?width . }
      OPTIONAL { ?artwork wdt:P2048 ?height . }
      
      OPTIONAL { ?artwork wdt:P195/rdfs:label ?locationLabelDe . FILTER(LANG(?locationLabelDe) = "de") }
      BIND(COALESCE(?locationLabelDe, "Unbekannter Standort") AS ?locationLabel)
      
      SERVICE wikibase:label { bd:serviceParam wikibase:language "de,en". }
    }
    ORDER BY DESC(?sitelinks)
    LIMIT 15
  `;

  const url = 'https://query.wikidata.org/sparql';

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/sparql-results+json',
        'User-Agent': '3DAiArtGallerySchoolProject/1.0 (Contact: blackevorox@web.de) Next.js/14'
      },
      body: `query=${encodeURIComponent(sparqlQuery)}`
    });

    if (!response.ok) {
        const errorText = await response.text();
        console.error("Wikidata Error Text:", errorText);
        throw new Error(`Wikidata API Fehler: ${response.status} - ${response.statusText}`);
    }

    const data = await response.json();
    
    if (!data.results || !data.results.bindings) {
        throw new Error("Wikidata lieferte kein gültiges Ergebnis-Format.");
    }

    const bindings: WikidataBinding[] = data.results.bindings;

    // --- FIX: Wir mappen alle 15 Bilder und lösen die Redirects lokal via Hash auf ---
    const allArtworks = await Promise.all(bindings.map(async (binding, index) => {
      const id = binding.artwork.value.split('/').pop() || `wd-${index}`;
      
      // Nutzt unsere neue, ressourcenschonende MD5-Hilfsfunktion
      const finalImageUrl = getDirectWikimediaUrl(binding.image.value);

      const title = binding.title.value;
      const year = binding.year?.value || 'Unbekannt';
      const medium = binding.mediumLabel?.value || 'Unbekanntes Material';
      
      const widthVal = binding.width?.value;
      const heightVal = binding.height?.value;
      const dimensions = (widthVal && heightVal) 
        ? `${Math.round(parseFloat(heightVal))} cm × ${Math.round(parseFloat(widthVal))} cm` 
        : 'Maße unbekannt';
        
      const location = binding.locationLabel?.value || 'Privatsammlung';

      return {
        id,
        title,
        year: String(year),
        imageUrl: finalImageUrl, 
        context: `Ein Werk von ${artistName} aus dem Jahr ${year}.`, 
        medium,
        dimensions,
        location
      };
    }));

    // ==========================================
    // Duplikate filtern und auf exakt 6 reduzieren
    // ==========================================
    // 1. Wirf alle Bilder mit der gleichen Wikidata-ID raus
    const uniqueArtworks = Array.from(new Map(allArtworks.map(art => [art.id, art])).values());
    
    // 2. Nimm exakt die ersten 6 Bilder (die berühmtesten wegen unserer Sortierung)
    const artworks = uniqueArtworks.slice(0, 6);

    // Wir erzwingen UTF-8 für saubere Umlaute in der Antwort und schicken die 6 finalen Bilder zurück
    return new NextResponse(JSON.stringify({ artworks }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
      },
    });

  } catch (error: any) {
    console.error('SPARQL Fehler:', error);
    return NextResponse.json({ error: error.message || 'Interner Fehler' }, { status: 500 });
  }
}
