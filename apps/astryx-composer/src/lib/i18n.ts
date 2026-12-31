import type { Locale, LocalizedText } from "./types.ts";

export const LOCALE_NATIVE_NAMES: Record<Locale, string> = {
  en: "English",
  "fr-FR": "Français",
  "es-ES": "Español",
  "ar-SA": "العربية",
};

type Dictionary = {
  appTitle: string;
  appSubtitle: string;
  scriptedMode: string;
  liveMode: string;
  liveUnavailable: string;
  descriptionLabel: string;
  descriptionPlaceholder: string;
  generate: string;
  examplePrompts: string;
  presets: string;
  presetSettings: string;
  presetPricing: string;
  presetContact: string;
  presetSignin: string;
  presetDashboard: string;
  preview: string;
  jsonPanel: string;
  copyJson: string;
  downloadJson: string;
  downloadSchema: string;
  resetJson: string;
  jsonInvalid: string;
  emptyDescription: string;
  descriptionTooLong: string;
  themeLight: string;
  themeDark: string;
  localeLabel: string;
  catalogTitle: string;
  catalogSearch: string;
  catalogCategory: string;
  catalogAll: string;
  catalogInsert: string;
  catalogEmpty: string;
  catalogEmptyDescription: string;
  catalogImport: string;
  catalogProps: string;
  demoAction: string;
  liveError: string;
  useScripted: string;
  generating: string;
  unrecognized: string;
  emptyInterpret: string;
  categoryLayout: string;
  categoryContent: string;
  categoryActions: string;
  categoryForms: string;
  categoryFeedback: string;
  modeLabel: string;
  notes: string;
};

