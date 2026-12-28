export const products = [
  { id: 1, title: "شیر کم‌چرب تازه میهن", brand: "میهن", category: "لبنیات", price: 38500, oldPrice: 45000, discount: 14, unit: "۹۰۰ میلی‌لیتر", stockQuantity: 18, image: "photo-1563636619-e9143da7973b", iconName: "water_drop", badge: "پرفروش" },
  { id: 2, title: "روغن زیتون فرابکر اویلا", brand: "اویلا", category: "خواربار", price: 189000, oldPrice: 245000, discount: 23, unit: "۵۰۰ میلی‌لیتر", stockQuantity: 12, image: "photo-1474979266404-7eaacbcd87c5", iconName: "oil_barrel", badge: "تخفیف ویژه" },
  { id: 3, title: "توت‌فرنگی تازه و شیرین", brand: "محصولات تازه", category: "میوه و سبزیجات", price: 79000, oldPrice: 98000, discount: 19, unit: "بسته ۵۰۰ گرمی", stockQuantity: 24, image: "photo-1464965911861-746a04b4bca6", iconName: "nutrition", badge: "تازه رسید" },
  { id: 4, title: "عسل طبیعی کوهستان", brand: "مزارع کوهستان", category: "خواربار", price: 225000, oldPrice: 280000, discount: 20, unit: "۴۵۰ گرم", stockQuantity: 14, image: "photo-1587049352851-8d4e89133924", iconName: "hive", badge: "محبوب" },
  { id: 5, title: "آووکادو رسیده وارداتی", brand: "Fresh Import", category: "میوه و سبزیجات", price: 138000, oldPrice: 165000, discount: 16, unit: "هر عدد", stockQuantity: 9, image: "photo-1523049673857-eb18f1d7b578", iconName: "nutrition", badge: "تازه رسید" },
  { id: 6, title: "کرم مرطوب‌کننده آبرسان", brand: "برند مراقبتی", category: "آرایشی و بهداشتی", price: 319000, oldPrice: 399000, discount: 20, unit: "۵۰ میلی‌لیتر", stockQuantity: 21, image: "photo-1608248543803-ba4f8c70ae0b", iconName: "spa", badge: "تخفیف ویژه" },
  { id: 7, title: "قهوه آسیاب‌شده اسپرسو", brand: "Espresso House", category: "خواربار", price: 265000, oldPrice: 310000, discount: 15, unit: "۲۵۰ گرم", stockQuantity: 16, image: "photo-1559056199-641a0ac8b55e", iconName: "coffee", badge: "پرفروش" },
  { id: 8, title: "شکلات تلخ ۷۰ درصد", brand: "Cacao", category: "تنقلات", price: 69000, oldPrice: 85000, discount: 19, unit: "۱۰۰ گرم", stockQuantity: 30, image: "photo-1606312619070-d48b4c652a52", iconName: "cookie", badge: "پیشنهاد روز" },
  { id: 9, title: "گوجه‌فرنگی گلخانه‌ای", brand: "گلخانه سبز", category: "میوه و سبزیجات", price: 42500, oldPrice: 50000, discount: 15, unit: "یک کیلوگرم", stockQuantity: 32, image: "photo-1546094096-0df4bcaaa337", iconName: "nutrition", badge: "تازه رسید" },
  { id: 10, title: "ماست یونانی پرچرب", brand: "لبنیات تازه", category: "لبنیات", price: 62500, oldPrice: 75000, discount: 17, unit: "۴۰۰ گرم", stockQuantity: 20, image: "photo-1488477181946-6428a0291777", iconName: "water_drop", badge: "محبوب" },
];

export const categories = [
  { name: "میوه و سبزیجات", emoji: "🍓", iconName: "nutrition", color: "peach" },
  { name: "لبنیات", emoji: "🥛", iconName: "water_drop", color: "blue" },
  { name: "خواربار", emoji: "🍯", iconName: "grocery", color: "yellow" },
  { name: "آرایشی و بهداشتی", emoji: "🧴", iconName: "spa", color: "pink" },
  { name: "تنقلات", emoji: "🍫", iconName: "cookie", color: "purple" },
  { name: "نوشیدنی", emoji: "🧃", iconName: "local_cafe", color: "green" },
];

