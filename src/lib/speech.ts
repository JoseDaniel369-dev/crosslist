import { canSpeak } from './device'

/** Reads a text aloud in Spanish; cuts off whatever was being read. */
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
