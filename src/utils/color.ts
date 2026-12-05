export function withAlpha(hex: string, alpha: number): string {
  const clamped = Math.max(0, Math.min(1, alpha));
  if (!hex.startsWith('#') || hex.length !== 7) return hex;
  return `${hex}${Math.round(clamped * 255).toString(16).padStart(2, '0')}`;
}

export function readableForeground(hex: string): string {
  if (!/^#[\da-f]{6}$/i.test(hex)) return '#FFFFFF';

  const linearChannel = (index: number): number => {
    const channel = Number.parseInt(hex.slice(index, index + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * linearChannel(1) + 0.7152 * linearChannel(3) + 0.0722 * linearChannel(5);
  const darkContrast = (luminance + 0.05) / (0.017 + 0.05);
  const lightContrast = 1.05 / (luminance + 0.05);

  return darkContrast >= lightContrast ? '#15240F' : '#FFFFFF';
}
