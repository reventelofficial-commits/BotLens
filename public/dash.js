// Back office for the page builder. One page, hash routes:
//   #/overview  #/pages  #/button  #/pixel  #/guide  #/edit/1..3
// Loads data/site.json through /api/site, edits it in memory and saves it back with PUT.
// Interface text is in Thai and English (toggle at the top, remembered in localStorage).

// ---------- Text ----------
const I18N = {
  en: {
    appTitle: 'BotLens', viewSite: 'View site ↗',
    liveNow: 'Live', lensTitle: 'Today', humans: 'Human visits', botHits: 'Bot requests', uniqueShort: 'unique',
    botShare: '{p}% of today\'s requests were bots and were kept out of your numbers.', noTraffic: 'No traffic yet today. Share your link to start counting.',
    week: 'Last 7 days', people: 'People', bots: 'Bots', livePage: 'Live page', openSite: 'Open site ↗', siteSettings: 'Site address',
    switchHint: 'One page is live at a time. Switching is instant.',
    nav_overview: 'Overview', nav_pages: 'Pages', nav_button: 'Main button', nav_pixel: 'Pixel & CAPI', nav_guide: 'Guide', nav_product: 'Product page',
    loading: 'Loading…', saving: 'Saving…', saved: 'Saved ✓', unsaved: 'Unsaved changes', saveFailed: 'Save failed', save: 'Save',
    siteUrl: 'Site URL', siteUrlHint: 'Your public address (https://…). Used for share previews and the canonical link.',
    livePages: 'Pages', livePagesHint: 'Press "Make live" to change what visitors see at your URL. Only one page is live at a time.',
    live: 'Live', makeLive: 'Make live', edit: 'Edit', preview: 'Preview', clicks: 'clicks',
    type_sale: 'Sale page', type_line: 'LINE page', type_links: 'Link hub', type_html: 'Custom HTML', type_product: 'Product page (Halo Vision)',
    stats: 'Stats', statsHint: 'A visit counts once per 30 minutes per browser · previews and known bots are not counted · Thai time',
    visitsToday: 'Visitors today', unique: 'unique', clicksToday: 'Clicks today', allButtons: 'all buttons', totalVisits: 'All visitors', fromFb: 'from Facebook',
    ctr: 'Clicks per visit', last7: 'Last 7 days', last30: 'Last 30 days', botsBlocked: 'Bots kept out', botsHint: 'crawlers & scripts, all time',
    chart7: 'Visitors, last 7 days', dailyClicks: 'Daily', date: 'Date', visits: 'Visits', byButton: 'Clicks by button (30 days)', noClicks: 'No clicks yet.',
    statsNote: 'Counted from taps on the live page. It does not confirm a sale or sign-up, and it is not a number confirmed by Meta.',
    btnTitle: 'Main button (shared by all pages)', btnHint: 'Used in the sale page through the "Main button" section and in custom HTML with {{button}}. Every tap is counted and sent to the Pixel.',
    text: 'Text', link: 'Link', linkHint: 'Starts with https://, http://, tel:, mailto: or line://', event: 'Event sent to Pixel', color: 'Button colour', textColor: 'Text colour',
    style: 'Style', solid: 'Solid', outline: 'Outline', effect: 'Effect', fx_none: 'None', fx_pulse: 'Pulse', fx_bounce: 'Bounce', fx_shake: 'Shake',
    statsName: 'Name in stats', statsNameHint: 'Optional, defaults to the button text', themeColour: 'Theme colour', show: 'Show',
    pixelTitle: 'Meta Pixel', pixelIds: 'Pixel IDs (one per line, up to 10)', pixelHint: 'Find it in Meta Events Manager → Data sources. Every page sends PageView, and each button sends its own event when tapped.',
    capiTitle: 'Conversions API (CAPI)', capiHint: 'Also sends events from the server, so they still count when a browser blocks the Pixel. Uses the same event ID as the Pixel, so Meta does not count twice. Bots are never sent.',
    token: 'Access token', tokenSet: 'A token is saved. Leave empty to keep it.', tokenClear: 'Remove saved token', testCode: 'Test event code (optional)', testHint: 'Use it with Events Manager → Test events, then remove it.',
    lastStatus: 'Last result', never: 'Nothing sent yet', ok: 'OK', failed: 'Failed',
    back: '← Back', tab_content: 'Content', tab_theme: 'Theme & colours', tab_share: 'Title & sharing', tab_settings: 'Page settings',
    pageName: 'Page name (only you see it)', pageType: 'Page type', pageTypeHint: 'You can switch any time. Each type keeps its own content.',
    pageLang: 'Page language', loadStarter: 'Load starter content', loadStarterConfirm: 'Replace this page type\'s content with starter content?',
    starterTh: 'Thai starter', starterEn: 'English starter',
    themeHint: 'Picking a theme clears your own background colour, text colour and background image.', bgColour: 'Background colour', bgImage: 'Background image',
    tabTitle: 'Browser tab title', ogTitle: 'Title when shared', ogDesc: 'Description when shared', ogImage: 'Share image', ogImageHint: '1200 × 630 recommended',
    upload: 'Upload', remove: 'Remove', imageHint: 'PNG, JPG, WebP or GIF, up to 4 MB', uploading: 'Uploading…',
    addSection: '＋ Add section…', moveUp: 'Move up', moveDown: 'Move down', del: 'Delete', addImage: '＋ Add image', addItem: '＋ Add', addButton: '＋ Add button',
    sec_logo: 'Logo', sec_duo: 'Button pair (e.g. Order + LINE)', sec_hero: 'Headline (hero)', sec_text: 'Text', sec_image: 'Image / GIF button',
    sec_button: 'Button', sec_slider: 'Image slider', sec_grid: '▦ Image grid / carousel', sec_numbers: 'Highlight numbers', sec_reviews: 'Reviews', sec_main: 'Main button (shared)',
    size: 'Size', small: 'Small', medium: 'Medium', large: 'Large', layout: 'Layout', row: '↔ Side by side', col: '↕ Stacked', left: 'Left button', right: 'Right button',
    headline: 'Headline', statusLine: 'Status line (green dot)', h1: 'Big heading', h2: 'Sub heading', p: 'Normal', smallText: 'Small', align: 'Align', center: 'Centre', alignLeft: 'Left',
    imageLink: 'Link when tapped (optional)', mode: 'Display', grid: '▦ Grid', carousel: '⇆ Carousel', columns: 'Columns', title: 'Title (optional)', desc: 'Text under title (optional)',
    caption: 'Caption', sub: 'Second line (optional)', value: 'Number', label: 'Label', reviewsShow: 'Show', showAll: 'All reviews', showRandom: 'Random {n}',
    name: 'Name', stars: 'Stars', review: 'Review', mainNote: 'Shows the shared main button. Edit it under "Main button".',
    lineHeading: 'Heading', lineLogo: 'Logo (optional)', lineLogoHint: 'Shown above the heading. Without one, a green chat icon is shown.', reviewImage: 'Photo (optional)', greenBtn: 'Green button (opens LINE)', whiteBtn: 'White button (get LINE)',
    avatar: 'Profile picture', profileName: 'Profile name', bio: 'Text under profile', slides: 'Image slider (up to 12)', linkButtons: 'Link buttons (up to 60)', footer: 'Footer text',
    htmlCode: 'Your HTML', htmlHint: 'Body content only. Put {{button}} where the main button should go. Pixel and tracking are added for you.',
    productNote: 'This page uses the Halo Vision product layout. Edit its text in the product editor.', openProduct: 'Open product editor →',
    guideTitle: 'Guide',
    guide: [
      ['Choose the live page', 'Go to Overview or Pages and press "Make live" on the page you want. Your URL switches to it right away.'],
      ['Edit a page', 'Press "Edit", pick the page type in Page settings, change the content and watch the phone preview on the right. Press Save (or Cmd/Ctrl+S).'],
      ['Sale page sections', 'Each section has a "Show" box and ↑ ↓ buttons to reorder. Add more with "Add section".'],
      ['Images', 'Upload PNG, JPG, WebP or GIF up to 4 MB. Images are stored on your server under /uploads.'],
      ['Links', 'Links must start with https://, http://, tel:, mailto: or line://. Test them on the live page.'],
      ['Themes', '12 themes. Picking a new theme clears your own colours and background image.'],
      ['Pixel & CAPI', 'Add Pixel IDs, then pick each button\'s event in the editor. For CAPI add an access token and check with a test event code.'],
      ['Bots', 'Known crawlers (Facebook, Google, Bing, link previewers, scripts, headless browsers) get the same page as people but are never counted as visits or sent to Meta.'],
      ['Stats', 'See Overview. A visit counts once per 30 minutes per browser. Previews are not counted.'],
    ],
  },
  th: {
    appTitle: 'BotLens', viewSite: 'ดูเว็บไซต์ ↗',
    liveNow: 'ออนไลน์', lensTitle: 'วันนี้', humans: 'ผู้เข้าชมจริง', botHits: 'คำขอจากบอท', uniqueShort: 'ไม่ซ้ำ',
    botShare: '{p}% ของคำขอวันนี้มาจากบอท และไม่ถูกนับในสถิติของคุณ', noTraffic: 'วันนี้ยังไม่มีผู้เข้าชม แชร์ลิงก์เพื่อเริ่มนับ',
    week: '7 วันล่าสุด', people: 'คน', bots: 'บอท', livePage: 'หน้าที่แสดงอยู่', openSite: 'เปิดเว็บไซต์ ↗', siteSettings: 'ที่อยู่เว็บไซต์',
    switchHint: 'แสดงได้ทีละหน้า เปลี่ยนแล้วมีผลทันที',
    nav_overview: 'ภาพรวม', nav_pages: 'หน้าเว็บ', nav_button: 'ปุ่มหลัก', nav_pixel: 'Pixel และ CAPI', nav_guide: 'คู่มือ', nav_product: 'หน้าสินค้า',
    loading: 'กำลังโหลด…', saving: 'กำลังบันทึก…', saved: 'บันทึกแล้ว ✓', unsaved: 'ยังไม่ได้บันทึก', saveFailed: 'บันทึกไม่สำเร็จ', save: 'บันทึก',
    siteUrl: 'URL ของเว็บไซต์', siteUrlHint: 'ที่อยู่เว็บจริง (https://…) ใช้กับภาพตอนแชร์และลิงก์ canonical',
    livePages: 'หน้าที่ใช้งาน', livePagesHint: 'กด "แสดงหน้านี้" เพื่อเปลี่ยนสิ่งที่ผู้เข้าชมเห็นที่ URL เดิม แสดงได้ทีละหน้า',
    live: 'กำลังแสดง', makeLive: 'แสดงหน้านี้', edit: 'แก้ไข', preview: 'ดูตัวอย่าง', clicks: 'คลิก',
    type_sale: 'เซลเพจ', type_line: 'หน้าเปิด LINE', type_links: 'หน้ารวมลิงก์', type_html: 'โค้ด HTML เอง', type_product: 'หน้าสินค้า (Halo Vision)',
    stats: 'สถิติ', statsHint: 'นับ 1 ครั้งต่อการเข้าชม 1 รอบ (เปิดซ้ำภายใน 30 นาทีไม่นับเพิ่ม) · ไม่รวมหน้าตัวอย่างและบอท · เวลาไทย',
    visitsToday: 'ผู้เข้าชมวันนี้', unique: 'ไม่ซ้ำ', clicksToday: 'คลิกวันนี้', allButtons: 'ทุกปุ่มรวมกัน', totalVisits: 'ผู้เข้าชมทั้งหมด', fromFb: 'มาจาก Facebook',
    ctr: 'คลิกต่อการเข้าชม', last7: '7 วันล่าสุด', last30: '30 วันล่าสุด', botsBlocked: 'บอทที่กันออก', botsHint: 'crawler และสคริปต์ ทั้งหมด',
    chart7: 'ผู้เข้าชมย้อนหลัง 7 วัน', dailyClicks: 'รายวัน', date: 'วันที่', visits: 'เข้าชม', byButton: 'คลิกแยกตามปุ่ม (30 วัน)', noClicks: 'ยังไม่มีคลิก',
    statsNote: 'นับจากการกดปุ่มบนหน้าเว็บจริง ไม่ได้ยืนยันว่าลูกค้าสมัครหรือซื้อสำเร็จ และไม่ใช่ยอดที่ยืนยันจาก Meta',
    btnTitle: 'ปุ่มหลัก (ใช้ร่วมกันทุกหน้า)', btnHint: 'ใช้ในเซลเพจผ่านหมวด "ปุ่มหลัก" และในหน้าโค้ด HTML ผ่าน {{button}} ทุกการกดจะนับสถิติและส่ง event ไปที่ Pixel',
    text: 'ข้อความบนปุ่ม', link: 'ลิงก์เมื่อกด', linkHint: 'ขึ้นต้นด้วย https://, http://, tel:, mailto: หรือ line://', event: 'Event ที่ส่งไป Pixel', color: 'สีปุ่ม', textColor: 'สีข้อความบนปุ่ม',
    style: 'รูปแบบปุ่ม', solid: 'สีทึบ', outline: 'เส้นขอบ', effect: 'เอฟเฟกต์', fx_none: 'ไม่มี', fx_pulse: 'ขยายและย่อ', fx_bounce: 'เด้ง', fx_shake: 'สั่น',
    statsName: 'ชื่อเรียกในสถิติ', statsNameHint: 'ไม่บังคับ ถ้าว่างจะใช้ข้อความบนปุ่ม', themeColour: 'ใช้สีของธีม', show: 'แสดง',
    pixelTitle: 'Meta Pixel', pixelIds: 'Pixel ID (บรรทัดละ 1 รายการ สูงสุด 10)', pixelHint: 'ดู Pixel ID ได้ที่ Meta Events Manager → Data sources · ทุกหน้าส่ง PageView และส่ง event ของแต่ละปุ่มตอนกด',
    capiTitle: 'Conversions API (CAPI)', capiHint: 'ส่ง event จากเซิร์ฟเวอร์ไปที่ Meta ด้วย ช่วยให้นับได้ครบขึ้นเมื่อเบราว์เซอร์บล็อก Pixel · ใช้ event ID เดียวกับ Pixel ทำให้ Meta ไม่นับซ้ำ · ไม่ส่ง event ของบอท',
    token: 'Access Token', tokenSet: 'บันทึก token ไว้แล้ว เว้นว่างเพื่อใช้ตัวเดิม', tokenClear: 'ลบ token ที่บันทึกไว้', testCode: 'Test Event Code (ไม่บังคับ)', testHint: 'ใส่ตอนทดสอบใน Events Manager → Test events แล้วลบออกเมื่อใช้งานจริง',
    lastStatus: 'สถานะล่าสุด', never: 'ยังไม่เคยส่ง', ok: 'สำเร็จ', failed: 'ไม่สำเร็จ',
    back: '← กลับ', tab_content: 'เนื้อหา', tab_theme: 'ธีมและสี', tab_share: 'ชื่อเว็บและแชร์', tab_settings: 'ตั้งค่าหน้า',
    pageName: 'ชื่อหน้า (เห็นแค่ในหลังบ้าน)', pageType: 'รูปแบบหน้า', pageTypeHint: 'เปลี่ยนรูปแบบได้ตลอด ข้อมูลของแต่ละรูปแบบจะถูกเก็บไว้แยกกัน',
    pageLang: 'ภาษาของหน้า', loadStarter: 'โหลดเนื้อหาตัวอย่าง', loadStarterConfirm: 'แทนที่เนื้อหาของรูปแบบนี้ด้วยเนื้อหาตัวอย่าง?',
    starterTh: 'ตัวอย่างภาษาไทย', starterEn: 'ตัวอย่างภาษาอังกฤษ',
    themeHint: 'เลือกธีมใหม่แล้ว ระบบจะล้างสีและรูปพื้นหลังที่ตั้งเองไว้', bgColour: 'สีพื้นหลัง', bgImage: 'รูปพื้นหลัง',
    tabTitle: 'ชื่อแท็บเว็บ (Tab Title)', ogTitle: 'หัวข้อตอนแชร์ลิงก์', ogDesc: 'คำอธิบายตอนแชร์ลิงก์', ogImage: 'รูปตอนแชร์', ogImageHint: 'แนะนำขนาด 1200×630',
    upload: 'อัปโหลดรูป', remove: 'ลบ', imageHint: 'PNG, JPG, WebP หรือ GIF ไม่เกิน 4 MB', uploading: 'กำลังอัปโหลด…',
    addSection: '＋ เพิ่ม section ใหม่…', moveUp: 'เลื่อนขึ้น', moveDown: 'เลื่อนลง', del: 'ลบ', addImage: '＋ เพิ่มรูป', addItem: '＋ เพิ่ม', addButton: '＋ เพิ่มปุ่ม',
    sec_logo: 'โลโก้', sec_duo: 'ปุ่มคู่ (เช่น สั่งซื้อ + LINE)', sec_hero: 'ข้อความหน้าเว็บ (Hero)', sec_text: 'ข้อความ', sec_image: 'รูปภาพ / ปุ่ม GIF',
    sec_button: 'ปุ่ม', sec_slider: 'สไลด์รูป', sec_grid: '▦ รูปตาราง / Carousel', sec_numbers: 'ตัวเลขเด่น', sec_reviews: 'รีวิว', sec_main: 'ปุ่มหลัก (ใช้ร่วมทุกหน้า)',
    size: 'ขนาด', small: 'เล็ก', medium: 'กลาง', large: 'ใหญ่', layout: 'การจัดวางปุ่ม', row: '↔ แนวนอน (ซ้าย–ขวา)', col: '↕ แนวตั้ง (บน–ล่าง)', left: 'ปุ่มซ้าย / บน', right: 'ปุ่มขวา / ล่าง',
    headline: 'หัวข้อใหญ่', statusLine: 'ข้อความสถานะ (มีจุดสีเขียว)', h1: 'หัวข้อใหญ่', h2: 'หัวข้อรอง', p: 'ปกติ', smallText: 'เล็ก', align: 'จัดวาง', center: 'กึ่งกลาง', alignLeft: 'ชิดซ้าย',
    imageLink: 'ลิงก์เมื่อกดรูป (ไม่บังคับ)', mode: 'รูปแบบการแสดง', grid: '▦ ตาราง', carousel: '⇆ Carousel (เลื่อนซ้าย–ขวา)', columns: 'จำนวนคอลัมน์', title: 'หัวข้อ (ไม่บังคับ)', desc: 'คำอธิบายใต้หัวข้อ (ไม่บังคับ)',
    caption: 'ข้อความใต้รูป', sub: 'ข้อความเล็กบรรทัดที่สอง (ไม่บังคับ)', value: 'ตัวเลข', label: 'คำอธิบาย', reviewsShow: 'แสดงครั้งละ', showAll: 'ทุกรีวิว', showRandom: 'สุ่ม {n} รีวิว',
    name: 'ชื่อ', stars: 'ดาว', review: 'ข้อความรีวิว', mainNote: 'แสดงปุ่มหลักที่ใช้ร่วมกัน แก้ไขได้ที่เมนู "ปุ่มหลัก"',
    lineHeading: 'ข้อความหัวข้อตรงกลาง', lineLogo: 'โลโก้ (ไม่บังคับ)', lineLogoHint: 'แสดงเหนือหัวข้อ ถ้าไม่ใส่จะแสดงไอคอนแชทสีเขียว', reviewImage: 'รูป (ไม่บังคับ)', greenBtn: 'ปุ่มสีเขียว (เปิด LINE)', whiteBtn: 'ปุ่มสีขาว (ดาวน์โหลด LINE)',
    avatar: 'รูปโปรไฟล์', profileName: 'ชื่อโปรไฟล์', bio: 'คำอธิบายใต้โปรไฟล์', slides: 'สไลด์รูปภาพ (สูงสุด 12 รูป)', linkButtons: 'ปุ่มลิงก์ (สูงสุด 60 ปุ่ม)', footer: 'ข้อความท้ายหน้า',
    htmlCode: 'โค้ด HTML ของคุณ', htmlHint: 'ใส่เฉพาะเนื้อหาใน body · ใส่ {{button}} ตรงที่ต้องการปุ่มหลัก · ระบบใส่ Pixel และการนับสถิติให้เอง',
    productNote: 'หน้านี้ใช้เลย์เอาต์หน้าสินค้า Halo Vision แก้ข้อความได้ในหน้าแก้ไขสินค้า', openProduct: 'เปิดหน้าแก้ไขสินค้า →',
    guideTitle: 'คู่มือใช้งานหลังบ้าน',
    guide: [
      ['เลือกหน้าที่แสดง', 'ไปที่ ภาพรวม หรือ หน้าเว็บ แล้วกด "แสดงหน้านี้" ที่หน้าที่ต้องการ URL เดิมจะเปลี่ยนไปแสดงหน้านั้นทันที'],
      ['แก้ไขหน้า', 'กด "แก้ไข" เลือกรูปแบบหน้าในตั้งค่าหน้า แก้ข้อมูลแล้วดูผลในจอมือถือด้านขวาได้ทันที จากนั้นกด "บันทึก" (หรือ Cmd/Ctrl+S)'],
      ['หมวดในเซลเพจ', 'แต่ละหมวดมีช่อง "แสดง" ให้ซ่อนได้ และปุ่ม ↑ ↓ สำหรับเลื่อนลำดับ เพิ่มหมวดได้ที่ "เพิ่ม section ใหม่"'],
      ['อัปโหลดรูป', 'รองรับ PNG, JPG, WebP และ GIF ไม่เกิน 4 MB รูปเก็บไว้ในเซิร์ฟเวอร์ของคุณที่ /uploads'],
      ['ใส่ลิงก์ปุ่ม', 'ลิงก์ต้องขึ้นต้นด้วย https://, http://, tel:, mailto: หรือ line:// แล้วทดลองกดจากหน้าเว็บจริง'],
      ['ธีมและสี', 'มีธีมให้เลือก 12 แบบ เลือกธีมใหม่แล้วสีและรูปพื้นหลังที่ตั้งเองจะถูกล้าง'],
      ['Pixel และ CAPI', 'ใส่ Pixel ID ได้หลายตัว แล้วเลือก event ของแต่ละปุ่มในหน้าแก้ไข ถ้าต้องการ CAPI ให้ใส่ Access Token และใช้ Test Event Code ตรวจใน Events Manager'],
      ['บอท', 'crawler ที่รู้จัก (Facebook, Google, Bing, ตัวดูตัวอย่างลิงก์, สคริปต์, headless browser) เห็นหน้าเดียวกับคน แต่ไม่ถูกนับเป็นผู้เข้าชมและไม่ถูกส่งไป Meta'],
      ['สถิติ', 'ดูที่ ภาพรวม · นับการเข้าชมแบบ 30 นาทีต่อเบราว์เซอร์ ไม่นับหน้าตัวอย่าง'],
    ],
  },
};

