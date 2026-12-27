import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const getYouTubeThumbnail = (url: string) => {
  const videoId = extractYouTubeVideoID(url);
  if (videoId) {
    return `https://img.youtube.com/vi/${videoId}/0.jpg`;
  }
  return null;
};

export const extractYouTubeVideoID = (url: string) => {
  console.log("url", url);
  
  // const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|.*[?&]v=|embed\/|v\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
  var regex =
    /^.*(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/))([^#&?]{11}).*/;
  const match = url?.match(regex);
  return match ? match[1] : null;
};

/** Hides every digit except the last 4: 9876543210 -> ******3210 */
export const maskPhone = (phone?: string | number | null) =>
  String(phone ?? '').replace(/\d(?=(?:\D*\d){4})/g, '*');

/**
 * Number for a WhatsApp link: digits only, with the country code. A number
 * saved without one is Indian, so it gets 91.
 * 9876543210, 09876543210, +91 98765-43210 → 919876543210
 */
export const toWhatsAppNumber = (phone?: string | number | null) => {
  const raw = String(phone ?? '');
  const digits = raw.replace(/\D/g, '').replace(/^0+/, '');
  const hasCountryCode = /^\D*\+/.test(raw);
  return digits.length === 10 && !hasCountryCode ? `91${digits}` : digits;
};
