import { formatCurrency } from "./i18n.ts";
import {
  cloneJson,
  type LayoutNode,
  type LayoutSpec,
  type LocalizedText,
  type PresetId,
} from "./types.ts";

function L(en: string, fr: string, es: string, ar: string): LocalizedText {
  return { en, "fr-FR": fr, "es-ES": es, "ar-SA": ar };
}

function price(amount: number): LocalizedText {
  return {
    en: formatCurrency(amount, "en"),
    "fr-FR": formatCurrency(amount, "fr-FR"),
    "es-ES": formatCurrency(amount, "es-ES"),
    "ar-SA": formatCurrency(amount, "ar-SA"),
  };
}

function node(
  id: string,
  component: LayoutNode["component"],
  props: Record<string, unknown> = {},
  children?: LayoutNode[],
): LayoutNode {
  return children ? { id, component, props, children } : { id, component, props };
}

function pricingCard(
  id: string,
  name: LocalizedText,
  amount: number,
  features: LocalizedText[],
  cta: LocalizedText,
  popular: boolean,
  highlighted: boolean,
): LayoutNode {
  const children: LayoutNode[] = [
    node(`${id}-name`, "Heading", { text: name, level: 3 }),
    node(`${id}-price`, "Text", { text: price(amount), type: "large" }),
  ];
  if (popular) {
    children.push(
      node(`${id}-popular`, "Badge", {
        label: L("Popular", "Populaire", "Popular", "الأكثر شيوعًا"),
        variant: "info",
      }),
    );
  }
  features.forEach((feature, index) => {
    children.push(node(`${id}-feat-${index + 1}`, "Text", { text: feature, type: "supporting" }));
  });
  children.push(node(`${id}-div`, "Divider", {}));
  children.push(node(`${id}-cta`, "Button", { label: cta, variant: highlighted ? "primary" : "secondary" }));
  return node(id, "Card", { padding: 4, variant: highlighted ? "blue" : "default" }, children);
}

export function buildPricingSpec(cardCount: 1 | 2 | 3 = 3): LayoutSpec {
  const plans = [
    pricingCard(
      "plan-starter",
      L("Starter", "Débutant", "Inicial", "المبتدئ"),
      0,
      [
        L("1 fictional workspace", "1 espace fictif", "1 espacio ficticio", "مساحة عمل خيالية واحدة"),
        L("Community support", "Support communautaire", "Soporte comunitario", "دعم المجتمع"),
      ],
      L("Choose Starter", "Choisir Débutant", "Elegir Inicial", "اختيار المبتدئ"),
      false,
      false,
    ),
    pricingCard(
      "plan-pro",
      L("Pro", "Pro", "Pro", "احترافي"),
      12,
      [
        L("5 fictional workspaces", "5 espaces fictifs", "5 espacios ficticios", "خمس مساحات خيالية"),
        L("Email support", "Support par e-mail", "Soporte por correo", "دعم بالبريد"),
      ],
      L("Choose Pro", "Choisir Pro", "Elegir Pro", "اختيار الاحترافي"),
      true,
      true,
    ),
    pricingCard(
      "plan-team",
      L("Team", "Équipe", "Equipo", "الفريق"),
      29,
      [
        L("Unlimited fictional seats", "Sièges fictifs illimités", "Plazas ficticias ilimitadas", "مقاعد خيالية بلا حد"),
        L("Priority support", "Support prioritaire", "Soporte prioritario", "دعم ذو أولوية"),
      ],
      L("Choose Team", "Choisir Équipe", "Elegir Equipo", "اختيار الفريق"),
      false,
      false,
    ),
  ].slice(0, cardCount);

  return {
    version: 1,
    title: L("Simple pricing", "Tarifs simples", "Precios simples", "أسعار بسيطة"),
    root: node("root", "VStack", { gap: 4 }, [
      node("heading", "Heading", {
        text: L("Simple pricing", "Tarifs simples", "Precios simples", "أسعار بسيطة"),
        level: 2,
      }),
      node("intro", "Text", {
        text: L(
          "Fictional plans for a demo workspace. No real charges.",
          "Offres fictives pour un espace de démo. Aucun paiement réel.",
          "Planes ficticios para un espacio de demo. Sin cargos reales.",
          "خطط خيالية لمساحة تجريبية. لا رسوم حقيقية.",
        ),
        type: "supporting",
      }),
      node(
        "plans",
        "Grid",
        { columns: Math.min(cardCount, 3) as 1 | 2 | 3, gap: 4 },
        plans,
      ),
    ]),
  };
}

