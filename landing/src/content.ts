import { SITE_URL, links, pagePaths } from './site';
import type { ScreenshotName } from './screenshots';
import type { Lang } from './languages';

const hostedSite = new URL(SITE_URL).host;

// How the open code base is described. Change the claim here and it changes everywhere.
const wording: Record<Lang, { sourceCode: string; selfHostable: string }> = {
  en: { sourceCode: 'Source code on GitHub', selfHostable: 'Self-hostable' },
  de: { sourceCode: 'Quellcode auf GitHub', selfHostable: 'Selbst hostbar' },
  fr: { sourceCode: 'Code source sur GitHub', selfHostable: 'Auto-hébergeable' },
};

export interface Feature {
  id: string;
  shots: ScreenshotName[];
  eyebrow: string;
  title: string;
  body: string;
  points: string[];
}

export interface Card {
  title: string;
  body: string;
}

export interface FaqItem {
  question: string;
  answer: string;
  link?: { label: string; href: string };
}

export interface Content {
  lang: Lang;
  home: { title: string; description: string };
  ui: {
    skipToContent: string;
    languageLabel: string;
    /** The language's own name: "Deutsch". */
    languageName: string;
    sourceCode: string;
    openApp: string;
    signup: string;
    googlePlay: string;
    apk: string;
    imprint: string;
    privacy: string;
    terms: string;
    github: string;
    copy: string;
    copied: string;
    onThisPage: string;
  };
  nav: { features: string; selfHosting: string; faq: string };
  hero: { title: string; lead: string; selfHostingLink: string; facts: string[] };
  features: Feature[];
  screenshotAlts: Record<ScreenshotName, string>;
  platforms: { title: string; android: Card; web: Card; offline: Card; webApp: string };
  tools: { lead: string };
  ways: {
    title: string;
    hosted: Card & { cta: string };
    selfHosted: Card & { guide: string };
  };
  faq: { title: string; items: FaqItem[] };
  closing: { title: string; body: string };
  footer: { product: string; legal: string; tagline: string };
  notFound: { title: string; body: string };
}

