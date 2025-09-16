import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Menggabungkan daftar class Tailwind secara aman:
 * - clsx: conditional merge
 * - twMerge: menghapus duplikasi / konflik utilitas (misal: px-2 vs px-4)
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