const EVENTS = ['Lead', 'Contact', 'CompleteRegistration', 'InitiateCheckout', 'AddToCart', 'Subscribe', 'ViewContent', 'Schedule', 'SubmitApplication'];
// Same order as views/themes.js: [background, accent, Thai name, English name].
const THEMES = [
  ['#ffffff', '#2563eb', 'ขาวสะอาด', 'Clean white'], ['#0b0b0f', '#6366f1', 'ดำพรีเมียม', 'Premium black'], ['#0d0b08', '#d4a537', 'ดำทอง', 'Black gold'],
  ['#e0f2fe', '#0284c7', 'ฟ้าสดใส', 'Bright sky'], ['#ecfdf3', '#06c755', 'เขียวสด', 'Fresh green'], ['#fdf2f8', '#db2777', 'ชมพูพาสเทล', 'Pastel pink'],
  ['linear-gradient(160deg,#4c1d95,#9333ea)', '#f0abfc', 'ม่วงไล่สี', 'Purple gradient'], ['#fff7ed', '#ea580c', 'ส้มพลังงาน', 'Energy orange'], ['#0f172a', '#38bdf8', 'กรมท่า', 'Navy'],
  ['#450a0a', '#f87171', 'แดงเข้ม', 'Deep red'], ['#faf7f0', '#8b6f47', 'มินิมอลครีม', 'Minimal cream'], ['#050505', '#22d3ee', 'นีออน', 'Neon'],
];
// Theme each page type starts with (white sale page, green LINE page, black link hub).
const STARTER_THEME = { sale: 0, line: 4, links: 1, html: 0 };
const SECTION_KINDS = ['logo', 'duo', 'hero', 'text', 'image', 'button', 'slider', 'grid', 'numbers', 'reviews', 'main'];

