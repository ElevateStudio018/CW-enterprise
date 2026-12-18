// The admin's words for the parts of the content: what each section type is called, which fields it has and what
// they are called, with length hints. The editor builds its forms from this; change summaries name changes with it.
import type { ColorRole, SectionType } from "./schema.ts";

export type FieldKind =
  | "text"
  | "textarea"
  | "paragraphs"
  | "link"
  | "image"
  | "optionalImage"
  | "number"
  | "year"
  | "icon"
  | "select"
  | "toggle"
  | "collection"
  | "optionalLink"
  /** A nested object, its own fields under one heading. */
  | "group"
  /** Where a link goes, without a text of its own. */
  | "href"
  | "decimal"
  /** The last part of a page's address. */
  | "slug"
  /** Title and description for search engines, with a preview of the search result. */
  | "seo"
  /** A month as "2025-06", picked from lists (see components/admin/editor/MonthField.tsx). */
  | "month";

export interface FieldSpec {
  key: string;
  label: string;
  kind: FieldKind;
  /** Shown under the field. */
  hint?: string;
  /** Characters that fit well; the editor counts down towards it. */
  recommended?: number;
  options?: { value: string; label: string }[];
  /** For collections: the fields of each item, what one item is called and the field naming it in lists. */
  item?: { label: string; fields: FieldSpec[]; titleKey: string; max?: number };
  /** What the image is cropped for. */
  imageUsage?: "hero" | "card" | "photo" | "square" | "portrait" | "logo" | "favicon";
  /** For groups: the nested object's fields. */
  fields?: FieldSpec[];
  /** What kind of text a text field holds (the right keyboard on phones, checked as such). */
  input?: "email" | "url" | "tel" | "color" | "analytics";
  placeholder?: string;
  /** For months: may be left empty (stored as ""), switched on with this text, e.g. "Pågår". */
  emptyLabel?: string;
  /** For months: the key of a month field in the same item this one must not be before. */
  notBefore?: string;
  /** For numbers: the smallest and largest allowed. */
  min?: number;
  max?: number;
}

const link = (key: string, label: string, hint?: string): FieldSpec => ({ key, label, kind: "link", hint });
const heading = (recommended = 60): FieldSpec => ({ key: "heading", label: "Rubrik", kind: "text", recommended });
const intro = (key = "text", label = "Text", recommended = 220): FieldSpec => ({ key, label, kind: "textarea", recommended });

export const sectionTypeLabels: Record<SectionType, { label: string; description: string }> = {
  hero: { label: "Toppen", description: "Den stora bilden med rubrik och knapp högst upp" },
  services: { label: "Tjänster", description: "Korten med alla tjänster" },
  uppdragCarousel: { label: "Uppdrag", description: "Bildspelet med typer av uppdrag" },
  stats: { label: "Siffror", description: "Några siffror om företaget" },
  feature: { label: "Bildband med kort", description: "Ett bildband med rubrik och två kort under" },
  promo: { label: "Erbjudanden", description: "Stora bilder med en färgad textruta" },
  about: { label: "Om oss", description: "Kort om företaget med en bild" },
  process: { label: "Så går det till", description: "Stegen från kontakt till färdigt arbete" },
  faq: { label: "Vanliga frågor", description: "Frågor och svar" },
  contact: { label: "Kontakt", description: "Kontaktuppgifter och offertformulär" },
  map: { label: "Karta", description: "Karta med adressen" },
  pageHero: { label: "Bild överst", description: "En bred bild högst upp på sidan" },
  aboutIntro: { label: "Inledning", description: "Rubrik, text och faktaruta" },
  photoPair: { label: "Två bilder", description: "Två bilder bredvid varandra" },
  band: { label: "Färgat band", description: "Text, en bred bild och mer text på färgad bakgrund" },
  certificates: { label: "Certifikat", description: "Företagets certifikat och behörigheter" },
  uppdragGrid: { label: "Projekt", description: "Alla projekt som kort" },
  cta: { label: "Uppmaning", description: "En rubrik och knapp som leder till offertformuläret" },
  team: { label: "Teamet", description: "Personerna i företaget" },
  gallery: { label: "Bildgalleri", description: "Bilder i ett rutnät" },
  pricelist: { label: "Prislista", description: "Tjänster och priser" },
  testimonials: { label: "Omdömen", description: "Vad kunderna säger" },
  text: { label: "Text", description: "Fri text, med bild och knapp om du vill" },
  timeline: { label: "Tidslinje", description: "Uppdrag eller projekt som staplar på en tidslinje" },
  model: { label: "3D-modell", description: "En 3D-modell som besökaren kan vrida, med rubrik och text" },
  overlay: { label: "Bild med mörk ruta", description: "En bred bild med en mörk textruta som ligger över" },
  beforeAfter: { label: "Före och efter", description: "Två bilder bredvid varandra, märkta före och efter" },
  values: { label: "Mörkt band med kort", description: "Rubrik, text och några kort med symbol på mörk bakgrund" },
  area: { label: "Område och karta", description: "Orterna ni arbetar i och en karta" },
};

