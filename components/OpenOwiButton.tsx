"use client";

export default function OpenOwiButton() {
  function open() {
    try {
      window.dispatchEvent(new CustomEvent('owi:open', { detail: 'open' }));
    } catch {}
  }
  return (
    <button
      type="button"
      onClick={open}
      className="w-full inline-flex items-center justify-center px-3 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 shadow focus:outline-none focus:ring-2 focus:ring-blue-400"
    >
      Buka Panel Owi
    </button>
  );
}