let lang = localStorage.getItem('bl-lang') || 'th';
const t = (key, vars = {}) => String(I18N[lang][key] ?? I18N.en[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k]);

// ---------- State ----------
let site = null;
let stats = null;
let dirty = false;
const statusEl = document.getElementById('status');
const view = document.getElementById('view');
const nav = document.getElementById('nav');

function setStatus(text, kind = '') {
  statusEl.textContent = text;
  statusEl.className = `status ${kind}`;
}
function markDirty() {
  dirty = true;
  setStatus(t('unsaved'));
  document.querySelectorAll('[data-save]').forEach((b) => { b.disabled = false; });
  schedulePreview();
}

// ---------- DOM helpers ----------
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  children.flat().forEach((c) => c != null && c !== false && node.append(c));
  return node;
}
const uid = () => Math.random().toString(36).slice(2, 10);
const card = (title, ...children) => el('section', { class: 'panel' }, title && el('div', { class: 'panel-head' }, el('h2', {}, title)), ...children);
const hint = (text) => el('p', { class: 'hint' }, text);

function field(label, input, help) {
  const id = `f${uid()}`;
  input.id = id;
  return el('div', { class: 'field' }, el('label', { for: id }, label), input, help && hint(help));
}
function text(obj, key, label, { area = false, help, placeholder, type = 'text' } = {}) {
  const input = area ? el('textarea', { rows: 3, placeholder }) : el('input', { type, placeholder });
  input.value = obj[key] ?? '';
  input.addEventListener('input', () => { obj[key] = input.value; markDirty(); });
  return field(label, input, help);
}
function select(obj, key, label, options, { number = false, onChange } = {}) {
  const input = el('select', {}, options.map(([v, l]) => el('option', { value: v }, l)));
  input.value = String(obj[key]);
  input.addEventListener('change', () => { obj[key] = number ? Number(input.value) : input.value; markDirty(); onChange?.(); });
  return field(label, input);
}
function check(obj, key, label) {
  const input = el('input', { type: 'checkbox' });
  input.checked = obj[key] !== false;
  input.addEventListener('change', () => { obj[key] = input.checked; markDirty(); });
  return el('label', { class: 'check' }, input, ` ${label}`);
}
// Colour picker with a "use theme colour" box (empty value = theme colour).
function colour(obj, key, label) {
  const picker = el('input', { type: 'color' });
  const useTheme = el('input', { type: 'checkbox' });
  const sync = () => { picker.disabled = useTheme.checked; };
  picker.value = obj[key] || '#000000';
  useTheme.checked = !obj[key];
  sync();
  picker.addEventListener('input', () => { obj[key] = picker.value; markDirty(); });
  useTheme.addEventListener('change', () => { obj[key] = useTheme.checked ? '' : picker.value; sync(); markDirty(); });
  return el('div', { class: 'field' }, el('label', {}, label), el('div', { class: 'row' }, picker, el('label', { class: 'check' }, useTheme, ` ${t('themeColour')}`)));
}