const iconHint = "En liten symbol som visas bredvid rubriken.";

export const sectionFields: Record<SectionType, FieldSpec[]> = {
  hero: [
    { key: "heading", label: "Rubrik", kind: "text", recommended: 50, hint: "Syns stort över bilden – håll den kort." },
    intro("text", "Text under rubriken", 140),
    link("button", "Knapp", "Bredvid den visas en knapp som ringer företagets telefonnummer."),
    { key: "image", label: "Bild", kind: "image", imageUsage: "hero" },
  ],
  services: [
    heading(),
    link("link", "Länk bredvid rubriken"),
    { key: "moreHeading", label: "Rubrik i rutan med mindre uppdrag", kind: "text", recommended: 30, hint: "Lämna tomt för att inte visa rutan." },
    {
      key: "moreItems",
      label: "Mindre uppdrag",
      kind: "collection",
      item: { label: "Uppdrag", titleKey: "label", max: 20, fields: [{ key: "label", label: "Text", kind: "text", recommended: 30 }] },
    },
    { key: "ctaHeading", label: "Rubrik i den färgade rutan", kind: "text", recommended: 40, hint: "Lämna tomt för att inte visa rutan." },
    intro("ctaText", "Text i den färgade rutan", 120),
    link("ctaButton", "Knapp i den färgade rutan"),
  ],
  uppdragCarousel: [heading(), intro(), link("link", "Länk")],
  stats: [
    heading(),
    {
      key: "items",
      label: "Siffror",
      kind: "collection",
      item: {
        label: "Siffra",
        titleKey: "label",
        max: 4,
        fields: [
          { key: "label", label: "Text under siffran", kind: "text", recommended: 24 },
          {
            key: "valueType",
            label: "Typ",
            kind: "select",
            options: [
              { value: "number", label: "Ett tal" },
              { value: "yearsSince", label: "År sedan ett årtal (räknas upp av sig själv)" },
            ],
          },
          { key: "value", label: "Tal eller årtal", kind: "number", min: 0, max: 1000000000, hint: "Vid ”År sedan ett årtal”: skriv årtalet, till exempel 2005." },
          { key: "countUp", label: "Räkna upp när den syns", kind: "toggle" },
        ],
      },
    },
  ],
  feature: [
    heading(),
    intro(),
    { key: "image", label: "Bild i bandet", kind: "image", imageUsage: "hero" },
    {
      key: "cards",
      label: "Kort",
      kind: "collection",
      item: {
        label: "Kort",
        titleKey: "heading",
        max: 4,
        fields: [
          heading(40),
          intro("text", "Text", 200),
          { key: "icon", label: "Symbol", kind: "icon", hint: iconHint },
          link("link", "Knapp"),
          { key: "image", label: "Bild", kind: "image", imageUsage: "portrait" },
        ],
      },
    },
  ],
  promo: [
    {
      key: "boxes",
      label: "Erbjudanden",
      kind: "collection",
      item: {
        label: "Erbjudande",
        titleKey: "heading",
        max: 6,
        fields: [
          heading(50),
          intro("text", "Text", 220),
          link("link", "Knapp"),
          { key: "image", label: "Bild", kind: "image", imageUsage: "hero" },
          {
            key: "side",
            label: "Textrutans plats på stor skärm",
            kind: "select",
            options: [
              { value: "left", label: "Till vänster" },
              { value: "right", label: "Till höger" },
            ],
          },
        ],
      },
    },
  ],
  about: [
    heading(),
    { key: "subheading", label: "Ingress", kind: "textarea", recommended: 220 },
    intro("text", "Text", 400),
    {
      key: "facts",
      label: "Fakta under texten",
      kind: "collection",
      item: {
        label: "Fakta",
        titleKey: "label",
        max: 12,
        fields: [
          { key: "label", label: "Etikett", kind: "text", recommended: 20 },
          { key: "value", label: "Värde", kind: "text", recommended: 40 },
        ],
      },
    },
    link("link", "Knapp"),
    { key: "image", label: "Bild", kind: "image", imageUsage: "portrait" },
    { key: "badgeValue", label: "Runda märket: stor text", kind: "text", recommended: 6, hint: "Till exempel ”5/5”. Lämna tomt för inget märke." },
    { key: "badgeLabel", label: "Runda märket: liten text", kind: "text", recommended: 14 },
  ],
  process: [
    heading(),
    intro(),
    {
      key: "steps",
      label: "Steg",
      kind: "collection",
      item: {
        label: "Steg",
        titleKey: "title",
        max: 8,
        fields: [
          { key: "title", label: "Rubrik", kind: "text", recommended: 30 },
          { key: "description", label: "Text", kind: "textarea", recommended: 160 },
          { key: "icon", label: "Symbol", kind: "icon", hint: iconHint },
        ],
      },
    },
  ],
  faq: [
    heading(),
    { key: "phonePrompt", label: "Text före telefonnumret", kind: "text", recommended: 50, hint: "Lämna tomt för att inte visa telefonnumret här." },
    {
      key: "items",
      label: "Frågor",
      kind: "collection",
      item: {
        label: "Fråga",
        titleKey: "question",
        max: 40,
        fields: [
          { key: "question", label: "Fråga", kind: "text", recommended: 90 },
          { key: "answer", label: "Svar", kind: "textarea", recommended: 400 },
        ],
      },
    },
  ],
  contact: [
    heading(),
    intro(),
    { key: "formHeading", label: "Rubrik över formuläret", kind: "text", recommended: 30 },
    { key: "phoneLabel", label: "Etikett för telefon", kind: "text" },
    { key: "emailLabel", label: "Etikett för e-post", kind: "text" },
    { key: "addressLabel", label: "Etikett för adress", kind: "text" },
    { key: "openingHoursLabel", label: "Etikett för öppettider", kind: "text" },
    { key: "orgLabel", label: "Etikett för organisationsnummer", kind: "text" },
  ],
  map: [
    heading(),
    { key: "addressPrefix", label: "Text före adressen", kind: "text" },
    { key: "linkLabel", label: "Länktext till Google Maps", kind: "text" },
    { key: "zoom", label: "Zoomnivå", kind: "number", min: 3, max: 20, hint: "Ett lägre tal visar ett större område, ett högre fler detaljer." },
  ],
  pageHero: [
    { key: "heading", label: "Rubrik", kind: "text", recommended: 40, hint: "Sidans huvudrubrik, över bilden." },
    intro("text", "Text under rubriken", 160),
    link("button", "Knapp", "Lämna texten tom för ingen knapp. Bredvid den visas en knapp som ringer företaget."),
    { key: "image", label: "Bild", kind: "image", imageUsage: "hero" },
    {
      key: "size",
      label: "Höjd",
      kind: "select",
      options: [
        { value: "tall", label: "Hög" },
        { value: "medium", label: "Medel" },
      ],
    },
  ],
  aboutIntro: [
    heading(),
    { key: "subheading", label: "Ingress", kind: "textarea", recommended: 160 },
    { key: "paragraphs", label: "Text", kind: "paragraphs", hint: "Tom rad mellan stycken." },
    { key: "factsTitle", label: "Faktarutans rubrik", kind: "text" },
    {
      key: "facts",
      label: "Fakta",
      kind: "collection",
      item: {
        label: "Fakta",
        titleKey: "label",
        max: 12,
        fields: [
          { key: "label", label: "Etikett", kind: "text", recommended: 20 },
          { key: "value", label: "Värde", kind: "text", recommended: 40 },
        ],
      },
    },
  ],
  photoPair: [
    {
      key: "photos",
      label: "Bilder",
      kind: "collection",
      item: { label: "Bild", titleKey: "", max: 2, fields: [{ key: "image", label: "Bild", kind: "image", imageUsage: "photo" }] },
    },
  ],
  band: [
    heading(),
    intro(),
    link("link", "Knapp"),
    { key: "image", label: "Bild", kind: "image", imageUsage: "hero" },
    { key: "secondHeading", label: "Andra rubriken", kind: "text", recommended: 60 },
    { key: "secondText", label: "Andra texten", kind: "textarea", recommended: 220 },
    link("secondLink", "Andra knappen"),
  ],
  certificates: [
    heading(),
    intro(),
    { key: "issuerPrefix", label: "Text före utfärdaren", kind: "text" },
    { key: "validUntilPrefix", label: "Text före giltighetsdatum", kind: "text" },
    { key: "emptyHeading", label: "Rubrik när listan är tom", kind: "text" },
    { key: "emptyText", label: "Text när listan är tom (följs av telefonnumret)", kind: "textarea" },
  ],
  uppdragGrid: [heading(), intro(), { key: "filterAllLabel", label: "Länktext på korten", kind: "text", recommended: 20, hint: "Till exempel ”Se projektet”." }],
  cta: [heading(), intro(), link("button", "Knapp")],
  team: [
    heading(),
    intro(),
    {
      key: "members",
      label: "Personer",
      kind: "collection",
      item: {
        label: "Person",
        titleKey: "name",
        max: 40,
        fields: [
          { key: "name", label: "Namn", kind: "text", recommended: 40 },
          { key: "role", label: "Roll", kind: "text", recommended: 40 },
          { key: "phone", label: "Telefon", kind: "text", input: "tel" },
          { key: "email", label: "E-post", kind: "text", input: "email" },
          { key: "image", label: "Bild", kind: "optionalImage", imageUsage: "portrait" },
        ],
      },
    },
  ],
  gallery: [
    heading(),
    intro(),
    link("link", "Länk bredvid rubriken", "Lämna texten tom för ingen länk."),
    {
      key: "images",
      label: "Bilder",
      kind: "collection",
      item: {
        label: "Bild",
        titleKey: "caption",
        max: 60,
        fields: [
          { key: "image", label: "Bild", kind: "image", imageUsage: "photo" },
          { key: "caption", label: "Bildtext", kind: "text", recommended: 80 },
        ],
      },
    },
  ],
  pricelist: [
    heading(),
    intro(),
    {
      key: "rows",
      label: "Priser",
      kind: "collection",
      item: {
        label: "Rad",
        titleKey: "name",
        max: 60,
        fields: [
          { key: "name", label: "Tjänst", kind: "text", recommended: 50 },
          { key: "description", label: "Beskrivning", kind: "textarea", recommended: 140 },
          { key: "price", label: "Pris", kind: "text", recommended: 20, hint: "Till exempel ”från 12 000 kr”." },
        ],
      },
    },
    { key: "note", label: "Not under listan", kind: "textarea", recommended: 200 },
  ],
  testimonials: [
    heading(),
    intro(),
    {
      key: "items",
      label: "Omdömen",
      kind: "collection",
      item: {
        label: "Omdöme",
        titleKey: "name",
        max: 40,
        fields: [
          { key: "title", label: "Uppdraget", kind: "text", recommended: 40, hint: "Visas litet ovanför omdömet, t.ex. ”Helrenovering av badrum”." },
          { key: "quote", label: "Omdöme", kind: "textarea", recommended: 300 },
          { key: "name", label: "Namn", kind: "text", recommended: 40 },
          { key: "detail", label: "Ort eller uppdrag", kind: "text", recommended: 40 },
          { key: "rating", label: "Stjärnor", kind: "number", min: 0, max: 5, hint: "1–5, eller 0 för inga stjärnor." },
          { key: "image", label: "Bild", kind: "optionalImage", imageUsage: "square" },
        ],
      },
    },
  ],
  text: [
    heading(),
    { key: "paragraphs", label: "Text", kind: "paragraphs", hint: "Tom rad mellan stycken." },
    { key: "image", label: "Bild", kind: "optionalImage", imageUsage: "photo" },
    {
      key: "imageSide",
      label: "Bildens plats",
      kind: "select",
      options: [
        { value: "right", label: "Till höger" },
        { value: "left", label: "Till vänster" },
      ],
    },
    { key: "button", label: "Knapp", kind: "optionalLink" },
    {
      key: "tone",
      label: "Bakgrund",
      kind: "select",
      options: [
        { value: "light", label: "Ljus" },
        { value: "card", label: "Ljus ruta" },
        { value: "primary", label: "Primärfärg" },
      ],
    },
  ],
  overlay: [
    heading(),
    intro("text", "Text", 260),
    {
      key: "chips",
      label: "Små etiketter",
      kind: "collection",
      item: { label: "Etikett", titleKey: "label", max: 10, fields: [{ key: "label", label: "Text", kind: "text", recommended: 24 }] },
    },
    link("link", "Knapp"),
    { key: "image", label: "Bild", kind: "image", imageUsage: "hero" },
  ],
  beforeAfter: [
    heading(),
    link("link", "Länk bredvid rubriken", "Lämna texten tom för ingen länk."),
    { key: "beforeLabel", label: "Etikett på första bilden", kind: "text", recommended: 10 },
    { key: "before", label: "Bild före", kind: "image", imageUsage: "photo" },
    { key: "afterLabel", label: "Etikett på andra bilden", kind: "text", recommended: 10 },
    { key: "after", label: "Bild efter", kind: "image", imageUsage: "photo" },
  ],
  values: [
    heading(),
    intro("text", "Text bredvid rubriken", 260),
    {
      key: "items",
      label: "Kort",
      kind: "collection",
      item: {
        label: "Kort",
        titleKey: "heading",
        max: 6,
        fields: [heading(40), intro("text", "Text", 200), { key: "icon", label: "Symbol", kind: "icon", hint: iconHint }],
      },
    },
  ],
  area: [
    heading(),
    intro("text", "Text", 200),
    {
      key: "places",
      label: "Orter",
      kind: "collection",
      item: { label: "Ort", titleKey: "label", max: 30, fields: [{ key: "label", label: "Namn", kind: "text", recommended: 24 }] },
    },
    link("link", "Knapp", "Till exempel en länk till Google Maps."),
    { key: "mapQuery", label: "Det kartan visar", kind: "text", recommended: 60, hint: "Skrivs som i Google Maps, t.ex. ”Göteborg”." },
  ],
  timeline: [
    heading(),
    intro("text", "Text bredvid rubriken", 220),
    {
      key: "items",
      label: "Poster",
      kind: "collection",
      item: {
        label: "Post",
        titleKey: "title",
        max: 12,
        fields: [
          { key: "title", label: "Rubrik", kind: "text", recommended: 70 },
          intro("text", "Text", 300),
          { key: "start", label: "Start", kind: "month", hint: "Månaden uppdraget började." },
          { key: "end", label: "Slut", kind: "month", emptyLabel: "Pågår fortfarande", notBefore: "start", hint: "Månaden uppdraget avslutades." },
        ],
      },
    },
  ],
  model: [
    heading(),
    intro("text", "Text", 260),
    {
      key: "model",
      label: "Modell",
      kind: "select",
      options: [
        { value: "koncern", label: "Tre byggnader på en grund (verksamheterna)" },
        { value: "system", label: "Systemlandskap (ERP, CRM, CPQ)" },
        { value: "building", label: "Fastighet med våningar" },
        { value: "frame", label: "Byggstomme som monteras" },
      ],
    },
    { key: "caption", label: "Bildtext under modellen", kind: "text", recommended: 90 },
    {
      key: "parts",
      label: "Etiketter på modellen",
      kind: "collection",
      item: {
        label: "Etikett",
        titleKey: "label",
        max: 4,
        fields: [
          { key: "label", label: "Text", kind: "text", recommended: 20 },
          { key: "color", label: "Färg när den markeras", kind: "text", input: "color", placeholder: "#E2601A", hint: "Som #RRGGBB. Används på modellen med tre byggnader." },
        ],
      },
    },
  ],
};

