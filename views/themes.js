// The 12 page themes. Each one sets the CSS variables used by public/builder.css:
// bg (may be a gradient), text, card (boxes such as reviews) and accent (default button colour).
// Picking a theme in the editor clears the custom background/text colours and background image.
// The index is what data/site.json stores, so only append new themes at the end.

module.exports = [
  { key: 'light', th: 'ขาวสะอาด', en: 'Clean white', bg: '#ffffff', text: '#111827', card: '#f3f4f6', accent: '#2563eb' },
  { key: 'dark', th: 'ดำพรีเมียม', en: 'Premium black', bg: '#0b0b0f', text: '#f5f5f5', card: '#1a1a22', accent: '#6366f1' },
  { key: 'gold', th: 'ดำทอง', en: 'Black gold', bg: '#0d0b08', text: '#f6e7c1', card: '#1c1810', accent: '#d4a537' },
  { key: 'sky', th: 'ฟ้าสดใส', en: 'Bright sky', bg: '#e0f2fe', text: '#0c4a6e', card: '#ffffff', accent: '#0284c7' },
  { key: 'green', th: 'เขียวสด', en: 'Fresh green', bg: '#ecfdf3', text: '#064e3b', card: '#ffffff', accent: '#06c755' },
  { key: 'pink', th: 'ชมพูพาสเทล', en: 'Pastel pink', bg: '#fdf2f8', text: '#831843', card: '#ffffff', accent: '#db2777' },
  { key: 'purple', th: 'ม่วงไล่สี', en: 'Purple gradient', bg: 'linear-gradient(160deg,#4c1d95,#9333ea)', swatch: '#6d28d9', text: '#ffffff', card: 'rgba(255,255,255,.14)', accent: '#f0abfc' },
  { key: 'orange', th: 'ส้มพลังงาน', en: 'Energy orange', bg: '#fff7ed', text: '#7c2d12', card: '#ffffff', accent: '#ea580c' },
  { key: 'navy', th: 'กรมท่า', en: 'Navy', bg: '#0f172a', text: '#e2e8f0', card: '#1e293b', accent: '#38bdf8' },
  { key: 'red', th: 'แดงเข้ม', en: 'Deep red', bg: '#450a0a', text: '#fee2e2', card: '#7f1d1d', accent: '#f87171' },
  { key: 'cream', th: 'มินิมอลครีม', en: 'Minimal cream', bg: '#faf7f0', text: '#3f3a32', card: '#ffffff', accent: '#8b6f47' },
  { key: 'neon', th: 'นีออน', en: 'Neon', bg: '#050505', text: '#e5e5e5', card: '#111111', accent: '#22d3ee' },
];
