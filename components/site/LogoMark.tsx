import { publicUrl } from "@/lib/media/storage";

interface Props {
  size?: number;
  customLogoPath?: string | null;
}

export function LogoMark({ size = 36, customLogoPath }: Props) {
  if (customLogoPath) {
    const url = publicUrl(customLogoPath);
    if (url) {
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt=""
          width={size}
          height={size}
          className="object-contain"
          style={{ width: size, height: size }}
        />
      );
    }
  }
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-label="Energiskap Tjörn" role="img">
      <circle cx="24" cy="24" r="22" fill="#F5EEE0" stroke="#1E5B7A" strokeWidth="2" />
      <circle cx="33" cy="17" r="4.5" fill="#E8A33D" />
      <path d="M 7 29 Q 13 23, 20 27 T 34 28 T 42 26" stroke="#2F7A62" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d="M 10 34 Q 18 31, 26 34 T 40 34" stroke="#1E5B7A" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <rect x="22" y="32" width="4" height="8" fill="#E8A33D" />
    </svg>
  );
}