// The small line above the heading, first among the fields of the sections that show it. Every section stores one
// (lib/site/schema.ts), but these designs have no place for it, so the field is not offered there.
const eyebrowField: FieldSpec = { key: "eyebrow", label: "Liten text ovanför rubriken", kind: "text", recommended: 40, hint: "Lämna tomt för ingen." };
const withoutEyebrow = new Set<string>(["aboutIntro", "band", "cta", "feature", "map", "photoPair", "pricelist", "promo", "stats", "team", "text", "uppdragCarousel"]);
for (const [type, fields] of Object.entries(sectionFields)) if (!withoutEyebrow.has(type)) fields.unshift(eyebrowField);

export const colorRoleLabels: Record<ColorRole, { label: string; group: string; hint?: string }> = {
  primary: { label: "Primärfärg", group: "Grundfärger", hint: "Färgade band, faktarutor och erbjudanden." },
  secondary: { label: "Sekundärfärg", group: "Grundfärger", hint: "Mörkare nyans bakom bilder och vid hovring." },
  accent: { label: "Accentfärg", group: "Grundfärger", hint: "Symboler, etiketter och små detaljer." },
  background: { label: "Bakgrund", group: "Grundfärger" },
  surface: { label: "Kort och rutor", group: "Ytor", hint: "Tjänstekort, formulärrutan och andra ljusa rutor." },
  input: { label: "Formulärfält och ljusa ytor", group: "Ytor" },
  border: { label: "Linjer och ramar", group: "Ytor", hint: "Visas tunt (genomskinligt) mot bakgrunden." },
  text: { label: "Brödtext", group: "Text" },
  heading: { label: "Rubriker", group: "Text" },
  muted: { label: "Diskret text", group: "Text", hint: "Etiketter och små texter." },
  subtle: { label: "Inaktiva detaljer", group: "Text", hint: "Till exempel prickarna under bildspelet." },
  link: { label: "Länkar", group: "Text" },
  onPrimary: { label: "Text på primärfärg", group: "Text" },
  button: { label: "Knappar", group: "Knappar" },
  buttonHover: { label: "Knappar vid hovring", group: "Knappar" },
  buttonText: { label: "Knapptext", group: "Knappar" },
  navigation: { label: "Navigering", group: "Navigering och sidfot" },
  navigationText: { label: "Navigeringstext", group: "Navigering och sidfot" },
  footer: { label: "Sidfot", group: "Navigering och sidfot" },
  footerText: { label: "Sidfotstext", group: "Navigering och sidfot" },
  success: { label: "Bekräftelse", group: "Meddelanden" },
  warning: { label: "Varning", group: "Meddelanden" },
  error: { label: "Fel", group: "Meddelanden" },
};

