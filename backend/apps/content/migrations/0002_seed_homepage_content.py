from django.db import migrations


HOMEPAGE_CONFIG = {
    "heroSlides": [
        {"title": "طعم تازگی\nدر هر انتخاب", "desc": "سبد خریدت رو با محصولات تازه و خوشمزه پُر کن.", "tag": "تازه از مزرعه", "button": "دیدن محصولات", "image": "photo-1542838132-92c53300491e", "bg": "hero-peach"},
        {"title": "یه شروع خوشمزه\nبرای هر روز", "desc": "انتخاب‌های سالم و دوست‌داشتنی برای سفره‌ی شما.", "tag": "پیشنهاد هفته", "button": "کشف پیشنهادها", "image": "photo-1490645935967-10de6ba17061", "bg": "hero-green"},
        {"title": "بهترین‌ها رو\nباهم انتخاب کنیم", "desc": "کیفیت عالی و قیمت‌هایی که لبخند میارن.", "tag": "تخفیف تا ۳۰٪", "button": "خرید با تخفیف", "image": "photo-1474979266404-7eaacbcd87c5", "bg": "hero-yellow"},
        {"title": "هر روز یه عالمه\nحال خوب", "desc": "چیزهای خوب زندگی، همین نزدیکی هستن.", "tag": "خرید روزانه", "button": "شروع خرید", "image": "photo-1512621776951-a57141f2eefd", "bg": "hero-pink"},
        {"title": "سفره‌ی رنگی\nخونه‌ی شما", "desc": "تازه‌ترین میوه‌ها، مستقیم تا در خونه‌ی شما.", "tag": "فصل میوه‌ها", "button": "سفارش تازه‌ها", "image": "photo-1610832958506-aa56368176cf", "bg": "hero-blue"},
    ],
    "stories": [
        {"label": "تازه‌های امروز", "slides": [{"image": "photo-1542838132-92c53300491e", "headline": "تازه از بازار", "caption": "هر روز، انتخابی تازه برای سفره‌ی شما."}, {"image": "photo-1610832958506-aa56368176cf", "headline": "رنگین و خوش‌طعم", "caption": "میوه‌های فصل را همین امروز امتحان کن."}]},
        {"label": "مزه تابستان", "slides": [{"image": "photo-1464965911861-746a04b4bca6", "headline": "فصل توت‌فرنگی", "caption": "شیرین، آبدار و آماده‌ی یک میان‌وعده‌ی خوشمزه."}, {"image": "photo-1512621776951-a57141f2eefd", "headline": "یک کاسه حال خوب", "caption": "ترکیب میوه‌های تازه برای روزهای گرم."}]},
        {"label": "صبحانه سالم", "slides": [{"image": "photo-1490645935967-10de6ba17061", "headline": "صبح را تازه شروع کن", "caption": "چند انتخاب ساده برای یک صبحانه‌ی کامل."}, {"image": "photo-1488477181946-6428a0291777", "headline": "خوشمزه و مقوی", "caption": "لبنیات تازه، همراه همیشگی صبحانه."}]},
        {"label": "پیشنهاد طلایی", "slides": [{"image": "photo-1474979266404-7eaacbcd87c5", "headline": "پیشنهاد امروز", "caption": "انتخاب‌های دوست‌داشتنی با قیمت بهتر."}, {"image": "photo-1587049352851-8d4e89133924", "headline": "یک شیرینی طبیعی", "caption": "عسل خوش‌عطر را به سبد خریدت اضافه کن."}]},
        {"label": "زیبایی و مراقبت", "slides": [{"image": "photo-1608248543803-ba4f8c70ae0b", "headline": "کمی مراقبت برای خودت", "caption": "محصولات مراقبتی برای روتین هر روز."}, {"image": "photo-1598440947619-2c35fc9aa908", "headline": "حال خوبِ پوست", "caption": "با انتخاب‌های ساده، به پوستت بیشتر برس."}]},
    ],
    "benefits": [
        {"icon": "verified", "title": "تضمین قیمت", "desc": "بهترین قیمت بازار", "color": "#e63946"},
        {"icon": "headset_mic", "title": "پشتیبانی عالی", "desc": "۲۴ ساعته، ۷ روز هفته", "color": "#fcbf49"},
        {"icon": "currency_exchange", "title": "بازگشت وجه", "desc": "در صورت عدم رضایت", "color": "#ef476f"},
        {"icon": "verified_user", "title": "اصالت کالاها", "desc": "از برترین برندها", "color": "#e0aaff"},
        {"icon": "local_shipping", "title": "تحویل سریع", "desc": "در کمترین زمان ممکن", "color": "#ffd60a"},
    ],
    "navItems": [
        {"label": "محصولات", "icon": "category", "route": "shop"},
        {"label": "صفحه اصلی", "icon": "home", "route": "home", "color": "#e63946"},
        {"label": "فروشگاه", "icon": "storefront", "route": "shop", "color": "#2e7d32"},
        {"label": "راه‌های ارتباطی", "icon": "contact_support", "route": "info-1"},
        {"label": "وبلاگ", "icon": "article", "route": "blog"},
        {"label": "امور تأمین‌کنندگان", "icon": "handshake", "route": "info-4"},
    ],
    "timers": {"heroSeconds": 6, "dealSeconds": 5, "flashSeconds": 20562, "railSeconds": 115122, "featuredSeconds": 152856},
    "dealProductIds": [1, 2, 3, 4, 5],
    "flashProductId": 2,
    "theme": {"primary": "#e63946", "yellow": "#fcbf49", "orange": "#fca311", "pink": "#ef476f", "lilac": "#e0aaff", "gold": "#ffd60a"},
}


def seed_homepage_content(apps, schema_editor):
    ContentBlock = apps.get_model("content", "ContentBlock")
    ContentBlock.objects.get_or_create(
        key="homepage-config",
        defaults={
            "title": "تنظیمات صفحهٔ اصلی",
            "page": "home",
            "placement": "home",
            "block_type": "json",
            "content": HOMEPAGE_CONFIG,
            "is_active": True,
            "sort_order": 0,
        },
    )


class Migration(migrations.Migration):
    dependencies = [
        ("content", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(seed_homepage_content, migrations.RunPython.noop),
    ]