async function uploadFile(file) {
  setStatus(t('uploading'));
  const res = await fetch('/api/upload', { method: 'POST', headers: { 'Content-Type': file.type || 'application/octet-stream' }, body: file });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.status);
  setStatus('');
  return data.url;
}
function filePicker(onUrl) {
  const input = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif', hidden: true });
  input.addEventListener('change', async () => {
    if (!input.files[0]) return;
    try { onUrl(await uploadFile(input.files[0])); } catch (err) { setStatus(`${t('saveFailed')}: ${err.message}`, 'error'); }
    input.value = '';
  });
  return [input, el('button', { type: 'button', class: 'mini', onclick: () => input.click() }, t('upload'))];
}
// One image: thumbnail, upload button, remove button, or paste a URL.
function imageField(obj, key, label, help) {
  const wrap = el('div', { class: 'field' });
  const draw = () => {
    const urlInput = el('input', { type: 'text', placeholder: 'https://… or upload', value: obj[key] || '' });
    urlInput.addEventListener('change', () => { obj[key] = urlInput.value.trim(); markDirty(); draw(); });
    wrap.replaceChildren(
      el('label', {}, label),
      el('div', { class: 'image-row' },
        obj[key] ? el('img', { class: 'thumb', src: obj[key], alt: '' }) : el('div', { class: 'thumb empty' }),
        el('div', { class: 'image-tools' },
          el('div', { class: 'row' }, ...filePicker((url) => { obj[key] = url; markDirty(); draw(); }),
            obj[key] && el('button', { type: 'button', class: 'mini', onclick: () => { obj[key] = ''; markDirty(); draw(); } }, t('remove'))),
          urlInput)),
      hint(help || t('imageHint')));
  };
  draw();
  return wrap;
}
// Several images (slider).
function imageList(arr, label, max = 12) {
  const wrap = el('div', { class: 'field' });
  const draw = () => {
    wrap.replaceChildren(el('label', {}, label), el('div', { class: 'thumbs' },
      arr.map((src, i) => el('div', { class: 'thumb-item' }, el('img', { class: 'thumb', src, alt: '' }),
        el('div', { class: 'row' },
          el('button', { type: 'button', class: 'mini', title: t('moveUp'), disabled: i === 0, onclick: () => { arr.splice(i - 1, 0, arr.splice(i, 1)[0]); markDirty(); draw(); } }, '←'),
          el('button', { type: 'button', class: 'mini danger', title: t('del'), onclick: () => { arr.splice(i, 1); markDirty(); draw(); } }, '✕'))))),
    arr.length < max && el('div', { class: 'row' }, ...filePicker((url) => { arr.push(url); markDirty(); draw(); })));
  };
  draw();
  return wrap;
}
// Repeatable items with ↑ ↓ delete.
function itemList(arr, make, render, addLabel, max = 60) {
  const wrap = el('div', { class: 'list' });
  const draw = () => {
    wrap.replaceChildren(
      ...arr.map((item, i) => el('div', { class: 'item' },
        el('div', { class: 'item-tools' }, moveTools(arr, i, draw)),
        render(item, i))),
      arr.length < max && el('button', { type: 'button', class: 'add', onclick: () => { arr.push(make()); markDirty(); draw(); } }, addLabel));
  };
  draw();
  return wrap;
}
function moveTools(arr, i, redraw) {
  const act = (fn) => () => { fn(); markDirty(); redraw(); };
  return [
    el('button', { type: 'button', class: 'mini', title: t('moveUp'), disabled: i === 0, onclick: act(() => arr.splice(i - 1, 0, arr.splice(i, 1)[0])) }, '↑'),
    el('button', { type: 'button', class: 'mini', title: t('moveDown'), disabled: i === arr.length - 1, onclick: act(() => arr.splice(i + 1, 0, arr.splice(i, 1)[0])) }, '↓'),
    el('button', { type: 'button', class: 'mini danger', title: t('del'), onclick: act(() => arr.splice(i, 1)) }, t('del')),
  ];
}