export const blogs = [
  {
    title: "چطور میوه‌های تازه‌تر انتخاب کنیم؟", category: "راهنمای خرید", date: "۲۵ اردیبهشت ۱۴۰۴", image: "photo-1610832958506-aa56368176cf", time: "۵ دقیقه مطالعه",
    excerpt: "با چند نشانه‌ی ساده، میوه‌های خوش‌عطر و رسیده را انتخاب کنید و تازگی‌شان را بیشتر نگه دارید.",
    body: [
      "خرید میوه‌ی تازه از انتخاب‌های ساده اما مهم روزانه است. پیش از هر چیز به ظاهر میوه نگاه کنید: رنگ طبیعی، پوست سالم و نبود لکه‌های نرم یا فرورفته معمولاً نشانه‌های خوبی هستند.",
      "عطر میوه هم راهنمای خوبی است. میوه‌ی رسیده معمولاً بوی ملایم و خوشایندی دارد. اگر بوی ترشیدگی یا تخمیر حس کردید، بهتر است آن را انتخاب نکنید.",
      "برای میوه‌هایی مثل آووکادو و هلو، فشار خیلی آرام انگشت می‌تواند میزان رسیدگی را نشان دهد؛ میوه باید کمی انعطاف داشته باشد، نه اینکه له یا بیش از حد سفت باشد.",
      "بعد از خرید، میوه‌ها را بر اساس نیازشان نگهداری کنید. بعضی را می‌توان در دمای اتاق رساند و بعضی دیگر بهتر است پس از شست‌وشو و خشک‌کردن در یخچال قرار بگیرند.",
    ],
  },
  {
    title: "صبحانه‌ای سالم با چند انتخاب ساده", category: "سبک زندگی", date: "۲۲ اردیبهشت ۱۴۰۴", image: "photo-1490645935967-10de6ba17061", time: "۴ دقیقه مطالعه",
    excerpt: "یک صبحانه‌ی متعادل لازم نیست پیچیده باشد؛ چند ماده‌ی تازه می‌توانند شروع روز را دلچسب‌تر کنند.",
    body: [
      "صبحانه‌ی خوب قرار نیست زمان زیادی بگیرد. ترکیبی از غلات کامل، یک منبع پروتئین و میوه‌ی تازه می‌تواند انتخابی ساده و سیرکننده باشد.",
      "ماست یا شیر را کنار جو دوسر و تکه‌های میوه بگذارید. اگر صبحانه‌ی گرم دوست دارید، تخم‌مرغ را با نان سبوس‌دار و چند برش گوجه یا خیار همراه کنید.",
      "برای اینکه صبح‌ها عجله نداشته باشید، مواد اولیه را از شب قبل آماده کنید. شستن میوه‌ها یا چیدن ظرف‌ها چند دقیقه بیشتر طول نمی‌کشد، اما شروع روز را آرام‌تر می‌کند.",
      "در نهایت، به ذائقه‌ی خودتان توجه کنید. یک صبحانه‌ی سالم، غذایی است که از آن لذت ببرید و بتوانید به‌راحتی در برنامه‌ی روزانه نگهش دارید.",
    ],
  },
  {
    title: "فصل توت‌فرنگی؛ از مزرعه تا خانه", category: "تازه‌های بازار", date: "۱۸ اردیبهشت ۱۴۰۴", image: "photo-1464965911861-746a04b4bca6", time: "۳ دقیقه مطالعه",
    excerpt: "توت‌فرنگی‌های فصل را چطور انتخاب کنیم، بشوییم و نگه داریم تا عطر و طعمشان حفظ شود؟",
    body: [
      "توت‌فرنگی رسیده رنگی یکدست و قرمز دارد و برگ‌های سبزش تازه و سرحال‌اند. دانه‌های روی پوست باید خشک باشند و میوه بوی شیرین و طبیعی بدهد.",
      "توت‌فرنگی را درست پیش از خوردن بشویید؛ ماندن میوه‌ی خیس در یخچال می‌تواند عمرش را کوتاه کند. برای شست‌وشو، آن را زیر آب خنک بگیرید و بعد با دستمال تمیز به‌آرامی خشک کنید.",
      "اگر می‌خواهید چند روز نگهش دارید، میوه‌های آسیب‌دیده را جدا کنید و بقیه را در ظرفی که جریان هوا داشته باشد، در یخچال بگذارید.",
      "این میوه‌ی خوش‌رنگ را می‌توانید به‌تنهایی، کنار ماست و صبحانه یا در سالاد میوه نوش جان کنید؛ ساده و خوشمزه!",
    ],
  },
];

