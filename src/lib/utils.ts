import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { LocalizedText, SupportedLang } from '../types/chemical';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function normalizeLang(rawLang: string | undefined): SupportedLang {
  if (!rawLang) return 'vi';
  if (rawLang.startsWith('zh')) return 'zh';
  if (rawLang.startsWith('en')) return 'en';
  return 'vi';
}

export function tText(
  field: LocalizedText | undefined | null,
  lang: string
): string {
  if (!field) return '';
  const key = normalizeLang(lang);
  return field[key] || field.vi;
}

/**
 * Resolves a relative asset path under public/ against Vite's BASE_URL
 * so assets load reliably on both https://user.github.io/repo/ and root custom domains.
 */
export function assetUrl(relativePath: string): string {
  const clean = relativePath.replace(/^\/+/, '');
  const base = import.meta.env.BASE_URL || '/';
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
}