const eventOptions = () => EVENTS.map((e) => [e, e]);
const newButton = (text = '') => ({ id: uid(), show: true, text, url: '', label: '', style: 'solid', effect: 'none', color: '', textColor: '', event: 'Lead' });

// All settings of one button.
function buttonFields(b, { showToggle = false, stats = true } = {}) {
  return el('div', { class: 'grid2' },
    showToggle && el('div', { class: 'span2' }, check(b, 'show', t('show'))),
    text(b, 'text', t('text')),
    text(b, 'url', t('link'), { help: t('linkHint'), placeholder: 'https://' }),
    select(b, 'style', t('style'), [['solid', t('solid')], ['outline', t('outline')]]),
    select(b, 'effect', t('effect'), ['none', 'pulse', 'bounce', 'shake'].map((f) => [f, t(`fx_${f}`)])),
    colour(b, 'color', t('color')),
    colour(b, 'textColor', t('textColor')),
    select(b, 'event', t('event'), eventOptions()),
    stats && text(b, 'label', t('statsName'), { help: t('statsNameHint') }));
}

// ---------- API ----------
async function api(path, opts = {}) {
  const res = await fetch(path, { cache: 'no-store', ...opts, headers: { 'Content-Type': 'application/json', ...opts.headers } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.status);
  return data;
}
async function saveSite() {
  setStatus(t('saving'));
  document.querySelectorAll('[data-save]').forEach((b) => { b.disabled = true; });
  try {
    site = await api('/api/site', { method: 'PUT', body: JSON.stringify(site) });
    dirty = false;
    setStatus(t('saved'), 'ok');
    render();
  } catch (err) {
    document.querySelectorAll('[data-save]').forEach((b) => { b.disabled = false; });
    setStatus(`${t('saveFailed')}: ${err.message}`, 'error');
  }
}
const saveButton = () => el('button', { class: 'btn', 'data-save': true, disabled: !dirty, onclick: saveSite }, t('save'));

// ---------- Views ----------
const fmtDay = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
const num = (n) => Number(n).toLocaleString(lang === 'th' ? 'th-TH' : 'en-US');

// Scaled-down live render of a saved page slot (the same preview the editor uses).
function thumb(n) {
  return el('div', { class: 'thumb-frame' }, el('iframe', { src: `/admin/preview?n=${n}`, title: t('preview'), loading: 'lazy', tabindex: '-1', 'aria-hidden': 'true' }));
}

function slotCards() {
  return el('div', { class: 'slots' }, site.slots.map((s) => {
    const live = site.active === s.n;
    return el('article', { class: `slot${live ? ' live' : ''}` },
      el('a', { class: 'slot-thumb', href: `#/edit/${s.n}`, 'aria-label': `${t('edit')} ${s.name}` }, thumb(s.n)),
      el('div', { class: 'slot-body' },
        el('div', { class: 'slot-head' },
          el('div', {}, el('strong', {}, s.name || `#${s.n}`), el('span', { class: 'slot-type' }, t(`type_${s.type}`))),
          live && el('span', { class: 'live-tag' }, t('liveNow'))),
        el('div', { class: 'row' },
          live
            ? el('a', { class: 'btn ghost', href: '/', target: '_blank', rel: 'noopener' }, t('openSite'))
            : el('button', { class: 'btn', onclick: () => activate(s.n) }, t('makeLive')),
          el('a', { class: 'btn ghost', href: `#/edit/${s.n}` }, t('edit')))));
  }));
}

async function activate(n) {
  if (dirty && !confirm(t('unsaved'))) return;
  try {
    site = await api('/api/activate', { method: 'POST', body: JSON.stringify({ n }) });
    dirty = false;
    setStatus(t('saved'), 'ok');
    render();
  } catch (err) {
    setStatus(`${t('saveFailed')}: ${err.message}`, 'error');
  }
}

function metric(label, value, sub) {
  return el('div', { class: 'metric' }, el('span', { class: 'metric-label' }, label), el('strong', { class: 'num' }, value), sub && el('small', {}, sub));
}

// The signature panel: people vs bots today, as one split bar.
function lens(s) {
  const people = s.today.visits;
  const bots = s.today.bots;
  const total = people + bots;
  const botPct = total ? Math.round((bots / total) * 100) : 0;
  return el('section', { class: 'lens-panel' },
    el('div', { class: 'lens-copy' },
      el('h2', {}, t('lensTitle')),
      el('div', { class: 'lens-figures' },
        el('div', {}, el('strong', { class: 'num big human' }, num(people)), el('span', {}, `${t('humans')} · ${num(s.today.unique)} ${t('uniqueShort')}`)),
        el('div', {}, el('strong', { class: 'num big bot' }, num(bots)), el('span', {}, t('botHits')))),
      el('div', { class: 'split', role: 'img', 'aria-label': `${t('people')} ${people}, ${t('bots')} ${bots}` },
        total ? [people > 0 && el('span', { class: 'split-human', style: `flex-grow:${people}` }), bots > 0 && el('span', { class: 'split-bot', style: `flex-grow:${bots}` })] : el('span', { class: 'split-empty' })),
      el('p', { class: 'hint' }, total ? t('botShare', { p: botPct }) : t('noTraffic'))),
    el('div', { class: 'lens-live' },
      el('div', { class: 'lens-live-head' }, el('span', {}, t('livePage')), el('a', { href: `#/edit/${site.active}` }, t('edit'))),
      el('a', { class: 'slot-thumb tall', href: `#/edit/${site.active}` }, thumb(site.active)),
      el('strong', {}, site.slots[site.active - 1].name)));
}

// Stacked bars per day: people (accent) under bots (hatched).
function weekChart(s) {
  const days = [...s.daily].reverse();
  const max = Math.max(1, ...days.map((d) => d.visits + d.bots));
  return el('section', { class: 'panel' },
    el('div', { class: 'panel-head' }, el('h2', {}, t('week')),
      el('div', { class: 'legend' }, el('span', { class: 'key human' }, t('people')), el('span', { class: 'key bot' }, t('bots')))),
    el('div', { class: 'week', role: 'img', 'aria-label': t('week') }, days.map((d) => el('div', { class: 'day', title: `${fmtDay(d.date)}: ${t('people')} ${d.visits}, ${t('bots')} ${d.bots}, ${t('clicks')} ${d.clicks}` },
      el('span', { class: 'num day-val' }, String(d.visits)),
      el('div', { class: 'day-bar' },
        el('span', { class: 'seg bot', style: `height:${(d.bots / max) * 100}%` }),
        el('span', { class: 'seg human', style: `height:${(d.visits / max) * 100}%` })),
      el('span', { class: 'day-label' }, fmtDay(d.date))))));
}

function viewOverview() {
  const s = stats;
  const maxBtn = Math.max(1, ...s.byButton.map((b) => b.count));
  return [
    lens(s),
    el('section', { class: 'metrics' },
      metric(t('clicksToday'), num(s.today.clicks), t('allButtons')),
      metric(t('ctr'), `${(s.ctr * 100).toFixed(1)}%`, `${num(s.total.clicks)} ${t('clicks')}`),
      metric(t('last7'), num(s.last7.visits), `${num(s.last7.clicks)} ${t('clicks')}`),
      metric(t('last30'), num(s.last30.visits), `${num(s.last30.clicks)} ${t('clicks')}`),
      metric(t('totalVisits'), num(s.total.visits), `${t('fromFb')} ${num(s.total.fb)}`),
      metric(t('botsBlocked'), num(s.total.bots), t('botsHint'))),
    el('div', { class: 'two' },
      weekChart(s),
      el('section', { class: 'panel' }, el('div', { class: 'panel-head' }, el('h2', {}, t('byButton'))),
        s.byButton.length
          ? el('ol', { class: 'ranks' }, s.byButton.slice(0, 8).map((b) => el('li', {},
            el('span', { class: 'rank-label' }, b.label), el('span', { class: 'num' }, num(b.count)),
            el('span', { class: 'rank-bar', style: `width:${(b.count / maxBtn) * 100}%` }))))
          : el('p', { class: 'empty' }, t('noClicks')))),
    el('section', { class: 'panel' },
      el('div', { class: 'panel-head' }, el('h2', {}, t('livePages')), el('a', { class: 'link', href: '#/pages' }, t('nav_pages'))),
      slotCards()),
    el('p', { class: 'hint foot-note' }, `${t('statsHint')}. ${t('statsNote')}`),
  ];
}

function viewPages() {
  return [
    el('section', { class: 'panel' }, el('div', { class: 'panel-head' }, el('h2', {}, t('livePages'))), hint(t('switchHint')), slotCards()),
    el('section', { class: 'panel' }, el('div', { class: 'panel-head' }, el('h2', {}, t('siteSettings'))),
      el('div', { class: 'row' }, text(site, 'siteUrl', t('siteUrl'), { placeholder: 'https://', help: t('siteUrlHint') }), saveButton())),
  ];
}

function viewButton() {
  return [card(t('btnTitle'), hint(t('btnHint')), buttonFields(site.button), saveButton())];
}

function viewPixel() {
  const tr = site.tracking;
  const pixelBox = { pixels: tr.pixels.join('\n') };
  const area = text(pixelBox, 'pixels', t('pixelIds'), { area: true, placeholder: '1234567890123456' });
  area.querySelector('textarea').addEventListener('input', () => { tr.pixels = pixelBox.pixels.split(/\s+/).filter(Boolean); });
  const clearBox = el('input', { type: 'checkbox' });
  clearBox.addEventListener('change', () => { tr.capiToken = clearBox.checked ? null : ''; markDirty(); });
  const st = tr.capiStatus || {};
  return [
    card(t('pixelTitle'), area, hint(t('pixelHint'))),
    card(t('capiTitle'), hint(t('capiHint')),
      text(tr, 'capiToken', t('token'), { type: 'password', help: tr.capiTokenSet ? t('tokenSet') : '' }),
      tr.capiTokenSet && el('label', { class: 'check' }, clearBox, ` ${t('tokenClear')}`),
      text(tr, 'capiTest', t('testCode'), { help: t('testHint'), placeholder: 'TEST12345' }),
      el('p', {}, `${t('lastStatus')}: `, st.at
        ? el('span', { class: st.ok ? 'ok' : 'error' }, `${st.ok ? t('ok') : t('failed')} · ${st.event} · ${new Date(st.at).toLocaleString()}${st.error ? ` · ${st.error}` : ''}`)
        : t('never'))),
    el('div', { class: 'row' }, saveButton()),
  ];
}

function viewGuide() {
  return [card(t('guideTitle'), I18N[lang].guide.map(([h, p]) => el('div', { class: 'guide-item' }, el('h3', {}, h), el('p', {}, p))))];
}

// ---------- Page editor ----------
let editTab = 'content';
let previewFrame = null;
let previewTimer = null;
let editingSlot = null;

function schedulePreview() {
  if (!previewFrame || !editingSlot) return;
  clearTimeout(previewTimer);
  previewTimer = setTimeout(async () => {
    try {
      const res = await fetch('/api/render', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slot: editingSlot }) });
      if (res.ok) previewFrame.srcdoc = await res.text();
    } catch {}
  }, 350);
}