const _apiBase = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";
const _mediaBase = _apiBase.replace(/\/api\/v1\/?$/, "");

export const imageUrl = (photo, width = 640) => {
  if (!photo) return "";
  if (/^https?:\/\//i.test(photo)) return photo;
  if (String(photo).startsWith("/")) return `${_mediaBase}${photo}`; // مسیر نسبی مدیا بک‌اند
  return `https://images.unsplash.com/${photo}?auto=format&fit=crop&w=${width}&q=85`;
};
export const formatPrice = (price) => `${price.toLocaleString("fa-IR")} تومان`;

// استوری‌های نمایشی برای وقتی CMS استوری تعریف نکرده باشد.
// منبع واحد حقیقت: هم HomePage و هم StorefrontApp از resolveStories استفاده می‌کنند
// تا index استوری کلیک‌شده با index نمایش‌داده‌شده در StoryModal هم‌تراز بماند.
export const fallbackStories = [
  { label: "تازه‌های امروز", slides: [{ image: "photo-1542838132-92c53300491e", headline: "تازه از بازار", caption: "هر روز، انتخابی تازه برای سفره‌ی شما." }] },
  { label: "مزه تابستان", slides: [{ image: "photo-1464965911861-746a04b4bca6", headline: "فصل توت‌فرنگی", caption: "شیرین، آبدار و آماده‌ی یک میان‌وعده‌ی خوشمزه." }] },
  { label: "صبحانه سالم", slides: [{ image: "photo-1490645935967-10de6ba17061", headline: "صبح را تازه شروع کن", caption: "چند انتخاب ساده برای یک صبحانه‌ی کامل." }] },
  { label: "پیشنهاد طلایی", slides: [{ image: "photo-1474979266404-7eaacbcd87c5", headline: "پیشنهاد امروز", caption: "انتخاب‌های دوست‌داشتنی با قیمت بهتر." }] },
  { label: "زیبایی و مراقبت", slides: [{ image: "photo-1608248543803-ba4f8c70ae0b", headline: "کمی مراقبت برای خودت", caption: "محصولات مراقبتی برای روتین هر روز." }] },
];

// اولویت با CMS است. فقط اگر CMS استوری نداشت به fallback برمی‌گردیم.
export const resolveStories = (config) =>
  config?.stories?.length ? config.stories : fallbackStories;

// Fallback hero slides برای وقتی CMS هنوز لود نشده یا خالی است.
// ساختار جدید: {image, alt, brand}. brand خالی → کلیک به /shop می‌رود.
export const fallbackHeroSlides = [
  { image: "photo-1542838132-92c53300491e", alt: "طعم تازگی در هر انتخاب", brand: "" },
  { image: "photo-1490645935967-10de6ba17061", alt: "یه شروع خوشمزه برای هر روز", brand: "" },
  { image: "photo-1474979266404-7eaacbcd87c5", alt: "بهترین‌ها رو باهم انتخاب کنیم", brand: "" },
];