const SETTINGS: LayoutSpec = {
  version: 1,
  title: L("Account settings", "Paramètres du compte", "Configuración de la cuenta", "إعدادات الحساب"),
  root: node("root", "VStack", { gap: 4 }, [
    node("heading", "Heading", {
      text: L("Account settings", "Paramètres du compte", "Configuración de la cuenta", "إعدادات الحساب"),
      level: 2,
    }),
    node("profile", "Card", { padding: 4 }, [
      node("profile-fields", "VStack", { gap: 3 }, [
        node("profile-heading", "Heading", {
          text: L("Profile", "Profil", "Perfil", "الملف الشخصي"),
          level: 3,
        }),
        node("display-name", "TextInput", {
          label: L("Display name", "Nom affiché", "Nombre visible", "الاسم المعروض"),
          defaultValue: "Alex Rivera",
        }),
        node("email", "TextInput", {
          label: L("Email", "E-mail", "Correo", "البريد الإلكتروني"),
          defaultValue: "alex.rivera@example.com",
        }),
      ]),
    ]),
    node("notifications", "Card", { padding: 4 }, [
      node("notify-fields", "VStack", { gap: 3 }, [
        node("notify-heading", "Heading", {
          text: L("Notifications", "Notifications", "Notificaciones", "الإشعارات"),
          level: 3,
        }),
        node("email-notify", "Switch", {
          label: L("Email notifications", "Notifications par e-mail", "Notificaciones por correo", "إشعارات البريد"),
          defaultValue: true,
        }),
        node("push-notify", "Switch", {
          label: L("Product updates", "Mises à jour produit", "Novedades del producto", "تحديثات المنتج"),
          defaultValue: false,
        }),
      ]),
    ]),
    node("actions", "HStack", { gap: 3 }, [
      node("save", "Button", {
        label: L("Save changes", "Enregistrer", "Guardar cambios", "حفظ التغييرات"),
        variant: "primary",
      }),
      node("reset", "Button", {
        label: L("Reset", "Réinitialiser", "Restablecer", "إعادة تعيين"),
        variant: "secondary",
      }),
    ]),
  ]),
};

const CONTACT: LayoutSpec = {
  version: 1,
  title: L("Contact us", "Nous contacter", "Contacto", "تواصل معنا"),
  root: node("root", "VStack", { gap: 4 }, [
    node("heading", "Heading", {
      text: L("Contact us", "Nous contacter", "Contacto", "تواصل معنا"),
      level: 2,
    }),
    node("contact-card", "Card", { padding: 4 }, [
      node("contact-fields", "VStack", { gap: 3 }, [
        node("contact-name", "TextInput", {
          label: L("Name", "Nom", "Nombre", "الاسم"),
          defaultValue: "Jordan Lee",
        }),
        node("contact-email", "TextInput", {
          label: L("Email", "E-mail", "Correo", "البريد الإلكتروني"),
          defaultValue: "jordan.lee@example.com",
        }),
        node("contact-message", "TextArea", {
          label: L("Message", "Message", "Mensaje", "الرسالة"),
          defaultValue: "Hello from a fictional demo workspace.",
        }),
        node("contact-consent", "CheckboxInput", {
          label: L(
            "I agree to be contacted about this fictional request",
            "J’accepte d’être contacté au sujet de cette demande fictive",
            "Acepto que me contacten sobre esta solicitud ficticia",
            "أوافق على التواصل بشأن هذا الطلب الخيالي",
          ),
          defaultValue: false,
        }),
        node("contact-send", "Button", {
          label: L("Send", "Envoyer", "Enviar", "إرسال"),
          variant: "primary",
        }),
      ]),
    ]),
  ]),
};

const SIGNIN: LayoutSpec = {
  version: 1,
  title: L("Sign in", "Connexion", "Iniciar sesión", "تسجيل الدخول"),
  root: node("root", "VStack", { gap: 4, align: "center" }, [
    node("signin-card", "Card", { padding: 4 }, [
      node("signin-fields", "VStack", { gap: 3 }, [
        node("heading", "Heading", {
          text: L("Sign in", "Connexion", "Iniciar sesión", "تسجيل الدخول"),
          level: 2,
        }),
        node("signin-note", "Text", {
          text: L(
            "Demo only. Do not enter a real password.",
            "Démo uniquement. N’entrez pas de vrai mot de passe.",
            "Solo demo. No introduzcas una contraseña real.",
            "عرض تجريبي فقط. لا تدخل كلمة مرور حقيقية.",
          ),
          type: "supporting",
        }),
        node("signin-email", "TextInput", {
          label: L("Email", "E-mail", "Correo", "البريد الإلكتروني"),
          defaultValue: "alex.rivera@example.com",
        }),
        node("signin-password", "TextInput", {
          label: L("Password", "Mot de passe", "Contraseña", "كلمة المرور"),
          defaultValue: "demo-only",
        }),
        node("signin-remember", "CheckboxInput", {
          label: L("Remember me", "Se souvenir de moi", "Recordarme", "تذكرني"),
          defaultValue: true,
        }),
        node("signin-submit", "Button", {
          label: L("Sign in", "Se connecter", "Entrar", "تسجيل الدخول"),
          variant: "primary",
        }),
      ]),
    ]),
  ]),
};

