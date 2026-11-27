import type { Localized } from "@/lib/i18n";

export const faq: Localized<{ q: string; a: string }[]> = {
  en: [
    { q: "How much does it cost?", a: "Every project is priced on its scope. Send a short brief or a voice note, and after a short call you get a fixed quote in writing, before any work starts. The price doesn't change halfway through." },
    { q: "How long does it take?", a: "A business website takes 1–2 weeks once I have your content. Stores and booking systems take 3–5 weeks. Dashboards and apps are scoped together, usually 4–10 weeks." },
    { q: "Can my site be in Arabic and English?", a: "Yes. I build real bilingual sites with proper right-to-left layout, Arabic fonts that look good, and a language switcher. Not a Google Translate button." },
    { q: "Will I be able to edit it myself?", a: "Yes. Prices, products, photos and text are editable from an admin or a simple content file, and I walk you through it at launch." },
    { q: "What happens after launch?", a: "You get 30 days of fixes included. After that, I'm one WhatsApp message away for updates and new features." },
  ],
  ar: [
    { q: "بيتكلف كام؟", a: "كل مشروع بيتسعّر على حسب المطلوب فيه. ابعت بيانات المشروع أو فويس نوت، وبعد مكالمة قصيرة بتاخد عرض سعر ثابت مكتوب قبل ما أي شغل يبدأ، والسعر مش بيتغير في النص." },
    { q: "بياخد وقت قد إيه؟", a: "موقع البيزنس بياخد من أسبوع لأسبوعين من ساعة ما المحتوى يوصلني. المتاجر وأنظمة الحجز ٣–٥ أسابيع. لوحات التحكم والتطبيقات بنحدد نطاقها سوا، غالباً من ٤ لـ ١٠ أسابيع." },
    { q: "ينفع الموقع يبقى عربي وإنجليزي؟", a: "أكيد. ببني مواقع بلغتين بجد، بتصميم من اليمين للشمال مظبوط، وخطوط عربي شكلها حلو، وزرار لتبديل اللغة. مش زرار ترجمة جوجل." },
    { q: "هقدر أعدّل فيه بنفسي؟", a: "آه. الأسعار والمنتجات والصور والكلام بتتعدل من لوحة أدمن أو ملف محتوى بسيط، وبشرحلك كل ده يوم الإطلاق." },
    { q: "إيه اللي بيحصل بعد الإطلاق؟", a: "معاك ٣٠ يوم إصلاحات من غير فلوس زيادة. بعد كده أنا على بعد رسالة واتساب لأي تحديث أو ميزة جديدة." },
  ],
};