export const SHELL_STRINGS: Record<Locale, Dictionary> = {
  en: {
    appTitle: "Astryx Composer",
    appSubtitle: "Describe a screen or pick a preset. The same JSON layout renders with Astryx components.",
    scriptedMode: "Scripted demo — keyword-based, no AI model",
    liveMode: "Live model",
    liveUnavailable: "Live model is unavailable",
    descriptionLabel: "Describe a screen",
    descriptionPlaceholder: "Try “pricing cards” or “settings with phone”",
    generate: "Generate",
    examplePrompts: "Example prompts",
    presets: "Presets",
    presetSettings: "Settings page",
    presetPricing: "Pricing cards",
    presetContact: "Contact form",
    presetSignin: "Sign-in",
    presetDashboard: "Project dashboard",
    preview: "Preview",
    jsonPanel: "Layout JSON",
    copyJson: "Copy JSON",
    downloadJson: "Download JSON",
    downloadSchema: "Download JSON Schema",
    resetJson: "Reset JSON",
    jsonInvalid: "JSON is invalid",
    emptyDescription: "Enter a description before generating.",
    descriptionTooLong: "Descriptions are limited to 1,000 characters.",
    themeLight: "Light",
    themeDark: "Dark",
    localeLabel: "Language",
    catalogTitle: "Component catalog",
    catalogSearch: "Search components",
    catalogCategory: "Category",
    catalogAll: "All",
    catalogInsert: "Insert",
    catalogEmpty: "No components match",
    catalogEmptyDescription: "Try another name, keyword, or category.",
    catalogImport: "Import",
    catalogProps: "Allowed props",
    demoAction: "Demo action",
    liveError: "The live model could not produce a valid screen.",
    useScripted: "Use the scripted interpreter",
    generating: "Generating…",
    unrecognized: "The scripted interpreter did not recognize that request. Try an example prompt.",
    emptyInterpret: "Enter a description before generating.",
    categoryLayout: "Layout",
    categoryContent: "Content",
    categoryActions: "Actions",
    categoryForms: "Forms",
    categoryFeedback: "Feedback",
    modeLabel: "Interpreter",
    notes: "Notes",
  },
  "fr-FR": {
    appTitle: "Astryx Composer",
    appSubtitle: "Décrivez un écran ou choisissez un préréglage. Le même JSON s’affiche avec les composants Astryx.",
    scriptedMode: "Démo scriptée — mots-clés, sans modèle d’IA",
    liveMode: "Modèle en direct",
    liveUnavailable: "Le modèle en direct est indisponible",
    descriptionLabel: "Décrire un écran",
    descriptionPlaceholder: "Essayez « tarifs » ou « paramètres avec téléphone »",
    generate: "Générer",
    examplePrompts: "Exemples",
    presets: "Préréglages",
    presetSettings: "Page de paramètres",
    presetPricing: "Cartes tarifaires",
    presetContact: "Formulaire de contact",
    presetSignin: "Connexion",
    presetDashboard: "Tableau de bord",
    preview: "Aperçu",
    jsonPanel: "JSON de mise en page",
    copyJson: "Copier le JSON",
    downloadJson: "Télécharger le JSON",
    downloadSchema: "Télécharger le schéma JSON",
    resetJson: "Réinitialiser le JSON",
    jsonInvalid: "Le JSON est invalide",
    emptyDescription: "Saisissez une description avant de générer.",
    descriptionTooLong: "Les descriptions sont limitées à 1 000 caractères.",
    themeLight: "Clair",
    themeDark: "Sombre",
    localeLabel: "Langue",
    catalogTitle: "Catalogue de composants",
    catalogSearch: "Rechercher des composants",
    catalogCategory: "Catégorie",
    catalogAll: "Toutes",
    catalogInsert: "Insérer",
    catalogEmpty: "Aucun composant ne correspond",
    catalogEmptyDescription: "Essayez un autre nom, mot-clé ou une autre catégorie.",
    catalogImport: "Import",
    catalogProps: "Props autorisées",
    demoAction: "Action de démo",
    liveError: "Le modèle en direct n’a pas pu produire un écran valide.",
    useScripted: "Utiliser l’interpréteur scripté",
    generating: "Génération…",
    unrecognized: "L’interpréteur scripté n’a pas reconnu cette demande. Essayez un exemple.",
    emptyInterpret: "Saisissez une description avant de générer.",
    categoryLayout: "Mise en page",
    categoryContent: "Contenu",
    categoryActions: "Actions",
    categoryForms: "Formulaires",
    categoryFeedback: "Retour",
    modeLabel: "Interpréteur",
    notes: "Notes",
  },
  "es-ES": {
    appTitle: "Astryx Composer",
    appSubtitle: "Describe una pantalla o elige un ajuste. El mismo JSON se muestra con componentes Astryx.",
    scriptedMode: "Demo con script — por palabras clave, sin modelo de IA",
    liveMode: "Modelo en vivo",
    liveUnavailable: "El modelo en vivo no está disponible",
    descriptionLabel: "Describe una pantalla",
    descriptionPlaceholder: "Prueba «precios» o «configuración con teléfono»",
    generate: "Generar",
    examplePrompts: "Ejemplos",
    presets: "Ajustes predefinidos",
    presetSettings: "Página de configuración",
    presetPricing: "Tarjetas de precios",
    presetContact: "Formulario de contacto",
    presetSignin: "Inicio de sesión",
    presetDashboard: "Panel del proyecto",
    preview: "Vista previa",
    jsonPanel: "JSON de diseño",
    copyJson: "Copiar JSON",
    downloadJson: "Descargar JSON",
    downloadSchema: "Descargar esquema JSON",
    resetJson: "Restablecer JSON",
    jsonInvalid: "El JSON no es válido",
    emptyDescription: "Escribe una descripción antes de generar.",
    descriptionTooLong: "Las descripciones están limitadas a 1.000 caracteres.",
    themeLight: "Claro",
    themeDark: "Oscuro",
    localeLabel: "Idioma",
    catalogTitle: "Catálogo de componentes",
    catalogSearch: "Buscar componentes",
    catalogCategory: "Categoría",
    catalogAll: "Todas",
    catalogInsert: "Insertar",
    catalogEmpty: "Ningún componente coincide",
    catalogEmptyDescription: "Prueba otro nombre, palabra clave o categoría.",
    catalogImport: "Importación",
    catalogProps: "Props permitidas",
    demoAction: "Acción de demo",
    liveError: "El modelo en vivo no pudo producir una pantalla válida.",
    useScripted: "Usar el intérprete con script",
    generating: "Generando…",
    unrecognized: "El intérprete con script no reconoció esa petición. Prueba un ejemplo.",
    emptyInterpret: "Escribe una descripción antes de generar.",
    categoryLayout: "Diseño",
    categoryContent: "Contenido",
    categoryActions: "Acciones",
    categoryForms: "Formularios",
    categoryFeedback: "Avisos",
    modeLabel: "Intérprete",
    notes: "Notas",
  },
  "ar-SA": {
    appTitle: "Astryx Composer",
    appSubtitle: "صف شاشة أو اختر إعدادًا مسبقًا. يُعرض نفس تخطيط JSON بمكوّنات Astryx.",
    scriptedMode: "عرض نصي — يعتمد على الكلمات المفتاحية، بلا نموذج ذكاء اصطناعي",
    liveMode: "نموذج مباشر",
    liveUnavailable: "النموذج المباشر غير متاح",
    descriptionLabel: "صف شاشة",
    descriptionPlaceholder: "جرّب «أسعار» أو «إعدادات مع هاتف»",
    generate: "إنشاء",
    examplePrompts: "أمثلة",
    presets: "إعدادات مسبقة",
    presetSettings: "صفحة الإعدادات",
    presetPricing: "بطاقات الأسعار",
    presetContact: "نموذج التواصل",
    presetSignin: "تسجيل الدخول",
    presetDashboard: "لوحة المشروع",
    preview: "معاينة",
    jsonPanel: "JSON التخطيط",
    copyJson: "نسخ JSON",
    downloadJson: "تنزيل JSON",
    downloadSchema: "تنزيل مخطط JSON",
    resetJson: "إعادة JSON",
    jsonInvalid: "JSON غير صالح",
    emptyDescription: "أدخل وصفًا قبل الإنشاء.",
    descriptionTooLong: "الوصف محدود بـ 1000 حرف.",
    themeLight: "فاتح",
    themeDark: "داكن",
    localeLabel: "اللغة",
    catalogTitle: "كتالوج المكوّنات",
    catalogSearch: "البحث في المكوّنات",
    catalogCategory: "الفئة",
    catalogAll: "الكل",
    catalogInsert: "إدراج",
    catalogEmpty: "لا توجد مكوّنات مطابقة",
    catalogEmptyDescription: "جرّب اسمًا أو كلمة أو فئة أخرى.",
    catalogImport: "الاستيراد",
    catalogProps: "الخصائص المسموحة",
    demoAction: "إجراء تجريبي",
    liveError: "تعذر على النموذج المباشر إنشاء شاشة صالحة.",
    useScripted: "استخدام المفسّر النصي",
    generating: "جارٍ الإنشاء…",
    unrecognized: "لم يتعرّف المفسّر النصي على هذا الطلب. جرّب مثالًا.",
    emptyInterpret: "أدخل وصفًا قبل الإنشاء.",
    categoryLayout: "التخطيط",
    categoryContent: "المحتوى",
    categoryActions: "الإجراءات",
    categoryForms: "النماذج",
    categoryFeedback: "التنبيهات",
    modeLabel: "المفسّر",
    notes: "ملاحظات",
  },
};