export const fontRoleLabels = { heading: "Rubriker", body: "Brödtext", button: "Knappar" } as const;

/** The names of the content's top-level parts, for summaries and the editor's navigation. */
export const rootLabels: Record<string, string> = {
  theme: "Färger och typsnitt",
  settings: "Hemsideinställningar",
  company: "Företagsuppgifter",
  navigation: "Meny",
  footer: "Sidfot",
  form: "Offertformulär",
  ui: "Övriga texter",
  servicePage: "Tjänstesidor",
  notFound: "Sidan som inte finns",
  services: "Tjänster",
  uppdrag: "Projekt",
  certificates: "Certifikat",
  pages: "Sidor",
};

// ---------------------------------------------------------------------------------------------------------------------
// Everything outside the pages' sections

const text = (key: string, label: string, recommended?: number, hint?: string): FieldSpec => ({ key, label, kind: "text", recommended, hint });
const area = (key: string, label: string, recommended?: number, hint?: string): FieldSpec => ({ key, label, kind: "textarea", recommended, hint });
const group = (key: string, label: string, fields: FieldSpec[], hint?: string): FieldSpec => ({ key, label, kind: "group", fields, hint });
const forScreenReaders = "Läses upp för personer som använder skärmläsare; syns inte.";

export const seoFields: FieldSpec[] = [
  text("title", "Titel i sökresultatet", 60, "Det blåa, klickbara i Googles resultat."),
  area("description", "Beskrivning i sökresultatet", 155, "Texten under titeln i Googles resultat."),
];

