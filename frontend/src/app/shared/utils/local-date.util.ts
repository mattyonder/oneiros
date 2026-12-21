export function formatLocalIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function appendTranscriptSegment(currentText: string, transcript: string): string {
  const cleanTranscript = transcript.trim();
  if (!cleanTranscript) return currentText;

  const trimmedCurrent = currentText.trimEnd();
  if (!trimmedCurrent) return cleanTranscript;

  return `${trimmedCurrent} ${cleanTranscript}`;
}