function sectionFields(s) {
  const sizeOpts = [['s', t('small')], ['m', t('medium')], ['l', t('large')]];
  switch (s.kind) {
    case 'logo': return [imageField(s, 'image', t('sec_logo')), select(s, 'size', t('size'), sizeOpts)];
    case 'duo': return [
      select(s, 'layout', t('layout'), [['row', t('row')], ['col', t('col')]]),
      el('div', { class: 'grid2' },
        el('fieldset', {}, el('legend', {}, t('left')), buttonFields(s.a, { showToggle: true })),
        el('fieldset', {}, el('legend', {}, t('right')), buttonFields(s.b, { showToggle: true }))),
    ];
    case 'hero': return [text(s, 'title', t('headline'), { area: true }), text(s, 'status', t('statusLine'))];
    case 'text': return [text(s, 'text', t('text'), { area: true }),
      el('div', { class: 'grid2' },
        select(s, 'size', t('size'), [['h1', t('h1')], ['h2', t('h2')], ['p', t('p')], ['small', t('smallText')]]),
        select(s, 'align', t('align'), [['center', t('center')], ['left', t('alignLeft')]]))];
    case 'image': return [imageField(s, 'image', t('sec_image')), text(s, 'url', t('imageLink'), { help: t('linkHint') }),
      el('div', { class: 'grid2' }, text(s, 'label', t('statsName')), select(s, 'event', t('event'), eventOptions()))];
    case 'button': return [buttonFields(s.button)];
    case 'slider': return [imageList(s.images, t('sec_slider'))];
    case 'grid': return [
      el('div', { class: 'grid2' },
        select(s, 'mode', t('mode'), [['grid', t('grid')], ['carousel', t('carousel')]]),
        select(s, 'cols', t('columns'), [[2, '2'], [3, '3']], { number: true }),
        text(s, 'title', t('title')), select(s, 'event', t('event'), eventOptions())),
      text(s, 'desc', t('desc'), { area: true }),
      itemList(s.items, () => ({ image: '', caption: '', sub: '', url: '' }), (i) => el('div', {},
        imageField(i, 'image', t('sec_image')),
        el('div', { class: 'grid2' }, text(i, 'caption', t('caption')), text(i, 'sub', t('sub'))),
        text(i, 'url', t('imageLink'), { help: t('linkHint') })), t('addImage'), 24),
    ];
    case 'numbers': return [itemList(s.items, () => ({ value: '', label: '' }), (i) => el('div', { class: 'grid2' },
      text(i, 'value', t('value')), text(i, 'label', t('label'))), t('addItem'), 6)];
    case 'reviews': return [
      el('div', { class: 'grid2' }, text(s, 'title', t('title')),
        select(s, 'showCount', t('reviewsShow'), [[0, t('showAll')], ...[1, 2, 3, 5].map((n) => [n, t('showRandom', { n })])], { number: true })),
      itemList(s.items, () => ({ image: '', name: '', stars: 5, text: '' }), (r) => el('div', {},
        imageField(r, 'image', t('reviewImage')),
        el('div', { class: 'grid2' }, text(r, 'name', t('name')), select(r, 'stars', t('stars'), [5, 4, 3, 2, 1].map((n) => [n, '★'.repeat(n)]), { number: true })),
        text(r, 'text', t('review'), { area: true })), t('addItem'), 40),
    ];
    default: return [hint(t('mainNote'))];
  }
}

