// Starter content for each page type, in Thai and English.
// Used for a brand-new data/site.json and for "Load starter content" in the editor.
// Everything here still passes through site.js clean() before it is saved.

const T = {
  th: {
    saleName: 'เซลเพจ', lineName: 'หน้า LINE', linksName: 'หน้ารวมลิงก์',
    shop: 'ชื่อร้านหรือสินค้าของคุณ',
    status: 'เปิดรับออเดอร์ทุกวัน',
    order: 'สั่งซื้อ', addLine: 'ติดต่อ LINE',
    featured: 'สินค้าแนะนำ', product: 'สินค้า',
    reviews: 'รีวิวจากลูกค้า', customer: 'ลูกค้า', reviewText: 'บริการดีมาก แนะนำเลย',
    footer: 'ที่อยู่ร้าน · เวลาทำการ',
    lineHeading: 'โปรดเปิด LINE แล้วดำเนินการต่อ',
    lineOpen: 'เปิด LINE', lineGet: 'ดาวน์โหลด LINE',
    yourName: 'ชื่อของคุณ', bio: 'คำอธิบายสั้น ๆ', linkBtn: 'ปุ่มที่',
    main: 'ติดต่อเรา',
  },
  en: {
    saleName: 'Sale page', lineName: 'LINE page', linksName: 'Link hub',
    shop: 'Your shop or product name',
    status: 'Taking orders every day',
    order: 'Order', addLine: 'Contact on LINE',
    featured: 'Featured products', product: 'Product',
    reviews: 'Customer reviews', customer: 'Customer', reviewText: 'Great service, highly recommended.',
    footer: 'Shop address · Opening hours',
    lineHeading: 'Please open LINE to continue',
    lineOpen: 'Open LINE', lineGet: 'Download LINE',
    yourName: 'Your name', bio: 'A short description', linkBtn: 'Button',
    main: 'Contact us',
  },
};

// Default theme per page type (index into views/themes.js): white sale page, green LINE page, black link hub.
const THEME = { sale: 0, line: 4, links: 1, html: 0 };

const LINE_DOWNLOAD = 'https://line.me/download';
const btn = (text, url, extra = {}) => ({ text, url, style: 'solid', effect: 'none', event: 'Lead', ...extra });

function sale(lang) {
  const t = T[lang];
  return {
    sections: [
      { kind: 'logo', size: 'm' },
      { kind: 'duo', layout: 'row', a: btn(t.order, '', { label: 'order' }), b: btn(t.addLine, '', { label: 'line' }) },
      { kind: 'hero', title: t.shop, status: t.status },
      { kind: 'image' },
      { kind: 'main' },
      { kind: 'grid', mode: 'grid', cols: 2, title: t.featured, event: 'ViewContent', items: [{ caption: `${t.product} 1` }, { caption: `${t.product} 2` }] },
      { kind: 'reviews', title: t.reviews, showCount: 3, items: [{ name: `${t.customer} A`, stars: 5, text: t.reviewText }] },
      { kind: 'text', text: t.footer, size: 'small', align: 'center' },
    ],
  };
}

function line(lang) {
  const t = T[lang];
  return {
    heading: t.lineHeading,
    green: { text: t.lineOpen, url: '', event: 'Contact' },
    white: { text: t.lineGet, url: LINE_DOWNLOAD, event: 'Lead' },
  };
}

function links(lang) {
  const t = T[lang];
  return {
    name: t.yourName,
    bio: t.bio,
    buttons: [btn(`${t.linkBtn} 1`, ''), btn(`${t.linkBtn} 2`, '', { style: 'outline' })],
  };
}

function html() {
  return {
    code: '<main style="max-width:480px;margin:40px auto;padding:0 20px;text-align:center">\n  <h1>Hello</h1>\n  <p>Write your own HTML here. Put the main button anywhere with:</p>\n  {{button}}\n</main>\n',
  };
}

function slot(n, type, lang) {
  const t = T[lang];
  return {
    name: { sale: t.saleName, line: t.lineName, links: t.linksName }[type] || type,
    type,
    sale: sale(lang),
    line: line(lang),
    links: links(lang),
    html: html(),
    theme: { id: THEME[type] },
    meta: { lang },
  };
}

// Slot 1 keeps the existing Halo Vision product page; slots 2 and 3 start as a LINE page and link hub.
function initialSite(lang = 'th') {
  const first = slot(1, 'sale', lang);
  first.type = 'product';
  first.name = 'Halo Vision';
  return {
    active: 1,
    button: btn(T[lang].main, '', { label: 'main', color: '#16a34a' }),
    tracking: { pixels: [] },
    slots: [first, slot(2, 'line', lang), slot(3, 'links', lang)],
  };
}

// Starter content for one part of a slot ("sale", "line", "links", "html"), in either language.
function starter(type, lang) {
  lang = T[lang] ? lang : 'th';
  return { sale, line, links, html }[type]?.(lang) ?? null;
}

// Default theme for a page type, used when "Load starter content" also resets the look.
function starterTheme(type) {
  return THEME[type] ?? 0;
}

module.exports = { initialSite, starter, starterTheme };
