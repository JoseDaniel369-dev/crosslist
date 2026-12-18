/** Un tic muy corto y suave al meter al carro. Sin archivos: lo sintetiza el navegador. */
let context: AudioContext | null = null

export function tick(): void {
  if (typeof AudioContext === 'undefined') return
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') void context.resume()
    const now = context.currentTime
    const osc = context.createOscillator()
    const gain = context.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(880, now)
    osc.frequency.exponentialRampToValueAtTime(1320, now + 0.06)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1)
    osc.connect(gain).connect(context.destination)
    osc.start(now)
    osc.stop(now + 0.11)
  } catch {
    // Sin audio disponible: no pasa nada.
  }
}