export const pageFields: FieldSpec[] = [
  text("title", "Sidans namn", 40, "Visas i sökvägen överst på sidan och här i adminpanelen."),
  { key: "seo", label: "Så visas sidan på Google", kind: "seo", fields: seoFields },
];

const linkItem = (label: string, max: number): FieldSpec["item"] => ({
  label,
  titleKey: "label",
  max,
  fields: [text("label", "Text", 30), { key: "href", label: "Leder till", kind: "href" }],
});

/** The site-wide lists, each item edited like a section. */
export const rootCollections = {
  services: {
    label: "Tjänst",
    titleKey: "name",
    max: 40,
    fields: [
      text("name", "Namn", 40),
      { key: "slug", label: "Sidans adress", kind: "slug", hint: "Ändra helst inte – länkar till sidan slutar fungera." },
      area("shortDescription", "Kort beskrivning", 160, "Visas på tjänstekorten och överst på tjänstens sida."),
      area("lead", "Ingress på tjänstens sida", 160, "Den stora första raden i texten."),
      { key: "description", label: "Text på tjänstens sida", kind: "paragraphs", hint: "Tom rad mellan stycken." },
      { key: "includes", label: "Det här kan ingå", kind: "paragraphs", hint: "En punkt per stycke – tom rad mellan punkterna." },
      text("galleryHeading", "Rubrik över bilderna", 40),
      link("galleryLink", "Länk bredvid bildernas rubrik", "Lämna texten tom för ingen länk."),
      {
        key: "gallery",
        label: "Bilder på tjänstens sida",
        kind: "collection",
        item: {
          label: "Bild",
          titleKey: "caption",
          max: 12,
          fields: [
            { key: "image", label: "Bild", kind: "image", imageUsage: "photo" },
            text("caption", "Bildtext", 60),
          ],
        },
      },
      { key: "icon", label: "Symbol", kind: "icon", hint: "Visas i menyn och på korten." },
      { key: "image", label: "Bild", kind: "image", imageUsage: "hero" },
      {
        key: "logo",
        label: "Egen logga",
        kind: "optionalImage",
        imageUsage: "logo",
        hint: "T.ex. loggan för den här delen av företaget. Visas hel på tjänstens kort och högst upp på tjänstens sida. En PNG med genomskinlig bakgrund blir snyggast.",
      },
      { key: "seo", label: "Så visas sidan på Google", kind: "seo", fields: seoFields },
    ],
  },
  uppdrag: {
    label: "Uppdrag",
    titleKey: "title",
    max: 60,
    fields: [
      text("title", "Rubrik", 60),
      text("tag", "Kategori", 24, "Uppdrag med samma kategori går att filtrera fram på uppdragssidan."),
      area("text", "Kort text", 160),
      { key: "href", label: "Leder till", kind: "href" },
      { key: "image", label: "Bild", kind: "image", imageUsage: "photo" },
    ],
  },
  certificates: {
    label: "Certifikat",
    titleKey: "name",
    max: 60,
    fields: [
      text("name", "Namn", 80),
      text("issuer", "Utfärdat av", 60),
      text("validUntil", "Giltigt till", 30, "Till exempel ”2027-06-30” eller ”Tills vidare”. Lämna tomt om det inte behövs."),
      area("description", "Beskrivning", 300),
      { key: "image", label: "Märke eller logga", kind: "optionalImage", imageUsage: "logo" },
    ],
  },
} satisfies Record<string, NonNullable<FieldSpec["item"]>>;

