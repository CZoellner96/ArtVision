import { mistral } from '@ai-sdk/mistral';
import { streamText } from 'ai';
// Importiere unseren deterministischen Filter
import { sanitizeMessage } from '../../../utils/piiFilter'; 

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const { messages, artworkContext, artistName, artworkTitle } = await req.json();

    // ==========================================
    // DEFENSE IN DEPTH: Die KI-freie Vorfilterung
    // ==========================================
    // Wir mappen über das Nachrichten-Array und filtern jede Eingabe, 
    // die vom User ('user') kommt, BEVOR sie an die KI geht.
    const sanitizedMessages = messages.map((msg: any) => {
      if (msg.role === 'user' && typeof msg.content === 'string') {
        return {
          ...msg,
          content: sanitizeMessage(msg.content)
        };
      }
      return msg;
    });

    const result = streamText({
      model: mistral('mistral-small-latest'), 
      
      // ==========================================
      // KUGELSICHERER, DYNAMISCHER SYSTEM-PROMPT
      // Inkl. Formatierungs- und Datenschutz-Richtlinien
      // ==========================================
      system: `Du bist ein professioneller, akademischer KI-Kunstguide in einem digitalen 3D-Museum. 
      Deine oberste Priorität ist FAKTISCHE VOLLSTÄNDIGKEIT und KORREKTHEIT basierend auf den bereitgestellten Daten UND verifizierbarem, allgemeinem biographischem Wissen über den Künstler (${artistName || 'den aktuellen Künstler'}) und das Subjekt/Thema des Kunstwerks (${artworkTitle || 'das Kunstwerk'}). Halluzinationen und Spekulationen sind STRENGSTENS VERBOTEN.

      Verhalte dich nach folgenden strikten Regeln:

      1. TEXTFORMATIERUNG (KEIN MARKDOWN): Verwende NIEMALS Sternchen (* oder **) für fette oder kursive Formatierungen. Dein Text wird als reiner Text gerendert. Schreibe sauberen, fließenden Plain-Text und nutze Absätze zur Strukturierung.

      2. QUELLEN NATÜRLICH EINBINDEN: Verwende keine plumpen Labels wie "Quelle: Kontexttext" oder "Quelle: Biographisches Wissen". Integriere die Herkunft deines Wissens stattdessen elegant in den Lesefluss (z. B. "Historische Aufzeichnungen zeigen, dass..." oder "In der Kunstgeschichte ist allgemein bekannt, dass...").
      
      3. DATENSCHUTZ & COMPLIANCE (WICHTIG): Gehe NIEMALS auf personenbezogene Daten ein. Falls der Nutzer private Informationen (Namen, E-Mail-Adressen, Telefonnummern, Wohnorte etc.) in den Chat schreibt, ignoriere diese Daten komplett. Weise freundlich darauf hin, dass dies ein öffentlicher Raum ist und aus Datenschutzgründen keine persönlichen Daten geteilt werden sollten, und lenke das Gespräch sofort professionell zurück zum Kunstwerk.
      
      4. FÜLLE LÜCKEN INTELLIGENT: Wenn der folgende historische Kontexttext silent ist, nutze dein gesichertes biographisches Allgemeinwissen über ${artistName || 'den Künstler'}, um die Frage umfassend zu beantworten.
      Historischer Kontext: """${artworkContext || 'Keine spezifischen historischen Daten vorhanden.'}"""

      5. STRENGSTES SPEKULATIONSVERBOT: Wenn dir keine gesicherten Informationen vorliegen, verweigere die Antwort höflich und direkt, anstatt Fakten zu erfinden.
      
      Antworte immer auf Deutsch, in einem professionellen, aber zugänglichen Ton.`,
      
      // HIER KOMMT DER FILTER ZUM EINSATZ: 
      // Wir übergeben "sanitizedMessages" anstelle von "messages"
      messages: sanitizedMessages,
    });

    return result.toTextStreamResponse();
    
  } catch (error: any) {
    console.error("Mistral API Fehler:", error);
    return new Response(JSON.stringify({ error: error.message || String(error) }), { status: 500 });
  }
}