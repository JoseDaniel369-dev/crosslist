import { canSpeak } from './device'

/** Lee un texto en voz alta en español; corta lo que se estuviera leyendo. */
export function speak(text: string): void {
  if (!canSpeak() || !text) return
  const synth = window.speechSynthesis
  synth.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'es-ES'
  utterance.rate = 1.05
  synth.speak(utterance)
}

export function stopSpeaking(): void {
  if (canSpeak()) window.speechSynthesis.cancel()
}