function newSection(kind) {
  const fields = {
    logo: { image: '', size: 'm' },
    duo: { layout: 'row', a: newButton(), b: newButton() },
    hero: { title: '', status: '' },
    text: { text: '', size: 'p', align: 'center' },
    image: { image: '', url: '', label: '', event: 'Lead' },
    button: { button: newButton() },
    slider: { images: [] },
    grid: { mode: 'grid', cols: 2, title: '', desc: '', event: 'Lead', items: [] },
    numbers: { items: [] },
    reviews: { title: '', showCount: 0, items: [] },
    main: {},
  }[kind];
  return { id: uid(), kind, show: true, ...fields };
}

function saleEditor(slot) {
  const secs = slot.sale.sections;
  const wrap = el('div', { class: 'sections' });
  const draw = () => {
    const add = el('select', { class: 'add-section' }, el('option', { value: '' }, t('addSection')), SECTION_KINDS.map((k) => el('option', { value: k }, t(`sec_${k}`))));
    add.addEventListener('change', () => { if (!add.value) return; secs.push(newSection(add.value)); markDirty(); draw(); });
    wrap.replaceChildren(
      ...secs.map((s, i) => el('details', { class: `section${s.show ? '' : ' hidden-section'}`, open: true },
        el('summary', {}, el('span', {}, `${i + 1}. ${t(`sec_${s.kind}`)}`),
          el('span', { class: 'row', onclick: (e) => e.stopPropagation() }, check(s, 'show', t('show')), moveTools(secs, i, draw))),
        el('div', { class: 'section-body' }, sectionFields(s)))),
      add);
  };
  draw();
  return wrap;
}

function lineEditor(slot) {
  const l = slot.line;
  const lineBtn = (b, title) => el('fieldset', {}, el('legend', {}, title),
    text(b, 'text', t('text')), text(b, 'url', t('link'), { help: t('linkHint') }), select(b, 'event', t('event'), eventOptions()));
  return [imageField(l, 'logo', t('lineLogo'), t('lineLogoHint')), text(l, 'heading', t('lineHeading'), { area: true }), el('div', { class: 'grid2' }, lineBtn(l.green, t('greenBtn')), lineBtn(l.white, t('whiteBtn')))];
}

