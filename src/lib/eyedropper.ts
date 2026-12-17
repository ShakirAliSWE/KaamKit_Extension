interface EyeDropperResult {
  sRGBHex: string
}

interface EyeDropperCtor {
  new (): { open: () => Promise<EyeDropperResult> }
}

export function eyeDropperSupported(): boolean {
  return 'EyeDropper' in window
}

export async function openEyeDropper(): Promise<string> {
  const Dropper = (window as unknown as { EyeDropper: EyeDropperCtor }).EyeDropper
  const result = await new Dropper().open()
  return result.sRGBHex
}
