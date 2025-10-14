// Helper function to convert Float32Array to a WAV file (Blob)
export function float32ToWavBlob(audioData: Float32Array, sampleRate = 16000): Blob {
  const pcm = new Int16Array(audioData.length)
  for (let i = 0; i < audioData.length; i++) {
    const s = Math.max(-1, Math.min(1, audioData[i]))
    pcm[i] = s < 0 ? s * 0x8000 : s * 0x7fff
  }

  const buffer = new ArrayBuffer(44 + pcm.length * 2)
  const view = new DataView(buffer)

  // RIFF chunk descriptor
  writeString(view, 0, "RIFF")
  view.setUint32(4, 36 + pcm.length * 2, true)
  writeString(view, 8, "WAVE")
  // FMT sub-chunk
  writeString(view, 12, "fmt ")
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true) // mono
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  // Data sub-chunk
  writeString(view, 36, "data")
  view.setUint32(40, pcm.length * 2, true)

  // Write the PCM samples
  for (let i = 0; i < pcm.length; i++) {
    view.setInt16(44 + i * 2, pcm[i], true)
  }

  return new Blob([view], { type: "audio/wav" })
}

function writeString(view: DataView, offset: number, string: string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i))
  }
}
