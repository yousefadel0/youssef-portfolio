import type { Project } from "./types";

export const maskan: Project = {
  slug: "maskan",
  index: 5,
  name: "Maskan",
  year: "2026",
  theme: { bg: "#C9B79A", fg: "#1C1A16", accent: "#1C1A16", onAccent: "#EDE7DC", muted: "#4A4234" },
  palette: [
    { name: "Limestone", hex: "#EDE7DC" },
    { name: "Sandstone", hex: "#C9B79A" },
    { name: "Basalt", hex: "#1C1A16" },
    { name: "Brick", hex: "#9A4A2F" },
    { name: "Palm", hex: "#3E5B45" },
  ],
  fonts: {
    display: { name: "Instrument Serif", cssVar: "--font-instrument-serif" },
    body: { name: "Inter", cssVar: "--font-inter" },
  },
  stack: ["Next.js App Router", "TypeScript", "Tailwind CSS", "Framer Motion", "SVG floor plans", "Unit inventory model", "Installment calculator", "Zod"],
  copy: {
    en: {
      type: "New-homes sales platform",
      tagline: "Pick the exact unit, not a listing.",
      client: "Developers selling apartments and chalets in New Cairo, Sheikh Zayed and the North Coast",
      platform: "Web app · live building, unit sheet, holds and viewings",
      summary:
        "A developer's sales site where buyers choose their exact unit from the live building, see its plan and real installment, and hold it for 48 hours or book a viewing.",
      problem:
        "New homes are sold through Facebook groups and 'price in DM'. Buyers can't see which units are still free, don't know what the installment really is, and wait for a call back to learn a unit was sold last week. Developers lose serious buyers to that friction.",
      approach: [
        { title: "The building is the menu", text: "Every unit is drawn on its floor with a clear status: available, reserved, sold or launching later. Buyers pick a home, not a listing." },
        { title: "The installment comes first", text: "Down payment, years and monthly or quarterly payments update on the spot, because that is how people here actually decide." },
        { title: "A lead the sales team can act on", text: "A 48-hour hold or a booked viewing arrives with the exact unit, plan and phone number. No more 'hi, price?'." },
      ],
      features: [
        { title: "Live building view", text: "Floor-by-floor elevation for each tower, every unit coloured by its sales status." },
        { title: "Four sales statuses", text: "Available, reserved, sold and launching soon, with live counts per building." },
        { title: "Unit sheet with floor plan", text: "Layout drawing, area, view and delivery date for each unit." },
        { title: "Payment plan calculator", text: "Down payment, years, monthly or quarterly, with the real amount." },
        { title: "48-hour hold and viewings", text: "Reserve a unit while sales confirms, or pick a day and time to visit." },
        { title: "Launch alerts and compare", text: "Get notified when upcoming floors launch, and compare up to three units side by side." },
      ],
      results: [
        { value: "1 tap", label: "From the building to a unit's plan and price" },
        { value: "4", label: "Sales statuses, visible on every floor" },
        { value: "48 h", label: "Unit hold while sales confirms" },
        { value: "AA", label: "WCAG contrast and keyboard navigation" },
      ],
    },
    ar: {
      type: "منصة بيع وحدات جديدة",
      tagline: "اختار وحدتك بالظبط، مش إعلان.",
      client: "مطوّرين بيبيعوا شقق وشاليهات في التجمع وزايد والساحل",
      platform: "تطبيق ويب · المبنى لايف، تفاصيل الوحدة، حجز ومعاينات",
      summary: "موقع مطوّر عقاري المشتري فيه بيختار وحدته بالظبط من المبنى، بيشوف المسقط والقسط الحقيقي، وبيحجزها ٤٨ ساعة أو بيحجز معاينة.",
      problem:
        "الوحدات الجديدة بتتباع في جروبات فيسبوك و'السعر في الخاص'. المشتري مش شايف إيه اللي لسه متاح، مش عارف القسط هيبقى كام فعلاً، وبيستنى حد يكلمه عشان يعرف إن الوحدة اتباعت من أسبوع. المطوّرين بيخسروا مشترين جادين بسبب اللف ده.",
      approach: [
        { title: "المبنى هو المنيو", text: "كل وحدة مرسومة في دورها وحالتها واضحة: متاحة، محجوزة، اتباعت، أو هتنزل بعدين. المشتري بيختار بيت، مش إعلان." },
        { title: "القسط أول حاجة", text: "المقدم وعدد السنين والقسط الشهري أو الربع سنوي بيتحدّثوا على طول، لأن الناس هنا بتقرر كده فعلاً." },
        { title: "عميل فريق المبيعات يقدر يشتغل عليه", text: "حجز ٤٨ ساعة أو معاينة بيوصل ومعاه الوحدة بالظبط وخطة الدفع ورقم الموبايل. مفيش 'هاي، السعر؟' تاني." },
      ],
      features: [
        { title: "المبنى لايف", text: "واجهة كل برج دور بدور، وكل وحدة متلوّنة بحالة البيع بتاعتها." },
        { title: "أربع حالات بيع", text: "متاحة ومحجوزة واتباعت وهتنزل قريب، وعدد كل حالة في كل مبنى." },
        { title: "تفاصيل الوحدة بالمسقط", text: "رسم المسقط والمساحة والفيو وميعاد الاستلام لكل وحدة." },
        { title: "حاسبة خطة الدفع", text: "المقدم والسنين، شهري أو ربع سنوي، والمبلغ الحقيقي." },
        { title: "حجز ٤٨ ساعة ومعاينات", text: "تحجز الوحدة لحد ما المبيعات تأكد، أو تختار يوم وميعاد للزيارة." },
        { title: "تنبيه الإطلاق والمقارنة", text: "تتبلّغ لما الأدوار الجاية تنزل، وتقارن لحد ٣ وحدات جنب بعض." },
      ],
      results: [
        { value: "1 tap", label: "من المبنى لمسقط الوحدة وسعرها" },
        { value: "4", label: "حالات بيع ظاهرة في كل دور" },
        { value: "48 h", label: "حجز الوحدة لحد ما المبيعات تأكد" },
        { value: "AA", label: "تباين WCAG وتنقّل بالكيبورد" },
      ],
    },
  },
};