const DASHBOARD: LayoutSpec = {
  version: 1,
  title: L("Project dashboard", "Tableau de bord du projet", "Panel del proyecto", "لوحة المشروع"),
  root: node("root", "VStack", { gap: 4 }, [
    node("heading", "Heading", {
      text: L("Project dashboard", "Tableau de bord du projet", "Panel del proyecto", "لوحة المشروع"),
      level: 2,
    }),
    node("dash-banner", "Banner", {
      status: "info",
      title: L("Sprint snapshot", "Aperçu du sprint", "Resumen del sprint", "لمحة عن السبرنت"),
      description: L(
        "Fictional progress for the Northwind demo project.",
        "Progression fictive du projet de démo Northwind.",
        "Progreso ficticio del proyecto de demo Northwind.",
        "تقدم خيالي لمشروع العرض نورثويند.",
      ),
    }),
    node("dash-grid", "Grid", { columns: 3, gap: 4 }, [
      node("card-design", "Card", { padding: 4 }, [
        node("design-stack", "VStack", { gap: 3 }, [
          node("design-title", "Heading", {
            text: L("Design", "Design", "Diseño", "التصميم"),
            level: 3,
          }),
          node("design-progress", "ProgressBar", {
            label: L("Design progress", "Progression du design", "Progreso de diseño", "تقدم التصميم"),
            value: 72,
          }),
        ]),
      ]),
      node("card-build", "Card", { padding: 4 }, [
        node("build-stack", "VStack", { gap: 3 }, [
          node("build-title", "Heading", {
            text: L("Build", "Réalisation", "Construcción", "البناء"),
            level: 3,
          }),
          node("build-progress", "ProgressBar", {
            label: L("Build progress", "Progression de la réalisation", "Progreso de construcción", "تقدم البناء"),
            value: 48,
          }),
        ]),
      ]),
      node("card-review", "Card", { padding: 4 }, [
        node("review-stack", "VStack", { gap: 3 }, [
          node("review-title", "Heading", {
            text: L("Review", "Revue", "Revisión", "المراجعة"),
            level: 3,
          }),
          node("review-progress", "ProgressBar", {
            label: L("Review progress", "Progression de la revue", "Progreso de revisión", "تقدم المراجعة"),
            value: 20,
          }),
        ]),
      ]),
    ]),
    node("team-card", "Card", { padding: 4 }, [
      node("team-stack", "VStack", { gap: 3 }, [
        node("team-title", "Heading", {
          text: L("Team", "Équipe", "Equipo", "الفريق"),
          level: 3,
        }),
        node("member-alex", "HStack", { gap: 3, align: "center" }, [
          node("avatar-alex", "Avatar", { name: "Alex Rivera" }),
          node("name-alex", "Text", { text: "Alex Rivera" }),
          node("status-alex", "Badge", {
            label: L("Owner", "Responsable", "Responsable", "المالك"),
            variant: "info",
          }),
        ]),
        node("member-samira", "HStack", { gap: 3, align: "center" }, [
          node("avatar-samira", "Avatar", { name: "Samira Okonkwo" }),
          node("name-samira", "Text", { text: "Samira Okonkwo" }),
          node("status-samira", "Badge", {
            label: L("Active", "Actif", "Activo", "نشط"),
            variant: "success",
          }),
        ]),
        node("member-kenji", "HStack", { gap: 3, align: "center" }, [
          node("avatar-kenji", "Avatar", { name: "Kenji Sato" }),
          node("name-kenji", "Text", { text: "Kenji Sato" }),
          node("status-kenji", "Badge", {
            label: L("Away", "Absent", "Ausente", "غائب"),
            variant: "warning",
          }),
        ]),
      ]),
    ]),
  ]),
};

const PRESETS: Record<PresetId, LayoutSpec> = {
  settings: SETTINGS,
  pricing: buildPricingSpec(3),
  contact: CONTACT,
  signin: SIGNIN,
  dashboard: DASHBOARD,
};

export function getPreset(id: PresetId): LayoutSpec {
  return cloneJson(PRESETS[id]);
}

export function listPresets(): Record<PresetId, LayoutSpec> {
  return cloneJson(PRESETS);
}

export function starterSpec(): LayoutSpec {
  return {
    version: 1,
    title: L("Starter card", "Carte de départ", "Tarjeta inicial", "بطاقة البداية"),
    root: node("root", "VStack", { gap: 3 }, [
      node("heading", "Heading", {
        text: L("Starter card", "Carte de départ", "Tarjeta inicial", "بطاقة البداية"),
        level: 2,
      }),
      node("starter", "Card", { padding: 4 }, [
        node("starter-text", "Text", {
          text: L(
            "Describe a screen or pick a preset to compose a layout.",
            "Décrivez un écran ou choisissez un préréglage pour composer une mise en page.",
            "Describe una pantalla o elige un ajuste para componer un diseño.",
            "صف شاشة أو اختر إعدادًا مسبقًا لتكوين تخطيط.",
          ),
        }),
      ]),
    ]),
  };
}