const de: Content = {
  lang: 'de',
  home: {
    title: 'CookPal: Dein digitales Rezeptbuch mit Wochenplan und Einkaufsliste',
    description:
      'Lieblings- und Familienrezepte an einem Ort: per Link importieren, aus dem Kochbuch abfotografieren oder selbst schreiben. Dazu Wochenplan und Einkaufsliste. Kostenlos und selbst hostbar.',
  },
  ui: {
    skipToContent: 'Zum Inhalt springen',
    languageLabel: 'Sprache',
    languageName: 'Deutsch',
    sourceCode: wording.de.sourceCode,
    openApp: 'App öffnen',
    signup: 'Kostenlos starten',
    googlePlay: 'Bei Google Play',
    apk: 'APK von GitHub',
    imprint: 'Impressum',
    privacy: 'Datenschutz',
    terms: 'Nutzungsbedingungen',
    github: 'GitHub',
    copy: 'Kopieren',
    copied: 'Kopiert',
    onThisPage: 'Auf dieser Seite',
  },
  nav: { features: 'Funktionen', selfHosting: 'Selbst hosten', faq: 'FAQ' },
  hero: {
    title: 'Dein persönliches Rezeptbuch.',
    lead: `Das Lasagne-Rezept vom Lieblingsblog, Omas Rezeptkarten und Papas Gulasch, das noch nie jemand aufgeschrieben hat: In CookPal haben sie alle ihren Platz. Dazu planst du deine Woche, und die Einkaufsliste schreibt sich fast von allein. Kostenlos auf ${hostedSite} oder auf deinem eigenen Server.`,
    selfHostingLink: 'Lieber selbst hosten?',
    facts: ['Kostenlos', 'Android & Web', wording.de.selfHostable],
  },
  features: [
    {
      id: 'use-up',
      shots: ['ingredient-scan'],
      eyebrow: 'Inspiration',
      title: 'Kochen mit dem, was da ist',
      body: 'Kühlschrank auf, aber keine Idee? Mach ein Foto, und CookPal zeigt dir, was du aus deinen eigenen Rezepten damit kochen kannst.',
      points: [
        'Fotografiere den Kühlschrank, das Vorratsregal oder was gerade auf der Arbeitsplatte liegt.',
        'Die halbe Zucchini und der offene Becher Sahne werden endlich aufgebraucht.',
        'Etwas Passendes dabei? Mit einem Tipp steht es für heute auf dem Plan.',
      ],
    },
    {
      id: 'collect',
      shots: ['recipe-import', 'recipe-scan'],
      eyebrow: 'Sammeln',
      title: 'Alle Rezepte, die du liebst',
      body: 'Auf Zetteln, in Lesezeichen, in drei Kochbüchern und in Mamas Kopf: Gute Rezepte stecken überall. Hol sie an einen Ort, bevor sie verloren gehen.',
      points: [
        'Rezept im Netz entdeckt? Link einfügen, und es gehört zu deiner Sammlung. Das klappt auch mit Instagram.',
        'In der Android-App teilst du Rezepte direkt aus dem Browser oder einer anderen App mit CookPal.',
        'Die Lieblingsseite im Kochbuch und Omas handgeschriebene Rezeptkarten fotografierst du einfach ab. CookPal liest auch Handschrift.',
        'Papas Gulasch schreibst du selbst auf, dann geht es nie wieder verloren.',
        'Deine Favoriten sind immer griffbereit, und du siehst, wann es ein Gericht zuletzt gab.',
      ],
    },
    {
      id: 'plan',
      shots: ['week-suggestion', 'weekplan'],
      eyebrow: 'Planen',
      title: 'Ein Wochenplan aus deinen Lieblingsrezepten',
      body: 'Schluss mit der täglichen Frage, was es heute gibt. Plane die Woche so, wie du magst, oder lass dir von CookPal einen Vorschlag machen.',
      points: [
        'Viel los diese Woche? Dann lass dir nur Gerichte vorschlagen, die schnell gehen.',
        'Ob vegan, vegetarisch oder mit Fleisch: Auf den Plan kommt nur, was bei euch auch gegessen wird.',
        'Der Lauch muss weg? Dann gibt es bald etwas mit Lauch.',
        'Die Reste von gestern und der Pizzaabend bei Freunden haben auch ihren Platz.',
        'Keine Lust auf Planen? „Was soll ich kochen?“ bringt dich auf eine Idee für heute.',
      ],
    },
    {
      id: 'shop',
      shots: ['shopping-list', 'shopping-suggestions'],
      eyebrow: 'Einkaufen',
      title: 'Die Einkaufsliste schreibt sich fast von allein',
      body: 'Such dir ein Rezept oder gleich die ganze Woche aus, und die Zutaten stehen auf der Liste. Was du noch zu Hause hast, lässt du einfach weg.',
      points: [
        'Milch, Eier, Kaffee: Was ihr immer wieder kauft, schlägt CookPal von selbst vor, wenn es wieder so weit ist.',
        'Alles ist nach Abteilungen sortiert, damit du nicht dreimal durch den Laden läufst.',
        'Du stehst schon im Supermarkt, und zu Hause fällt jemandem die Butter ein? Schon steht sie auf deiner Liste.',
        'Kein Empfang zwischen den Regalen? Abhaken kannst du trotzdem.',
        'Eine Liste für den Supermarkt, eine für den Wochenmarkt: Leg an, was du brauchst.',
        'Du nutzt lieber Bring!? Dann schick die Zutaten einfach dorthin.',
      ],
    },
    {
      id: 'cook',
      shots: ['guided-cooking', 'recipe-note'],
      eyebrow: 'Kochen',
      title: 'Kochen, ohne das Handy anzufassen',
      body: 'Im Kochmodus gehst du ein Rezept Schritt für Schritt durch. Mit der Android-App brauchst du dafür nicht mal die Hände: Sag einfach „Hey Kochbuch, weiter“, und schon siehst du den nächsten Schritt. Praktisch, wenn du gerade bis zu den Ellbogen im Teig steckst.',
      points: [
        'Du weißt nicht mehr, was jetzt kommt? Lass dir den Schritt vorlesen und rühr dabei in Ruhe weiter.',
        'Timer startest du direkt im Rezept, oder du rufst „Hey Kochbuch, Timer starten“ durch die Küche.',
        'Bei jedem Schritt siehst du nur die Zutaten, die du gerade brauchst, passend zu deiner Portionszahl.',
        'Der Bildschirm bleibt an, solange du kochst.',
        'Beim nächsten Mal weniger Zucker und zehn Minuten länger im Ofen? Schreib es dir als Notiz direkt ans Rezept.',
      ],
    },
    {
      id: 'together',
      shots: ['household'],
      eyebrow: 'Gemeinsam',
      title: 'Das Rezeptbuch der Familie',
      body: 'Wer zusammen isst, kann auch zusammen planen. In eurem Haushalt teilt ihr euch das Rezeptbuch, den Wochenplan und die Einkaufsliste.',
      points: [
        'Schick deinen Liebsten einen Einladungslink, und sie sind dabei.',
        '„Was gibt es heute?“ Ein Blick auf den Plan, und alle wissen Bescheid.',
        'Eine Freundin möchte dein Rezept? Schick ihr den Link, ein Konto braucht sie dafür nicht.',
      ],
    },
    {
      id: 'nutrition',
      shots: ['nutrition'],
      eyebrow: 'Nährwerte',
      title: 'Kalorien und Nährwerte pro Portion',
      body: 'Neugierig, was in deiner Lasagne steckt? CookPal schätzt Kalorien und Nährwerte anhand der Zutaten.',
      points: [
        'Grundlage ist der Bundeslebensmittelschlüssel (BLS), die Nährwertdatenbank des Max Rubner-Instituts.',
        'Lieber Low Carb, viel Eiweiß oder einfach ausgewogen? Darauf achtet CookPal auf Wunsch auch beim Wochenplan.',
      ],
    },
  ],
  screenshotAlts: {
    'recipe-list': 'CookPal: Liste der Rezepte',
    'recipe-detail': 'CookPal: Ein Rezept mit Zutaten und Zubereitung',
    weekplan: 'CookPal: Wochenplan mit Rezepten für jeden Tag',
    'shopping-list': 'CookPal: Einkaufsliste nach Supermarkt-Abteilungen',
    'guided-cooking': 'CookPal: Geführtes Kochen mit Zutaten und Timer für den aktuellen Schritt',
    'recipe-scan': 'CookPal: Rezept aus einem Foto einlesen und prüfen',
    'recipe-import': 'CookPal: Rezept über einen Link importieren',
    household: 'CookPal: Haushalt, der Kochbuch, Wochenplan und Einkaufsliste teilt',
    nutrition: 'CookPal: Kalorien und Nährwerte pro Portion',
    'week-suggestion': 'CookPal: Vorschlag für eine Woche mit Einstellungen zum Planen',
    'recipe-note': 'CookPal: Ein Rezept mit einer eigenen Notiz',
    'shopping-suggestions': 'CookPal: Vorschläge für Butter, Kaffee und Milch auf der Einkaufsliste',
    'ingredient-scan': 'CookPal: Zutaten auf einem Foto vom Kühlschrank erkannt',
  },
  platforms: {
    title: 'Auf Handy, Tablet und Desktop',
    android: {
      title: 'Android-App',
      body: 'Hol sie dir im Play Store oder lade das APK direkt von GitHub.',
    },
    web: {
      title: 'Web-App',
      body: 'Läuft im Browser auf jedem deiner Geräte. Auf dem iPhone legst du CookPal mit „Zum Home-Bildschirm“ neben deine anderen Apps.',
    },
    offline: {
      title: 'Auch ohne Netz',
      body: 'Rezepte, Wochenplan und Einkaufsliste hast du auch dabei, wenn das Internet mal weg ist.',
    },
    webApp: 'Web-App öffnen',
  },
  tools: {
    lead: 'Wie viel Hefe braucht der Pizzateig? Wie viel Essen reicht für 20 Gäste? Und was hat gerade Saison? Unsere Küchenhelfer verraten es dir, kostenlos und ohne Konto.',
  },
  ways: {
    title: 'Zwei Wege zu CookPal',
    hosted: {
      title: `${hostedSite} nutzen`,
      body: 'Konto anlegen und loskochen. Das kostet dich nichts.',
      cta: 'Kostenlos starten',
    },
    selfHosted: {
      title: 'Selbst hosten',
      body: 'Mit Docker Compose läuft CookPal auf deinem eigenen Server, und deine Rezepte bleiben ganz bei dir.',
      guide: 'Zur Anleitung',
    },
  },
  faq: {
    title: 'Häufige Fragen',
    items: [
      {
        question: 'Ist CookPal kostenlos?',
        answer:
          `Ja. Leg dir auf ${hostedSite} ein Konto an, und los geht es. Wenn du CookPal selbst hostest, zahlst du nur für deinen Server.`,
      },
      {
        question: 'Kann CookPal Rezepte zu dem vorschlagen, was in meinem Kühlschrank ist?',
        answer:
          `Ja, auf ${hostedSite}. Mach ein Foto von deinem Kühlschrank oder Vorrat, und du bekommst passende Rezepte aus deiner eigenen Sammlung.`,
      },
      {
        question: 'Kann CookPal handgeschriebene Rezepte lesen?',
        answer:
          `Ja, auf ${hostedSite}. Fotografiere die Rezeptkarte ab, und CookPal macht daraus ein Rezept, das du bearbeiten, einplanen und teilen kannst. Mit Seiten aus dem Kochbuch geht das genauso.`,
      },
      {
        question: 'Von welchen Seiten kann ich Rezepte importieren?',
        answer:
          'Von sehr vielen. Probier es am besten aus: Link einfügen, und das Rezept ist da. Falls eine Seite mal nicht mitspielt, kopierst du einfach den Text des Rezepts.',
      },
      {
        question: 'Kann ich Rezepte aus Instagram übernehmen?',
        answer:
          'Ja. Teile den Beitrag oder das Reel mit CookPal, oder füge den Link ein. Steht das Rezept in der Beschreibung, hast du es samt Foto in deiner Sammlung.',
      },
      {
        question: 'Wie teile ich Rezepte aus anderen Apps?',
        answer:
          'In der Android-App tippst du dort, wo du das Rezept gefunden hast, auf Teilen und wählst CookPal. Auf anderen Geräten kopierst du den Link und fügst ihn in CookPal ein.',
      },
      {
        question: 'Gibt es eine iPhone-App?',
        answer:
          `Im App Store findest du CookPal nicht, aufs iPhone kommt es trotzdem: Öffne ${hostedSite} im Browser und wähle „Zum Home-Bildschirm“. Danach startest du es wie jede andere App.`,
      },
      {
        question: 'Kann ich CookPal beim Kochen mit der Stimme steuern?',
        answer:
          'Ja, mit der Android-App. Sag „Hey Kochbuch“ und dann, was du möchtest: „weiter“, „zurück“, „vorlesen“ oder „Timer starten“. Was du in der Küche sagst, bleibt auf deinem Handy.',
      },
      {
        question: 'Funktioniert CookPal offline?',
        answer:
          'Ja. Rezepte, Wochenplan und Einkaufsliste hast du auch ohne Netz dabei, und im Supermarkt hakst du ab wie immer.',
      },
      {
        question: 'Kann ich mit meiner Familie planen?',
        answer:
          'Ja. In einem Haushalt habt ihr ein gemeinsames Rezeptbuch, einen Wochenplan und eine Einkaufsliste. Zum Einladen genügt ein Link.',
      },
      {
        question: 'Wie genau sind die Nährwerte?',
        answer:
          'Es sind Schätzungen auf Basis des Bundeslebensmittelschlüssels (BLS) des Max Rubner-Instituts. Je genauer die Mengen im Rezept, desto näher kommen sie an die Wirklichkeit.',
      },
      {
        question: 'Kann ich CookPal mit Home Assistant verbinden?',
        answer:
          'Ja. Deine Einkaufslisten erscheinen dort als To-do-Listen, und was du in Home Assistant hinzufügst oder abhakst, siehst du auch in CookPal.',
        link: { label: 'CookPal für Home Assistant', href: links.homeAssistant },
      },
      {
        question: 'Kann ich CookPal selbst hosten?',
        answer:
          'Ja, mit Docker Compose auf deinem eigenen Server.',
        link: { label: 'Zur Anleitung zum Selbst hosten', href: pagePaths.selfHosting.de },
      },
      {
        question: 'Was passiert mit meinen Daten?',
        answer:
          'Deine Rezepte siehst nur du, bis du sie mit deinem Haushalt oder per Link teilst. Und wenn du alles bei dir behalten möchtest, hostest du CookPal einfach selbst.',
      },
    ],
  },
  closing: {
    title: 'Welches Rezept kommt als Erstes rein?',
    body: 'Leg dir ein Konto an und fang mit deinem Lieblingsgericht an. Oder starte CookPal auf deinem eigenen Server.',
  },
  footer: {
    product: 'CookPal',
    legal: 'Rechtliches',
    tagline: 'Dein persönliches Rezeptbuch mit Wochenplan und Einkaufsliste.',
  },
  notFound: {
    title: 'Seite nicht gefunden',
    body: 'Diese Seite gibt es nicht. Zur Startseite von CookPal.',
  },
};