export function t(locale: Locale): Dictionary {
  return SHELL_STRINGS[locale];
}

export function resolveLocalizedText(text: LocalizedText, locale: Locale): string {
  if (typeof text === "string") return text;
  if (locale !== "en") {
    const translated = text[locale];
    if (typeof translated === "string" && translated.length > 0) return translated;
  }
  return text.en;
}

export function formatCurrency(amount: number, locale: Locale): string {
  const tag = locale === "en" ? "en-US" : locale;
  return new Intl.NumberFormat(tag, { style: "currency", currency: "USD" }).format(amount);
}

export function examplePrompts(locale: Locale): string[] {
  switch (locale) {
    case "en":
      return [
        "pricing cards",
        "settings with phone and newsletter",
        "contact form with banner",
        "sign in",
        "project dashboard with warning",
        "compact pricing card",
      ];
    case "fr-FR":
      return [
        "tarifs",
        "paramètres avec téléphone",
        "formulaire de contact",
        "connexion",
        "tableau de bord",
      ];
    case "es-ES":
      return [
        "precios",
        "configuración con teléfono",
        "formulario de contacto",
        "iniciar sesión",
        "panel del proyecto",
      ];
    case "ar-SA":
      return ["أسعار", "إعدادات", "تواصل", "تسجيل الدخول", "لوحة المشروع"];
    default: {
      const exhaustive: never = locale;
      return exhaustive;
    }
  }
}