export const rootFields: Record<"navigation" | "footer" | "form" | "servicePage" | "notFound" | "ui" | "company" | "settings", FieldSpec[]> = {
  navigation: [
    text("menuButton", "Knappen i menyraden", 16),
    { key: "barLinks", label: "Länkar i menyraden (stora skärmar)", kind: "collection", item: linkItem("Länk", 8) },
    {
      key: "menu",
      label: "Rader i menyn",
      kind: "collection",
      item: {
        label: "Rad",
        titleKey: "label",
        max: 12,
        fields: [
          text("label", "Text", 24),
          { key: "href", label: "Leder till", kind: "href" },
          {
            key: "kind",
            label: "Under raden",
            kind: "select",
            options: [
              { value: "link", label: "Ingenting" },
              { value: "services", label: "Alla tjänster" },
            ],
          },
        ],
      },
    },
  ],
  footer: [
    text("contactHeading", "Rubrik över kontaktuppgifterna", 24),
    text("servicesHeading", "Rubrik över tjänsterna", 24),
    text("companyHeading", "Rubrik över länkarna", 24),
    { key: "companyLinks", label: "Länkar", kind: "collection", item: linkItem("Länk", 12) },
    link("button", "Knapp"),
    text("copyrightName", "Namn efter ©", 60, "Årtalet sätts automatiskt."),
    text("orgLabel", "Etikett för organisationsnummer", 20),
    text("vatLabel", "Etikett för momsregistreringsnummer", 20),
  ],
  form: [
    text("modalHeading", "Rubrik", 30),
    group("labels", "Fältens namn", [
      text("name", "Namn"),
      text("phone", "Telefon"),
      text("email", "E-post"),
      text("workType", "Typ av arbete"),
      text("description", "Beskrivning"),
    ]),
    text("workTypePlaceholder", "Text i listan innan något är valt", 40),
    { key: "workTypes", label: "Typer av arbete att välja mellan", kind: "collection", item: { label: "Typ", titleKey: "label", max: 20, fields: [text("label", "Namn", 40)] } },
    text("descriptionPlaceholder", "Exempeltext i beskrivningsfältet", 60),
    text("contactHint", "Hjälptext om telefon och e-post", 60),
    group("errors", "Felmeddelanden", [
      text("name", "Namn saknas"),
      text("contact", "Telefon och e-post saknas"),
      text("phone", "Ogiltigt telefonnummer"),
      text("email", "Ogiltig e-postadress"),
      text("workType", "Typ av arbete saknas"),
    ]),
    text("submit", "Skicka-knappen", 30),
    text("sending", "Medan förfrågan skickas", 30),
    text("confirmation", "Tack-meddelande", 50),
    text("sendFailed", "När något gick fel", 120, "Följs av telefonnumret."),
    text("closeHint", "Tips om att stänga rutan", 120, "Följs av stängknappens text."),
    text("closeHintButton", "Stängknappens text i tipset", 10),
    text("emailSubject", "Ämnesrad i mejlet till er", 60, "{namn} byts mot avsändarens namn."),
  ],
  servicePage: [
    text("eyebrow", "Liten text ovanför tjänstens namn", 40),
    text("includesHeading", "Rubrik i rutan ”Det här kan ingå”", 30),
    text("galleryEyebrow", "Liten text ovanför bilderna", 30),
    text("reviewsEyebrow", "Liten text ovanför omdömena", 30),
    text("reviewsHeading", "Rubrik över omdömena", 40),
    text("moreEyebrow", "Liten text ovanför andra tjänster", 30),
    text("badge", "Etikett över tjänstens text", 20),
    group("cta", "Rutan under texten", [text("heading", "Rubrik", 60), area("text", "Text", 200), link("button", "Knapp")]),
    text("factsTitle", "Faktarutans rubrik", 30),
    group("factLabels", "Faktarutans etiketter", [
      text("service", "Tjänst"),
      text("performedBy", "Utförs av"),
      text("seat", "Säte"),
      text("area", "Område"),
      text("org", "Organisationsnummer"),
    ]),
    text("contactTagline", "Rad under företagsnamnet", 60),
    link("contactButton", "Knapp i kontaktrutan"),
    link("backLink", "Tillbaka-knappen"),
    text("moreHeading", "Rubrik över andra tjänster", 30),
    text("breadcrumbLabel", "Sökvägens mellansteg", 20),
    { key: "breadcrumbHref", label: "Mellansteget leder till", kind: "href" },
  ],
  notFound: [
    text("eyebrow", "Liten text ovanför rubriken", 30),
    text("heading", "Rubrik", 50),
    area("text", "Text", 200),
    link("button", "Knapp"),
    text("seoTitle", "Titel i webbläsarfliken", 50),
  ],
  ui: [
    text("breadcrumbHome", "Första steget i sökvägen", 16),
    text("stepPrefix", "Ord före stegens nummer", 12),
    text("closeLabel", "Stängknappar", 16),
    text("ratingLabel", "Betyg", 30, "{n} byts mot antalet stjärnor."),
    area("cookieText", "Frågan om kakor", 200, "Visas bara om Google Analytics är kopplat (Inställningar)."),
    text("cookieAccept", "Godkänn kakor", 16),
    text("cookieDecline", "Neka kakor", 16),
    text("cookieSettings", "Ändra kakvalet (knapp i sidfoten)", 20, "Visas bara när Google Analytics är kopplat."),
    text("skipLink", "Hoppa till innehållet", 40, forScreenReaders),
    text("openMenu", "Öppna menyn", 30, forScreenReaders),
    text("closeMenu", "Stäng menyn", 30, forScreenReaders),
    text("menuLabel", "Menyns namn", 30, forScreenReaders),
    text("mainMenuLabel", "Huvudmenyns namn", 30, forScreenReaders),
    text("quickLinksLabel", "Snabblänkarnas namn", 30, forScreenReaders),
    text("callPrefix", "Före telefonnumret på ringknappen", 16, forScreenReaders),
    text("homeLinkLabel", "Loggans länk till startsidan", 60, forScreenReaders),
    text("breadcrumbsLabel", "Sökvägens namn", 30, forScreenReaders),
    text("carouselPrevious", "Bildspel: föregående", 30, forScreenReaders),
    text("carouselNext", "Bildspel: nästa", 30, forScreenReaders),
    text("carouselGoTo", "Bildspel: gå till en bild", 40, `${forScreenReaders} {n} och {total} byts mot siffror.`),
    text("uppdragFilterLabel", "Filtret på uppdragssidan", 30, forScreenReaders),
    text("mapTitlePrefix", "Före kartans namn", 20, forScreenReaders),
  ],
  company: [
    text("legalName", "Företagets namn", 60, "Som det är registrerat, t.ex. i sidfoten och på tjänstesidorna."),
    text("shortName", "Kort namn", 30, "Används i loggan och där det fulla namnet blir för långt."),
    { key: "phone", label: "Telefon", kind: "text", input: "tel" },
    { key: "email", label: "E-post", kind: "text", input: "email", hint: "Offertförfrågningar skickas hit." },
    group("address", "Adress", [
      text("street", "Gatuadress"),
      text("postalCode", "Postnummer"),
      text("city", "Ort"),
      {
        key: "country",
        label: "Land",
        kind: "select",
        options: [
          { value: "SE", label: "Sverige" },
          { value: "NO", label: "Norge" },
          { value: "DK", label: "Danmark" },
          { value: "FI", label: "Finland" },
        ],
      },
      group(
        "geo",
        "Plats på kartan",
        [
          { key: "lat", label: "Latitud", kind: "decimal", min: -90, max: 90 },
          { key: "lng", label: "Longitud", kind: "decimal", min: -180, max: 180 },
        ],
        "Högerklicka på platsen i Google Maps så visas siffrorna överst; den första är latitud."
      ),
    ]),
    text("openingHours", "Öppettider", 80, "Lämna tomt för att inte visa några öppettider."),
    text("city", "Hemkommun", 30, "Visas som säte, t.ex. ”Säte i Göteborg”."),
    text("serviceArea", "Område ni arbetar i", 80),
    { key: "foundedYear", label: "Grundat år", kind: "year", min: 1800, max: 2100 },
    { key: "employees", label: "Antal anställda", kind: "number", min: 0, max: 100000 },
    text("orgNumber", "Organisationsnummer"),
    text("vatNumber", "Momsregistreringsnummer"),
    group("social", "Sociala medier", [
      { key: "facebook", label: "Facebook", kind: "text", input: "url", placeholder: "https://facebook.com/…" },
      { key: "instagram", label: "Instagram", kind: "text", input: "url", placeholder: "https://instagram.com/…" },
      { key: "linkedin", label: "LinkedIn", kind: "text", input: "url", placeholder: "https://linkedin.com/company/…" },
    ]),
  ],
  settings: [
    text("siteName", "Hemsidans namn", 60, "Avslutar titeln i webbläsarfliken och i sökresultat, t.ex. ”Om oss | …”."),
    { key: "siteUrl", label: "Hemsidans adress", kind: "text", input: "url", hint: "Används för länkar i sökmotorer och sociala medier." },
    { key: "favicon", label: "Ikon i webbläsarfliken (favicon)", kind: "image", imageUsage: "favicon" },
    { key: "analyticsId", label: "Google Analytics-ID", kind: "text", input: "analytics", placeholder: "G-XXXXXXXXXX", hint: "Lämna tomt för ingen statistik. När det är ifyllt frågar hemsidan besökarna om kakor först." },
    group("maintenance", "Underhållsläge", [
      { key: "enabled", label: "Visa underhållssidan i stället för hemsidan", kind: "toggle" },
      text("heading", "Rubrik", 50),
      area("text", "Text", 200),
    ]),
  ],
};