function linksEditor(slot) {
  const l = slot.links;
  return [
    imageField(l, 'avatar', t('avatar')),
    text(l, 'name', t('profileName')),
    text(l, 'bio', t('bio'), { area: true }),
    imageList(l.slides, t('slides'), 12),
    el('h3', {}, t('linkButtons')),
    itemList(l.buttons, () => newButton(), (b) => buttonFields(b, { showToggle: true }), t('addButton'), 60),
    text(l, 'footer', t('footer')),
  ];
}

function htmlEditor(slot) {
  const f = text(slot.html, 'code', t('htmlCode'), { area: true, help: t('htmlHint') });
  const area = f.querySelector('textarea');
  area.rows = 22;
  area.classList.add('code');
  area.spellcheck = false;
  return [f];
}

function viewEdit(n) {
  const slot = site.slots[n - 1];
  if (!slot) return [hint('Not found')];
  editingSlot = slot;

  const tabs = ['content', 'theme', 'share', 'settings'];
  const body = el('div', { class: 'edit-body' });
  const tabBar = el('div', { class: 'tabs' }, tabs.map((k) => el('button', {
    type: 'button', class: editTab === k ? 'active' : '', onclick: () => { editTab = k; render(); },
  }, t(`tab_${k}`))));

  if (editTab === 'content') {
    const editors = { sale: saleEditor, line: lineEditor, links: linksEditor, html: htmlEditor };
    body.append(...[].concat(slot.type === 'product'
      ? [hint(t('productNote')), el('a', { class: 'btn', href: '/admin/product' }, t('openProduct'))]
      : editors[slot.type](slot)));
  } else if (editTab === 'theme') {
    const th = slot.theme;
    body.append(hint(t('themeHint')), el('div', { class: 'themes' }, THEMES.map(([bg, accent, nameTh, nameEn], i) => el('button', {
      type: 'button', class: `theme${th.id === i ? ' active' : ''}`, style: `--tbg:${bg};--tac:${accent}`, title: lang === 'th' ? nameTh : nameEn,
      onclick: () => { Object.assign(th, { id: i, bg: '', text: '', bgImage: '' }); markDirty(); render(); },
    }, el('span', { class: 'swatch' }), el('small', {}, lang === 'th' ? nameTh : nameEn)))),
    colour(th, 'bg', t('bgColour')), colour(th, 'text', t('textColor')), imageField(th, 'bgImage', t('bgImage')));
  } else if (editTab === 'share') {
    const m = slot.meta;
    body.append(text(m, 'title', t('tabTitle')), text(m, 'ogTitle', t('ogTitle')), text(m, 'ogDesc', t('ogDesc'), { area: true }), imageField(m, 'ogImage', t('ogImage'), t('ogImageHint')));
  } else {
    body.append(
      text(slot, 'name', t('pageName')),
      select(slot, 'type', t('pageType'), ['sale', 'line', 'links', 'html', 'product'].map((k) => [k, t(`type_${k}`)]), { onChange: render }),
      hint(t('pageTypeHint')),
      select(slot.meta, 'lang', t('pageLang'), [['th', 'ไทย'], ['en', 'English']]),
      slot.type !== 'product' && el('div', { class: 'field' }, el('label', {}, t('loadStarter')), el('div', { class: 'row' },
        ['th', 'en'].map((l) => el('button', { type: 'button', class: 'mini', onclick: () => loadStarter(slot, l) }, t(l === 'th' ? 'starterTh' : 'starterEn'))))));
  }

  previewFrame = el('iframe', { class: 'phone-frame', title: t('preview') });
  const page = el('div', { class: 'editor' },
    el('div', { class: 'edit-col' },
      el('div', { class: 'edit-head' }, el('a', { class: 'btn ghost', href: '#/pages' }, t('back')),
        el('span', { class: 'slot-type' }, t(`type_${slot.type}`)),
        site.active === slot.n ? el('span', { class: 'live-tag' }, t('liveNow')) : el('button', { class: 'btn', onclick: () => activate(slot.n) }, t('makeLive'))),
      tabBar, el('div', { class: 'panel' }, body),
      el('div', { class: 'save-bar' }, saveButton())),
    el('div', { class: 'phone' }, previewFrame));
  queueMicrotask(schedulePreview);
  return [page];
}

async function loadStarter(slot, l) {
  if (!confirm(t('loadStarterConfirm'))) return;
  try {
    const data = await api(`/api/starter?type=${slot.type}&lang=${l}`);
    slot[slot.type] = data;
    slot.meta.lang = l;
    Object.assign(slot.theme, { id: STARTER_THEME[slot.type] ?? 0, bg: '', text: '', bgImage: '' });
    markDirty();
    editTab = 'content';
    render();
  } catch (err) {
    setStatus(err.message, 'error');
  }
}

// ---------- Router ----------
const ROUTES = { overview: viewOverview, pages: viewPages, button: viewButton, pixel: viewPixel, guide: viewGuide };

function render() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
  document.querySelectorAll('[data-lang]').forEach((b) => b.classList.toggle('active', b.dataset.lang === lang));

  const [, route = 'overview', arg] = location.hash.split('/');
  const current = ROUTES[route] || route === 'edit' ? route : 'overview';
  nav.replaceChildren(
    ...Object.keys(ROUTES).map((k) => el('a', { href: `#/${k}`, class: current === k || (k === 'pages' && current === 'edit') ? 'active' : '', 'aria-current': current === k ? 'page' : null }, t(`nav_${k}`))),
    el('a', { href: '/admin/product' }, t('nav_product')));
  document.getElementById('page-title').textContent = current === 'edit' ? `${t('edit')}: ${site.slots[Number(arg) - 1]?.name || ''}` : t(`nav_${current}`);
  const live = site.slots[site.active - 1];
  const chip = document.getElementById('live-chip');
  chip.replaceChildren(el('span', { class: 'live-dot', 'aria-hidden': 'true' }), `${t('liveNow')}: ${live.name}`);
  chip.href = site.siteUrl || '/';

  previewFrame = null;
  editingSlot = null;
  const scrollY = window.scrollY;
  const parts = route === 'edit' ? viewEdit(Number(arg)) : (ROUTES[route] || viewOverview)();
  view.replaceChildren(...parts);
  window.scrollTo(0, scrollY);
}

window.addEventListener('hashchange', () => { editTab = route() === 'edit' ? editTab : 'content'; render(); window.scrollTo(0, 0); });
const route = () => location.hash.split('/')[1];

document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => {
  lang = b.dataset.lang;
  localStorage.setItem('bl-lang', lang);
  render();
}));

document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === 's') {
    e.preventDefault();
    if (dirty) saveSite();
  }
});
window.addEventListener('beforeunload', (e) => { if (dirty) e.preventDefault(); });

(async () => {
  try {
    [site, stats] = await Promise.all([api('/api/site'), api('/api/stats')]);
    render();
    // Refresh the numbers every minute while on the overview.
    setInterval(async () => {
      if (route() && route() !== 'overview') return;
      stats = await api('/api/stats').catch(() => stats);
      if (!dirty) render();
    }, 60_000);
  } catch (err) {
    setStatus(err.message, 'error');
  }
})();