const en: Content = {
  lang: 'en',
  home: {
    title: 'CookPal: Your digital recipe book with meal planner and shopping list',
    description:
      'Your favourite and family recipes in one place: import them by link, photograph cookbook pages or write your own. With a week plan and shopping list. Free and self-hostable.',
  },
  ui: {
    skipToContent: 'Skip to content',
    languageLabel: 'Language',
    languageName: 'English',
    sourceCode: wording.en.sourceCode,
    openApp: 'Open app',
    signup: 'Get started for free',
    googlePlay: 'Get it on Google Play',
    apk: 'APK on GitHub',
    imprint: 'Imprint',
    privacy: 'Privacy',
    terms: 'Terms',
    github: 'GitHub',
    copy: 'Copy',
    copied: 'Copied',
    onThisPage: 'On this page',
  },
  nav: { features: 'Features', selfHosting: 'Self-hosting', faq: 'FAQ' },
  hero: {
    title: 'Your personal recipe book.',
    lead: `The lasagne from your favourite food blog, grandma’s recipe cards and that stew your dad never wrote down: CookPal has room for all of them. Plan your week while you’re at it, and the shopping list practically writes itself. Free on ${hostedSite} or on your own server.`,
    selfHostingLink: 'Prefer to host it yourself?',
    facts: ['Free', 'Android & web', wording.en.selfHostable],
  },
  features: [
    {
      id: 'use-up',
      shots: ['ingredient-scan'],
      eyebrow: 'Inspiration',
      title: 'Cook with what you have',
      body: 'Fridge open, no idea what to make? Take a photo, and CookPal shows you which of your own recipes you could cook with it.',
      points: [
        'Snap your fridge, your pantry or whatever is lying on the counter.',
        'That half courgette and the open pot of cream finally get used up.',
        'See something you fancy? One tap and it’s on today’s plan.',
      ],
    },
    {
      id: 'collect',
      shots: ['recipe-import', 'recipe-scan'],
      eyebrow: 'Collect',
      title: 'All the recipes you love',
      body: 'On scraps of paper, in your bookmarks, in three different cookbooks and in your mum’s head: good recipes are everywhere. Bring them together before they get lost.',
      points: [
        'Found a recipe online? Paste the link and it’s part of your collection. Works with Instagram too.',
        'In the Android app, you can share recipes with CookPal straight from your browser or any other app.',
        'Take a photo of your favourite cookbook page or grandma’s handwritten recipe cards. Yes, CookPal reads handwriting too.',
        'Write down your dad’s stew yourself, and it will never be lost again.',
        'Your favourites are always close at hand, and you can see when you last cooked something.',
      ],
    },
    {
      id: 'plan',
      shots: ['week-suggestion', 'weekplan'],
      eyebrow: 'Plan',
      title: 'A week plan made of your favourite recipes',
      body: 'No more “what’s for dinner?” every single night. Plan the week just how you like it, or let CookPal come up with a suggestion.',
      points: [
        'Busy week ahead? Then stick to suggestions that are quick to make.',
        'Vegan, vegetarian or with meat: only food you actually eat ends up on the plan.',
        'Leeks that need using up? Then there’s something with leeks coming soon.',
        'Yesterday’s leftovers and pizza night at a friend’s place have their spot too.',
        'Not in the mood for planning? “What should I cook?” has an idea for today.',
      ],
    },
    {
      id: 'shop',
      shots: ['shopping-list', 'shopping-suggestions'],
      eyebrow: 'Shop',
      title: 'The shopping list practically writes itself',
      body: 'Pick a recipe or the whole week, and the ingredients are on your list. Just leave out what you still have at home.',
      points: [
        'Milk, eggs, coffee: when it’s time to buy your regulars again, CookPal reminds you.',
        'Everything is sorted by aisle, so you don’t walk through the shop three times.',
        'You’re already at the shop and someone at home remembers the butter? It’s on your list right away.',
        'No signal between the shelves? You can still tick things off.',
        'One list for the supermarket, one for the farmers’ market: make as many as you need.',
        'Prefer the Bring! app? Just send the ingredients there.',
      ],
    },
    {
      id: 'cook',
      shots: ['guided-cooking', 'recipe-note'],
      eyebrow: 'Cook',
      title: 'Cook without touching your phone',
      body: 'Guided cooking takes you through a recipe one step at a time. With the Android app you don’t even need your hands for it: say “Hey cookbook, next” and there’s your next step. Great when you’re up to your elbows in dough.',
      points: [
        'Forgot what comes next? Have the step read out to you and just keep stirring.',
        'Start timers right from the recipe, or call “Hey cookbook, start timer” across the kitchen.',
        'Each step only shows the ingredients you need right now, in the right amounts for your servings.',
        'Your screen stays on for as long as you’re cooking.',
        'Less sugar and ten more minutes in the oven next time? Leave yourself a note right on the recipe.',
      ],
    },
    {
      id: 'together',
      shots: ['household'],
      eyebrow: 'Together',
      title: 'The family recipe book',
      body: 'If you eat together, you may as well plan together. Your household shares one recipe book, one week plan and one shopping list.',
      points: [
        'Send your loved ones an invite link and they’re in.',
        '“What are we having tonight?” One look at the plan and everyone knows.',
        'A friend wants your recipe? Send them the link, they don’t need an account.',
      ],
    },
    {
      id: 'nutrition',
      shots: ['nutrition'],
      eyebrow: 'Nutrition',
      title: 'Calories and nutrients per serving',
      body: 'Curious what’s in your lasagne? CookPal estimates the calories and nutrients from its ingredients.',
      points: [
        'The numbers are based on the German Federal Food Code (BLS), the nutrition database of the Max Rubner-Institut.',
        'Low carb, plenty of protein or simply balanced? CookPal can keep that in mind for your week plan too.',
      ],
    },
  ],
  screenshotAlts: {
    'recipe-list': 'CookPal: List of recipes',
    'recipe-detail': 'CookPal: A recipe with ingredients and steps',
    weekplan: 'CookPal: Week plan with a recipe for each day',
    'shopping-list': 'CookPal: Shopping list sorted by supermarket aisle',
    'guided-cooking': 'CookPal: Guided cooking with the ingredients and timer of the current step',
    'recipe-scan': 'CookPal: Reading a recipe from a photo and checking it',
    'recipe-import': 'CookPal: Importing a recipe from a link',
    household: 'CookPal: A household sharing cookbook, week plan and shopping list',
    nutrition: 'CookPal: Calories and nutrients per serving',
    'week-suggestion': 'CookPal: A suggested week with the planning settings',
    'recipe-note': 'CookPal: A recipe with a personal note',
    'shopping-suggestions': 'CookPal: Butter, coffee and milk suggested on the shopping list',
    'ingredient-scan': 'CookPal: Ingredients recognised in a photo of the fridge',
  },
  platforms: {
    title: 'On phone, tablet and desktop',
    android: {
      title: 'Android app',
      body: 'Get it on Google Play, or download the APK straight from GitHub.',
    },
    web: {
      title: 'Web app',
      body: 'Runs in the browser on all your devices. On your iPhone, choose “Add to Home Screen” and CookPal sits right next to your other apps.',
    },
    offline: {
      title: 'Works offline too',
      body: 'Your recipes, week plan and shopping list are there even when the internet isn’t.',
    },
    webApp: 'Open web app',
  },
  tools: {
    lead: 'How much yeast does pizza dough need? How much food is enough for 20 guests? And what’s in season right now? Our kitchen tools will tell you, for free and without an account.',
  },
  ways: {
    title: 'Two ways to use CookPal',
    hosted: {
      title: `Use ${hostedSite}`,
      body: 'Create an account and start cooking. It won’t cost you a thing.',
      cta: 'Get started for free',
    },
    selfHosted: {
      title: 'Host it yourself',
      body: 'With Docker Compose, CookPal runs on your own server and your recipes stay with you.',
      guide: 'Read the guide',
    },
  },
  faq: {
    title: 'Frequently asked questions',
    items: [
      {
        question: 'Is CookPal free?',
        answer:
          `Yes. Create an account on ${hostedSite} and off you go. If you host CookPal yourself, you only pay for your server.`,
      },
      {
        question: 'Can CookPal suggest recipes from what’s in my fridge?',
        answer:
          `Yes, on ${hostedSite}. Take a photo of your fridge or pantry, and you’ll get matching recipes from your own collection.`,
      },
      {
        question: 'Can CookPal read handwritten recipes?',
        answer:
          `Yes, on ${hostedSite}. Take a photo of the recipe card, and CookPal turns it into a recipe you can edit, plan and share. It works just as well with pages from a cookbook.`,
      },
      {
        question: 'Which sites can I import recipes from?',
        answer:
          'Lots of them. The best way to find out is to try: paste the link and there’s your recipe. If a site won’t play along, just copy the text of the recipe instead.',
      },
      {
        question: 'Can I import recipes from Instagram?',
        answer:
          'Yes. Share the post or reel with CookPal, or paste its link. If the recipe is in the caption, it lands in your collection along with the photo.',
      },
      {
        question: 'How do I share recipes from other apps?',
        answer:
          'With the Android app, tap Share wherever you found the recipe and pick CookPal. On other devices, copy the link and paste it into CookPal.',
      },
      {
        question: 'Is there an iPhone app?',
        answer:
          `You won’t find CookPal in the App Store, but you can still have it on your iPhone: open ${hostedSite} in your browser and choose “Add to Home Screen”. From then on it opens like any other app.`,
      },
      {
        question: 'Can I control CookPal with my voice while I cook?',
        answer:
          'Yes, with the Android app. Say “Hey cookbook”, then tell it what you want: “next”, “go back”, “read aloud” or “start timer”. Whatever you say in your kitchen stays on your phone.',
      },
      {
        question: 'Does CookPal work offline?',
        answer:
          'Yes. You have your recipes, week plan and shopping list with you even without a connection, and you can tick things off in the shop as usual.',
      },
      {
        question: 'Can I plan with my family?',
        answer:
          'Yes. A household shares one recipe book, one week plan and one shopping list. All it takes to invite someone is a link.',
      },
      {
        question: 'How accurate are the nutrition values?',
        answer:
          'They are estimates based on the German Federal Food Code (BLS) of the Max Rubner-Institut. The more precise the amounts in your recipe, the closer they get.',
      },
      {
        question: 'Does CookPal work with Home Assistant?',
        answer:
          'Yes. Your shopping lists show up there as to-do lists, and anything you add or tick off in Home Assistant shows up in CookPal too.',
        link: { label: 'CookPal for Home Assistant', href: links.homeAssistant },
      },
      {
        question: 'Can I host CookPal myself?',
        answer:
          'Yes, with Docker Compose on your own server.',
        link: { label: 'Read the self-hosting guide', href: pagePaths.selfHosting.en },
      },
      {
        question: 'What happens to my data?',
        answer:
          'Only you can see your recipes until you share them with your household or by link. And if you’d rather keep everything at home, you can host CookPal yourself.',
      },
    ],
  },
  closing: {
    title: 'Which recipe goes in first?',
    body: 'Create an account and start with your favourite dish. Or run CookPal on your own server.',
  },
  footer: {
    product: 'CookPal',
    legal: 'Legal',
    tagline: 'Your personal recipe book with week plan and shopping list.',
  },
  notFound: {
    title: 'Page not found',
    body: 'This page does not exist. Go to the home page of CookPal.',
  },
};

