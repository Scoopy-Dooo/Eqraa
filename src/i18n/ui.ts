export const ui = { ar: {
  firstName: "الاسم الأول", lastName: "الاسم الثاني (اختياري)", phone: "رقم الهاتف", phoneNumber: "رقم الهاتف بدون مفتاح", pin: "الرمز السري (6 أرقام)",
  gender: "الجنس", male: "ذكر", female: "أنثى", avatar: "اختر صورتك", register: "إنشاء الحساب", login: "دخول",
  toLogin: "لديك حساب؟ سجّل الدخول", toRegister: "ليس لديك حساب؟ أنشئ حسابًا", generic: "تعذّر إكمال الطلب. راجع البيانات وحاول مرة أخرى",
  offline: "لا يوجد اتصال بالإنترنت", rate: "محاولات كثيرة. حاول لاحقًا", theme: "تبديل المظهر", logout: "تسجيل الخروج",
  hello: "أهلًا", waitTitle: "بانتظار إضافتك إلى ختمة", waitBody: "تم إنشاء حسابك. سيضيفك المشرف إلى مجموعة ويحدد لك مكانك، وسيظهر جزؤك اليومي هنا.",
  nav: { home: "الرئيسية", khatmah: "الختمة", ranking: "الترتيب", history: "السجل", profile: "حسابي" }, soon: "قريبًا" } } as const;

/** Countries shown in the phone prefix picker, ordered by region. */
export const PHONE_COUNTRIES = [
  // East Africa
  { code: "SD", dial: "+249", flag: "🇸🇩", name: "السودان",          placeholder: "91 234 5678" },
  { code: "EG", dial: "+20",  flag: "🇪🇬", name: "مصر",              placeholder: "100 234 5678" },
  // Gulf
  { code: "SA", dial: "+966", flag: "🇸🇦", name: "السعودية",         placeholder: "50 123 4567" },
  { code: "AE", dial: "+971", flag: "🇦🇪", name: "الإمارات",         placeholder: "50 123 4567" },
  { code: "KW", dial: "+965", flag: "🇰🇼", name: "الكويت",           placeholder: "5000 1234"   },
  { code: "QA", dial: "+974", flag: "🇶🇦", name: "قطر",              placeholder: "5000 1234"   },
  { code: "BH", dial: "+973", flag: "🇧🇭", name: "البحرين",          placeholder: "3600 0000"   },
  { code: "OM", dial: "+968", flag: "🇴🇲", name: "عُمان",            placeholder: "9200 0000"   },
  // Levant & North Africa
  { code: "JO", dial: "+962", flag: "🇯🇴", name: "الأردن",           placeholder: "79 000 0000" },
  { code: "LB", dial: "+961", flag: "🇱🇧", name: "لبنان",            placeholder: "71 000 000"  },
  { code: "LY", dial: "+218", flag: "🇱🇾", name: "ليبيا",            placeholder: "91 000 0000" },
  { code: "TN", dial: "+216", flag: "🇹🇳", name: "تونس",             placeholder: "20 000 000"  },
  { code: "DZ", dial: "+213", flag: "🇩🇿", name: "الجزائر",          placeholder: "55 000 0000" },
  { code: "MA", dial: "+212", flag: "🇲🇦", name: "المغرب",           placeholder: "61 000 0000" },
] as const;

export type PhoneCountry = typeof PHONE_COUNTRIES[number];