const fr: Content = {
  lang: 'fr',
  home: {
    title: 'CookPal : ton livre de recettes numérique, avec plan de la semaine et liste de courses',
    description:
      'Tes recettes préférées et celles de la famille au même endroit : importe-les par lien, photographie les pages de tes livres ou écris les tiennes. Avec un plan de la semaine et une liste de courses. Gratuit et auto-hébergeable.',
  },
  ui: {
    skipToContent: 'Aller au contenu',
    languageLabel: 'Langue',
    languageName: 'Français',
    sourceCode: wording.fr.sourceCode,
    openApp: 'Ouvrir l’app',
    signup: 'Commencer gratuitement',
    googlePlay: 'Disponible sur Google Play',
    apk: 'APK sur GitHub',
    imprint: 'Mentions légales',
    privacy: 'Confidentialité',
    terms: 'Conditions',
    github: 'GitHub',
    copy: 'Copier',
    copied: 'Copié',
    onThisPage: 'Sur cette page',
  },
  nav: { features: 'Fonctionnalités', selfHosting: 'Auto-hébergement', faq: 'FAQ' },
  hero: {
    title: 'Ton livre de recettes à toi.',
    lead: `Les lasagnes de ton blog préféré, les fiches de ta grand-mère et le ragoût de papa que personne n’a jamais noté : CookPal leur fait une place à tous. Tu y prévois aussi ta semaine, et la liste de courses s’écrit presque toute seule. Gratuit sur ${hostedSite} ou sur ton propre serveur.`,
    selfHostingLink: 'Tu préfères l’héberger toi-même ?',
    facts: ['Gratuit', 'Android et web', wording.fr.selfHostable],
  },
  features: [
    {
      id: 'use-up',
      shots: ['ingredient-scan'],
      eyebrow: 'Inspiration',
      title: 'Cuisine avec ce que tu as',
      body: 'Le frigo est ouvert, mais pas l’ombre d’une idée ? Prends une photo, et CookPal te montre lesquelles de tes recettes tu peux faire avec.',
      points: [
        'Photographie ton frigo, tes placards ou ce qui traîne sur le plan de travail.',
        'La demi-courgette et le pot de crème entamé finissent enfin dans l’assiette.',
        'Une recette te tente ? Un geste, et elle est au menu d’aujourd’hui.',
      ],
    },
    {
      id: 'collect',
      shots: ['recipe-import', 'recipe-scan'],
      eyebrow: 'Rassembler',
      title: 'Toutes les recettes que tu aimes',
      body: 'Sur des bouts de papier, dans tes favoris, dans trois livres de cuisine et dans la tête de ta mère : les bonnes recettes sont partout. Rassemble-les avant qu’elles se perdent.',
      points: [
        'Une recette repérée sur le web ? Colle le lien, et elle rejoint ta collection. Ça marche aussi avec Instagram.',
        'Dans l’app Android, tu partages une recette avec CookPal directement depuis ton navigateur ou une autre app.',
        'Prends en photo ta page préférée d’un livre de cuisine ou les fiches manuscrites de ta grand-mère. CookPal lit aussi l’écriture à la main.',
        'Le ragoût de papa, tu l’écris toi-même, et il ne se perdra plus jamais.',
        'Tes favoris sont toujours à portée de main, et tu vois quand tu as cuisiné un plat pour la dernière fois.',
      ],
    },
    {
      id: 'plan',
      shots: ['week-suggestion', 'weekplan'],
      eyebrow: 'Planifier',
      title: 'Un plan de la semaine avec tes recettes préférées',
      body: 'Fini le « on mange quoi ce soir ? » de tous les jours. Prévois ta semaine comme tu l’entends, ou laisse CookPal te proposer un menu.',
      points: [
        'Une semaine chargée ? Demande des idées vite prêtes.',
        'Végane, végétarien ou avec de la viande : au menu, il n’y a que ce que vous mangez vraiment.',
        'Des poireaux à finir ? Il y aura bientôt un plat aux poireaux.',
        'Les restes d’hier et la soirée pizza chez des amis y ont aussi leur place.',
        'Pas envie de planifier ? « Qu’est-ce que je cuisine ? » te donne une idée pour aujourd’hui.',
      ],
    },
    {
      id: 'shop',
      shots: ['shopping-list', 'shopping-suggestions'],
      eyebrow: 'Faire les courses',
      title: 'La liste de courses s’écrit presque toute seule',
      body: 'Choisis une recette ou toute la semaine, et les ingrédients sont sur ta liste. Ce que tu as encore à la maison, tu le laisses de côté.',
      points: [
        'Lait, œufs, café : ce que vous achetez régulièrement, CookPal te le propose de lui-même quand il est temps d’en reprendre.',
        'Tout est trié par rayon, pour ne pas faire trois fois le tour du magasin.',
        'Tu es déjà au supermarché et quelqu’un à la maison pense au beurre ? Il apparaît aussitôt sur ta liste.',
        'Pas de réseau entre les rayons ? Tu peux cocher quand même.',
        'Une liste pour le supermarché, une pour le marché : crées-en autant qu’il t’en faut.',
        'Tu préfères l’app Bring! ? Envoie simplement les ingrédients là-bas.',
      ],
    },
    {
      id: 'cook',
      shots: ['guided-cooking', 'recipe-note'],
      eyebrow: 'Cuisiner',
      title: 'Cuisine sans toucher ton téléphone',
      body: 'La cuisine pas à pas te guide dans la recette, une étape après l’autre. Avec l’app Android, tu n’as même pas besoin de tes mains : lance « Dis chef, suivant », et l’étape d’après s’affiche. Bien pratique quand tu as les mains dans la pâte.',
      points: [
        'Tu ne sais plus où tu en es ? Fais-toi lire l’étape à voix haute et continue à remuer tranquillement.',
        'Lance les minuteurs directement depuis la recette, ou avec un simple « Dis chef, lancer le minuteur ».',
        'À chaque étape, tu ne vois que les ingrédients dont tu as besoin, dans les bonnes quantités pour tes portions.',
        'L’écran reste allumé tant que tu cuisines.',
        'La prochaine fois, moins de sucre et dix minutes de plus au four ? Laisse-toi une note directement sur la recette.',
      ],
    },
    {
      id: 'together',
      shots: ['household'],
      eyebrow: 'Ensemble',
      title: 'Le livre de recettes de la famille',
      body: 'Quand on mange ensemble, autant s’organiser ensemble. Dans votre foyer, vous partagez le livre de recettes, le plan de la semaine et la liste de courses.',
      points: [
        'Envoie un lien d’invitation à tes proches, et les voilà avec toi.',
        '« On mange quoi ce soir ? » Un coup d’œil au plan, et tout le monde le sait.',
        'Une amie veut ta recette ? Envoie-lui le lien, elle n’a pas besoin de compte.',
      ],
    },
    {
      id: 'nutrition',
      shots: ['nutrition'],
      eyebrow: 'Nutrition',
      title: 'Calories et nutriments par portion',
      body: 'Envie de savoir ce qu’il y a dans tes lasagnes ? CookPal estime les calories et les nutriments à partir des ingrédients.',
      points: [
        'Les valeurs s’appuient sur la table allemande de composition des aliments (BLS) du Max Rubner-Institut.',
        'Pauvre en glucides, riche en protéines ou simplement équilibré ? Si tu veux, CookPal en tient compte aussi dans ton plan de la semaine.',
      ],
    },
  ],
  screenshotAlts: {
    'recipe-list': 'CookPal : liste de recettes',
    'recipe-detail': 'CookPal : une recette avec ses ingrédients et ses étapes',
    weekplan: 'CookPal : plan de la semaine avec une recette par jour',
    'shopping-list': 'CookPal : liste de courses triée par rayon',
    'guided-cooking': 'CookPal : cuisine pas à pas avec les ingrédients et le minuteur de l’étape en cours',
    'recipe-scan': 'CookPal : lecture d’une recette sur photo et vérification',
    'recipe-import': 'CookPal : import d’une recette par lien',
    household: 'CookPal : un foyer qui partage livre de recettes, plan de la semaine et liste de courses',
    nutrition: 'CookPal : calories et nutriments par portion',
    'week-suggestion': 'CookPal : une semaine proposée avec les réglages de planification',
    'recipe-note': 'CookPal : une recette avec une note personnelle',
    'shopping-suggestions': 'CookPal : beurre, café et lait proposés dans la liste de courses',
    'ingredient-scan': 'CookPal : ingrédients reconnus sur une photo du frigo',
  },
  platforms: {
    title: 'Sur téléphone, tablette et ordinateur',
    android: {
      title: 'App Android',
      body: 'Télécharge-la sur Google Play, ou prends l’APK directement sur GitHub.',
    },
    web: {
      title: 'App web',
      body: 'Elle s’ouvre dans le navigateur de tous tes appareils. Sur iPhone, choisis « Sur l’écran d’accueil », et CookPal se range à côté de tes autres apps.',
    },
    offline: {
      title: 'Marche aussi hors ligne',
      body: 'Tes recettes, ton plan de la semaine et ta liste de courses sont là même quand Internet ne l’est pas.',
    },
    webApp: 'Ouvrir l’app web',
  },
  tools: {
    lead: 'Combien de levure pour une pâte à pizza ? Quelles quantités pour 20 invités ? Et qu’est-ce qui est de saison ? Nos outils de cuisine te répondent, gratuitement et sans compte.',
  },
  ways: {
    title: 'Deux façons d’utiliser CookPal',
    hosted: {
      title: `Utiliser ${hostedSite}`,
      body: 'Crée un compte et mets-toi aux fourneaux. Ça ne te coûte rien.',
      cta: 'Commencer gratuitement',
    },
    selfHosted: {
      title: 'L’héberger toi-même',
      body: 'Avec Docker Compose, CookPal tourne sur ton propre serveur et tes recettes restent chez toi.',
      guide: 'Lire le guide',
    },
  },
  faq: {
    title: 'Questions fréquentes',
    items: [
      {
        question: 'CookPal est-il gratuit ?',
        answer:
          `Oui. Crée un compte sur ${hostedSite}, et c’est parti. Si tu héberges CookPal toi-même, tu ne paies que ton serveur.`,
      },
      {
        question: 'CookPal peut-il proposer des recettes avec ce qu’il y a dans mon frigo ?',
        answer:
          `Oui, sur ${hostedSite}. Prends en photo ton frigo ou tes placards, et tu obtiens des recettes de ta propre collection qui vont avec.`,
      },
      {
        question: 'CookPal sait-il lire les recettes écrites à la main ?',
        answer:
          `Oui, sur ${hostedSite}. Prends la fiche en photo, et CookPal en fait une recette que tu peux modifier, planifier et partager. Ça marche tout aussi bien avec les pages d’un livre de cuisine.`,
      },
      {
        question: 'Depuis quels sites puis-je importer des recettes ?',
        answer:
          'Il y en a beaucoup. Le mieux, c’est d’essayer : colle le lien, et la recette est là. Si un site fait des siennes, copie simplement le texte de la recette.',
      },
      {
        question: 'Puis-je importer des recettes depuis Instagram ?',
        answer:
          'Oui. Partage la publication ou le reel avec CookPal, ou colle son lien. Si la recette est dans la légende, elle arrive dans ta collection avec sa photo.',
      },
      {
        question: 'Comment partager des recettes depuis d’autres apps ?',
        answer:
          'Avec l’app Android, touche Partager là où tu as trouvé la recette et choisis CookPal. Sur les autres appareils, copie le lien et colle-le dans CookPal.',
      },
      {
        question: 'Y a-t-il une app iPhone ?',
        answer:
          `CookPal n’est pas dans l’App Store, mais tu peux quand même l’avoir sur ton iPhone : ouvre ${hostedSite} dans ton navigateur et choisis « Sur l’écran d’accueil ». Ensuite, il s’ouvre comme n’importe quelle app.`,
      },
      {
        question: 'Est-ce que je peux piloter CookPal à la voix pendant que je cuisine ?',
        answer:
          'Oui, avec l’app Android. Commence par « Dis chef », puis demande ce que tu veux : « suivant », « retour », « lire » ou « lancer le minuteur ». Ce que tu dis dans ta cuisine reste sur ton téléphone.',
      },
      {
        question: 'CookPal marche-t-il hors ligne ?',
        answer:
          'Oui. Tu gardes tes recettes, ton plan de la semaine et ta liste de courses avec toi même sans connexion, et au magasin tu coches comme d’habitude.',
      },
      {
        question: 'Puis-je planifier avec ma famille ?',
        answer:
          'Oui. Dans un foyer, vous avez un livre de recettes, un plan de la semaine et une liste de courses en commun. Pour inviter quelqu’un, un lien suffit.',
      },
      {
        question: 'Les valeurs nutritionnelles sont-elles précises ?',
        answer:
          'Ce sont des estimations, basées sur la table allemande de composition des aliments (BLS) du Max Rubner-Institut. Plus les quantités de ta recette sont précises, plus elles s’approchent de la réalité.',
      },
      {
        question: 'CookPal marche-t-il avec Home Assistant ?',
        answer:
          'Oui. Tes listes de courses y apparaissent comme listes de tâches, et ce que tu ajoutes ou coches dans Home Assistant se retrouve aussi dans CookPal.',
        link: { label: 'CookPal pour Home Assistant', href: links.homeAssistant },
      },
      {
        question: 'Puis-je héberger CookPal moi-même ?',
        answer:
          'Oui, avec Docker Compose sur ton propre serveur.',
        link: { label: 'Lire le guide d’auto-hébergement', href: pagePaths.selfHosting.fr },
      },
      {
        question: 'Que deviennent mes données ?',
        answer:
          'Personne d’autre que toi ne voit tes recettes, jusqu’à ce que tu les partages avec ton foyer ou par lien. Et si tu préfères tout garder chez toi, tu peux héberger CookPal toi-même.',
      },
    ],
  },
  closing: {
    title: 'Par quelle recette tu commences ?',
    body: 'Crée un compte et lance-toi avec ton plat préféré. Ou fais tourner CookPal sur ton propre serveur.',
  },
  footer: {
    product: 'CookPal',
    legal: 'Informations légales',
    tagline: 'Ton livre de recettes personnel, avec plan de la semaine et liste de courses.',
  },
  notFound: {
    title: 'Page introuvable',
    body: 'Cette page n’existe pas. Retourne à l’accueil de CookPal.',
  },
};

const contents: Record<Lang, Content> = { en, de, fr };

export function getContent(lang: Lang): Content {
  return contents[lang];
}
