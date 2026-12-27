import { SITE_URL, pagePaths } from './site';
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
    lead: `Die Lieblingsrezepte aus dem Netz, Omas Rezeptkarten und die Familienklassiker, die sonst nur im Kopf stehen: Mit CookPal hast du alle an einem Ort. Die moderne Form der guten alten Rezeptsammlung, mit Wochenplan und Einkaufsliste dazu. Kostenlos auf ${hostedSite} oder auf deinem eigenen Server.`,
    selfHostingLink: 'Lieber selbst hosten?',
    facts: ['Kostenlos', 'Android & Web', wording.de.selfHostable],
  },
  features: [
    {
      id: 'use-up',
      shots: ['ingredient-scan'],
      eyebrow: 'Inspiration',
      title: 'Kochen mit dem, was da ist',
      body: 'Kühlschrank auf, aber keine Idee? Mach ein Foto, und CookPal schlägt dir Rezepte aus deiner eigenen Sammlung vor, die genau dazu passen.',
      points: [
        'Fotografiere deinen Kühlschrank, den Vorratsschrank oder was gerade auf der Arbeitsplatte liegt.',
        'CookPal erkennt deine Zutaten und findet die Rezepte, die dazu passen.',
        'So landet weniger im Müll, und das Abendessen ist schnell entschieden.',
        'Ein Vorschlag gefällt dir? Mit einem Tipp steht er auf dem heutigen Plan.',
      ],
    },
    {
      id: 'collect',
      shots: ['recipe-import', 'recipe-scan'],
      eyebrow: 'Sammeln',
      title: 'Alle Rezepte, die du liebst',
      body: 'Speichere die Rezepte von deinem Lieblingsblog, aus dem Kochbuch und aus der Familie, bevor sie verloren gehen. So wird aus vielen Zetteln, Lesezeichen und Erinnerungen dein eigenes Rezeptbuch.',
      points: [
        'Rezepte aus dem Netz importieren: Link einfügen, Zutaten, Schritte und Bilder werden übernommen.',
        'Aus jeder App teilen: In der Android-App steht CookPal im Teilen-Menü, für Links, Rezepttexte und Fotos.',
        'Instagram-Beiträge und Reels per Link importieren: Die Beschreibung wird zum Rezept, das Foto zu seinem Bild. Auch kopierten Rezepttext liest CookPal ein.',
        'In der Android-App durchstöberst du Rezeptseiten direkt in der App und importierst, was du gerade ansiehst.',
        'Rezepte aus dem Kochbuch digitalisieren: Gedruckte Rezepte abfotografieren, CookPal liest sie, du prüfst vor dem Speichern. Ein Rezept darf über mehrere Fotos gehen.',
        'Eigene Rezepte schreiben, zum Beispiel die Familienrezepte, die bisher nur im Kopf stehen. In Sammlungen ordnen und per Suche wiederfinden.',
      ],
    },
    {
      id: 'plan',
      shots: ['week-suggestion', 'weekplan'],
      eyebrow: 'Planen',
      title: 'Aus dem Rezeptbuch wird ein Wochenplan',
      body: 'Lege fest, was an welchem Tag auf den Tisch kommt, oder lass dir eine Woche vorschlagen.',
      points: [
        'Der Wochenplan ordnet Rezepte nach Tag und Mahlzeit. Auch Essen ohne Rezept und Reste lassen sich einplanen.',
        '„Woche planen“ macht aus deinen eigenen Rezepten einen Entwurf: für wie viele Personen, an welchen Tagen du weg bist, wie oft gekocht wird, schnell oder aufwendig. Den Entwurf passt du an, bevor du ihn übernimmst.',
        'Du gibst Ernährungsweise (vegan, vegetarisch, mit Fleisch), Kalorien pro Tag und Ernährungsstil vor.',
        'Zutaten, die weg müssen, kommen bevorzugt auf den Plan, Zutaten auf deiner Sperrliste nie.',
        'Du bestimmst, nach wie vielen Wochen ein Rezept wiederkommt und ob Reste am nächsten Tag gegessen werden.',
        '„Was soll ich kochen?“ schlägt Rezepte vor, die zu dem passen, was du zu Hause hast.',
      ],
    },
    {
      id: 'shop',
      shots: ['shopping-list'],
      eyebrow: 'Einkaufen',
      title: 'Die Einkaufsliste kommt von selbst',
      body: 'Aus der Woche oder aus einem einzelnen Rezept wird eine Liste, die du im Laden abhakst.',
      points: [
        'Die Liste ist nach Supermarkt-Abteilungen sortiert, mit Symbolen.',
        'Du kannst mehrere Listen führen.',
        'Eine ganze Woche oder ein Rezept hinzufügen, mit der Portionszahl, die du brauchst. Was du ohnehin zu Hause hast, bleibt weg.',
        'Im Laden funktioniert die Liste auch offline und gleicht sich später ab. Alle im Haushalt sehen Änderungen live.',
        'Oder gib die Liste an die Bring!-App weiter.',
      ],
    },
    {
      id: 'cook',
      shots: ['guided-cooking'],
      eyebrow: 'Kochen',
      title: 'Schritt für Schritt kochen',
      body: 'Die geführte Ansicht zeigt dir immer den Schritt, an dem du gerade bist.',
      points: [
        'Jeder Schritt zeigt die Zutaten, die du dafür brauchst, zum Abhaken.',
        'Timer starten direkt aus den Schritten.',
        'Die Portionen rechnest du auf deine Personenzahl um.',
        'Der Bildschirm bleibt an, auch mit Mehl an den Fingern.',
        'Klebrige Finger? Dann sag einfach „Hey Kochbuch, weiter“. In der Android-App blättert CookPal auf Zuruf um, startet den Timer und liest dir den Schritt noch einmal vor.',
      ],
    },
    {
      id: 'together',
      shots: ['household'],
      eyebrow: 'Gemeinsam',
      title: 'Das Rezeptbuch der Familie',
      body: 'Ein Haushalt teilt ein Rezeptbuch, dazu Wochenplan und Einkaufsliste. So landen die Familienrezepte nicht in fünf verschiedenen Sammlungen.',
      points: [
        'Wer dazugehören soll, kommt über einen Einladungslink in den Haushalt.',
        'Alle sehen dasselbe Rezeptbuch, denselben Wochenplan und dieselbe Einkaufsliste.',
        'Einzelne Rezepte teilst du per Link. Wer ihn öffnet, liest das Rezept ohne Konto und übernimmt es in das eigene Kochbuch.',
      ],
    },
    {
      id: 'nutrition',
      shots: ['nutrition'],
      eyebrow: 'Nährwerte',
      title: 'Kalorien und Nährwerte pro Portion',
      body: 'CookPal schätzt Kalorien und Nährstoffe aus den Zutaten deines Rezepts.',
      points: [
        'Grundlage ist der Bundeslebensmittelschlüssel (BLS) des Max Rubner-Instituts.',
        'Beim Wochenplan kannst du Kalorien pro Tag und einen Ernährungsstil vorgeben: ausgewogen, Low Carb, Low Fat oder High Protein.',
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
    'ingredient-scan': 'CookPal: Zutaten auf einem Foto vom Kühlschrank erkannt',
  },
  platforms: {
    title: 'Auf Handy, Tablet und Desktop',
    android: {
      title: 'Android-App',
      body: 'Im Play Store oder als APK direkt von GitHub.',
    },
    web: {
      title: 'Web-App',
      body: 'Läuft im Browser und lässt sich auf Android, iPhone, iPad und Desktop installieren. Auf dem iPhone über „Zum Home-Bildschirm“.',
    },
    offline: {
      title: 'Auch ohne Netz',
      body: 'Rezepte, Wochenplan und Einkaufsliste kannst du offline lesen.',
    },
    webApp: 'Web-App öffnen',
  },
  tools: {
    lead: 'Pizzateig und Brot berechnen, Hefe und Backofen-Temperaturen umrechnen, Mengen für die Party planen, Kaffee und Tee richtig dosieren und sehen, was gerade Saison hat. Kostenlos im Browser, ganz ohne Konto.',
  },
  ways: {
    title: 'Zwei Wege zu CookPal',
    hosted: {
      title: `${hostedSite} nutzen`,
      body: 'Konto anlegen und dein Rezeptbuch anfangen. Die Anmeldung ist offen und kostenlos.',
      cta: 'Kostenlos starten',
    },
    selfHosted: {
      title: 'Selbst hosten',
      body: 'CookPal läuft mit Docker Compose auf deinem eigenen Server. Dein Rezeptbuch und deine Daten bleiben bei dir.',
      guide: 'Zur Anleitung',
    },
  },
  faq: {
    title: 'Häufige Fragen',
    items: [
      {
        question: 'Ist CookPal kostenlos?',
        answer:
          `Ja. Die Anmeldung auf ${hostedSite} ist offen und kostenlos. Wenn du CookPal selbst hostest, kostet dich nur dein Server etwas.`,
      },
      {
        question: 'Kann CookPal Rezepte zu dem vorschlagen, was in meinem Kühlschrank ist?',
        answer:
          `Ja, auf ${hostedSite}: Fotografiere deinen Kühlschrank oder Vorrat, und CookPal schlägt dir Rezepte aus deiner Sammlung vor, die dazu passen.`,
      },
      {
        question: 'Von welchen Seiten kann ich Rezepte importieren?',
        answer:
          'Von vielen Rezeptseiten, die ihre Rezepte mit strukturierten Daten auszeichnen. Füge einfach den Link ein und probiere es aus. Klappt ein Link nicht, kannst du das Rezept selbst eintragen.',
      },
      {
        question: 'Kann ich Rezepte aus Instagram übernehmen?',
        answer:
          'Ja. Teile den Beitrag oder das Reel aus der Instagram-App an CookPal oder füge seinen Link ein. Steht das Rezept in der Beschreibung, öffnet es sich als Entwurf, den du vor dem Speichern prüfst. Verweist der Beitrag nur auf ein Rezept anderswo, bietet CookPal an, diesen Link zu importieren.',
      },
      {
        question: 'Wie teile ich Rezepte aus anderen Apps?',
        answer:
          'In der Android-App tippst du in Chrome, Instagram oder jeder anderen App auf Teilen und wählst CookPal. Das geht mit Links, Texten und Fotos. Die auf Android installierte Web-App nimmt Links und Texte an. Überall sonst kopierst du den Link oder Text und fügst ihn beim Importieren ein.',
      },
      {
        question: 'Gibt es eine iPhone-App?',
        answer:
          'Nicht im App Store. Die Web-App läuft aber im Browser und lässt sich auf dem iPhone über „Zum Home-Bildschirm“ wie eine App installieren. Für Android gibt es die App bei Google Play.',
      },
      {
        question: 'Kann ich CookPal beim Kochen mit der Stimme steuern?',
        answer:
          'Ja, in der Android-App. Mit „Hey Kochbuch“ hört CookPal dir zu, danach sagst du zum Beispiel „weiter“, „zurück“, „vorlesen“ oder „Timer starten“. Beim ersten Mal lädt die App ein Sprachpaket, danach klappt das auch ohne Internet. Und was du in der Küche redest, bleibt auf deinem Handy.',
      },
      {
        question: 'Funktioniert CookPal offline?',
        answer:
          'Rezepte, Wochenplan und Einkaufsliste kannst du ohne Netz lesen. Die Einkaufsliste hakst du im Laden auch offline ab, sie gleicht sich ab, sobald du wieder Empfang hast.',
      },
      {
        question: 'Kann ich mit meiner Familie planen?',
        answer:
          'Ja. Ein Haushalt teilt ein Rezeptbuch, Wochenplan und Einkaufsliste. Neue Mitglieder kommen über einen Einladungslink dazu.',
      },
      {
        question: 'Wie genau sind die Nährwerte?',
        answer:
          'Es sind Schätzungen, berechnet aus den Zutaten deines Rezepts auf Basis des Bundeslebensmittelschlüssels (BLS) des Max Rubner-Instituts. Wie nah sie an der Wirklichkeit liegen, hängt auch davon ab, wie genau die Zutatenangaben sind.',
      },
      {
        question: 'Kann ich CookPal selbst hosten?',
        answer: 'Ja, mit Docker Compose auf einem eigenen Server.',
        link: { label: 'Zur Anleitung zum Selbst hosten', href: pagePaths.selfHosting.de },
      },
      {
        question: 'Was passiert mit meinen Daten?',
        answer:
          'Deine Rezepte bleiben in deinem Konto, und nur du siehst sie, bis du sie mit deinem Haushalt teilst oder per Link weitergibst. Wer alles bei sich behalten will, hostet CookPal selbst.',
      },
    ],
  },
  closing: {
    title: 'Fang heute mit deinem Rezeptbuch an',
    body: 'Leg ein Konto an und sammle deine ersten Rezepte, oder starte CookPal auf deinem eigenen Server.',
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
    lead: `The recipes you love from around the web, grandma's recipe cards and the family classics that only live in someone's head: CookPal keeps them all in one place. The modern take on the old recipe box, with a week plan and shopping list built in. Free on ${hostedSite} or on your own server.`,
    selfHostingLink: 'Prefer to host it yourself?',
    facts: ['Free', 'Android & web', wording.en.selfHostable],
  },
  features: [
    {
      id: 'use-up',
      shots: ['ingredient-scan'],
      eyebrow: 'Inspiration',
      title: 'Cook with what you have',
      body: 'Fridge open, no idea what to cook? Take a photo, and CookPal suggests recipes from your own collection that fit.',
      points: [
        'Snap your fridge, your pantry or whatever is on the counter.',
        'CookPal spots your ingredients and finds the recipes that go with them.',
        'Less ends up in the bin, and dinner is sorted.',
        "Like a suggestion? Put it on today's plan with one tap.",
      ],
    },
    {
      id: 'collect',
      shots: ['recipe-import', 'recipe-scan'],
      eyebrow: 'Collect',
      title: 'All the recipes you love',
      body: 'Save the recipes from your favourite blog, from your cookbooks and from your family before they get lost. Scraps of paper, bookmarks and memories become your own recipe book.',
      points: [
        'Import recipes from the web by pasting a link: ingredients, steps and pictures are taken over.',
        'Share from any app: in the Android app, CookPal is in the share menu for links, recipe texts and photos.',
        'Import Instagram posts and reels by link: the caption becomes the recipe and the photo its picture. CookPal reads copied recipe text too.',
        'In the Android app you can browse recipe sites inside the app and import what you are looking at.',
        'Digitize recipes from your cookbooks: photograph a cookbook page, CookPal reads it and you check it before saving. A recipe may span several photos.',
        'Write your own recipes, for example the family recipes that only live in your head. Sort them into collections and find them again with search.',
      ],
    },
    {
      id: 'plan',
      shots: ['week-suggestion', 'weekplan'],
      eyebrow: 'Plan',
      title: 'From recipe book to week plan',
      body: 'Decide what is cooked on which day, or let CookPal suggest a week.',
      points: [
        'The week plan arranges recipes by day and meal. Meals without a recipe and leftovers can be planned too.',
        '"Plan my week" creates a draft from your own recipes: how many people eat, which days you are away, how often each meal happens, quick or elaborate. You adjust the draft before taking it.',
        'You set the diet (vegan, vegetarian, with meat), calories per day and a nutrition style.',
        'Ingredients to use up come first, ingredients you never want are left out.',
        'You decide after how many weeks a recipe comes round again and whether leftovers are eaten the next day.',
        '"What should I cook?" suggests recipes that fit what you have at home.',
      ],
    },
    {
      id: 'shop',
      shots: ['shopping-list'],
      eyebrow: 'Shop',
      title: 'The shopping list writes itself',
      body: 'A whole week or a single recipe becomes a list you tick off in the shop.',
      points: [
        'The list is sorted by supermarket aisle, with icons.',
        'You can keep several lists.',
        'Add a whole week or one recipe with the servings you need. Items you usually have at home are left out.',
        'In the shop the list works offline and syncs later. Everybody in the household sees changes live.',
        'Or hand the list to the Bring! app instead.',
      ],
    },
    {
      id: 'cook',
      shots: ['guided-cooking'],
      eyebrow: 'Cook',
      title: 'Cook step by step',
      body: 'The guided view always shows the step you are on.',
      points: [
        'Each step shows the ingredients it needs, which you can tick off.',
        'Timers start right from the steps.',
        'Servings are scaled to the number of people you cook for.',
        'The screen stays on, even with flour on your fingers.',
        'Sticky hands? Just say “Hey cookbook, next”. In the Android app, CookPal turns the page when you ask, starts the timer and reads the step out to you again.',
      ],
    },
    {
      id: 'together',
      shots: ['household'],
      eyebrow: 'Together',
      title: 'The family recipe book',
      body: 'A household shares one recipe book, plus the week plan and shopping list. Family recipes do not end up in five different collections.',
      points: [
        'People join the household with an invite link.',
        'Everybody sees the same recipe book, the same week plan and the same shopping list.',
        'Share single recipes by link. Whoever opens it reads the recipe without an account and can take it into their own cookbook.',
      ],
    },
    {
      id: 'nutrition',
      shots: ['nutrition'],
      eyebrow: 'Nutrition',
      title: 'Calories and nutrients per serving',
      body: 'CookPal estimates calories and nutrients from the ingredients of your recipe.',
      points: [
        'They are based on the German Federal Food Code (Bundeslebensmittelschlüssel, BLS) of the Max Rubner-Institut.',
        'In the week plan you can set calories per day and a nutrition style: balanced, low carb, low fat or high protein.',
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
    'ingredient-scan': 'CookPal: Ingredients recognised in a photo of the fridge',
  },
  platforms: {
    title: 'On phone, tablet and desktop',
    android: {
      title: 'Android app',
      body: 'On Google Play, or as an APK straight from GitHub.',
    },
    web: {
      title: 'Web app',
      body: 'Runs in the browser and can be installed on Android, iPhone, iPad and desktop. On the iPhone use "Add to Home Screen".',
    },
    offline: {
      title: 'Works offline too',
      body: 'Recipes, week plan and shopping list can be read offline.',
    },
    webApp: 'Open web app',
  },
  tools: {
    lead: 'Calculate pizza and bread dough, convert yeast and oven temperatures, plan food for a party, get coffee and tea just right, and see what is in season. Free in your browser, no account needed.',
  },
  ways: {
    title: 'Two ways to use CookPal',
    hosted: {
      title: `Use ${hostedSite}`,
      body: 'Create an account and start your recipe book. Signup is open and free.',
      cta: 'Get started for free',
    },
    selfHosted: {
      title: 'Host it yourself',
      body: 'CookPal runs with Docker Compose on your own server. Your recipe book and your data stay with you.',
      guide: 'Read the guide',
    },
  },
  faq: {
    title: 'Frequently asked questions',
    items: [
      {
        question: 'Is CookPal free?',
        answer:
          `Yes. Signup on ${hostedSite} is open and free. If you host CookPal yourself, only your server costs anything.`,
      },
      {
        question: "Can CookPal suggest recipes from what's in my fridge?",
        answer:
          `Yes, on ${hostedSite}: take a photo of your fridge or pantry, and CookPal suggests recipes from your collection that go with what you have.`,
      },
      {
        question: 'Which sites can I import recipes from?',
        answer:
          'Many recipe sites that publish their recipes with structured data. Paste the link and try it. If a link does not work, you can enter the recipe yourself.',
      },
      {
        question: 'Can I import recipes from Instagram?',
        answer:
          'Yes. Share the post or reel from the Instagram app to CookPal, or paste its link. If the recipe is in the caption, it opens as a draft you check before saving. If the post only points to a recipe elsewhere, CookPal offers to import that link.',
      },
      {
        question: 'How do I share recipes from other apps?',
        answer:
          'In the Android app, tap Share in Chrome, Instagram or any other app and pick CookPal. This works for links, texts and photos. Installed on Android, the web app takes links and texts as well. Everywhere else, copy the link or text and paste it into the import.',
      },
      {
        question: 'Is there an iPhone app?',
        answer:
          'Not in the App Store. The web app runs in the browser though, and on the iPhone you can install it like an app with "Add to Home Screen". For Android there is an app on Google Play.',
      },
      {
        question: 'Can I control CookPal with my voice while I cook?',
        answer:
          'Yes, in the Android app. Say “Hey cookbook” to get its attention, then “next”, “go back”, “read aloud” or “start timer”. The app downloads a voice pack the first time, and after that it works without internet too. Whatever is said in your kitchen stays on your phone.',
      },
      {
        question: 'Does CookPal work offline?',
        answer:
          'You can read recipes, the week plan and the shopping list without a connection. In the shop you can tick off the shopping list offline, and it syncs once you have reception again.',
      },
      {
        question: 'Can I plan with my family?',
        answer:
          'Yes. A household shares one recipe book, week plan and shopping list. New members join with an invite link.',
      },
      {
        question: 'How accurate are the nutrition values?',
        answer:
          'They are estimates, calculated from the ingredients of your recipe based on the German Federal Food Code (BLS) of the Max Rubner-Institut. How close they come to reality also depends on how exact the ingredient amounts are.',
      },
      {
        question: 'Can I host CookPal myself?',
        answer: 'Yes, with Docker Compose on your own server.',
        link: { label: 'Read the self-hosting guide', href: pagePaths.selfHosting.en },
      },
      {
        question: 'What happens to my data?',
        answer:
          'Your recipes stay in your account, and only you see them until you share them with your household or pass one on by link. If you want to keep everything at home, host CookPal yourself.',
      },
    ],
  },
  closing: {
    title: 'Start your recipe book today',
    body: 'Create an account and save your first recipes, or run CookPal on your own server.',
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
    lead: `Les recettes que tu adores trouvées sur le web, les fiches de ta grand-mère et les classiques de famille qui n’existent que dans la tête de quelqu’un : CookPal les garde toutes au même endroit. La version moderne de la vieille boîte à recettes, avec plan de la semaine et liste de courses intégrés. Gratuit sur ${hostedSite} ou sur ton propre serveur.`,
    selfHostingLink: 'Tu préfères l’héberger toi-même ?',
    facts: ['Gratuit', 'Android et web', wording.fr.selfHostable],
  },
  features: [
    {
      id: 'use-up',
      shots: ['ingredient-scan'],
      eyebrow: 'Inspiration',
      title: 'Cuisine avec ce que tu as',
      body: 'Le frigo ouvert, aucune idée de quoi faire ? Prends une photo, et CookPal te propose des recettes de ta propre collection qui vont avec.',
      points: [
        'Photographie ton frigo, tes placards ou ce qui traîne sur le plan de travail.',
        'CookPal repère tes ingrédients et trouve les recettes qui vont avec.',
        'Moins de gaspillage, et le dîner est trouvé.',
        'Une suggestion te plaît ? Ajoute-la à ton plan de la semaine en un geste.',
      ],
    },
    {
      id: 'collect',
      shots: ['recipe-import', 'recipe-scan'],
      eyebrow: 'Rassembler',
      title: 'Toutes les recettes que tu aimes',
      body: 'Garde les recettes de ton blog préféré, de tes livres de cuisine et de ta famille avant qu’elles se perdent. Bouts de papier, favoris et souvenirs deviennent ton propre livre de recettes.',
      points: [
        'Importe des recettes du web en collant un lien : ingrédients, étapes et photos sont repris.',
        'Partage depuis n’importe quelle app : dans l’app Android, CookPal apparaît dans le menu de partage pour les liens, les textes de recettes et les photos.',
        'Importe des publications et des reels Instagram par lien : la légende devient la recette et la photo son image. CookPal lit aussi le texte d’une recette copiée.',
        'Dans l’app Android, tu peux parcourir les sites de recettes directement dans l’app et importer ce que tu regardes.',
        'Numérise les recettes de tes livres de cuisine : photographie une page, CookPal la lit et tu vérifies avant d’enregistrer. Une recette peut tenir sur plusieurs photos.',
        'Écris tes propres recettes, par exemple celles de la famille qui n’existent que dans ta tête. Range-les dans des collections et retrouve-les avec la recherche.',
      ],
    },
    {
      id: 'plan',
      shots: ['week-suggestion', 'weekplan'],
      eyebrow: 'Planifier',
      title: 'Du livre de recettes au plan de la semaine',
      body: 'Décide ce que tu cuisines chaque jour, ou laisse CookPal te proposer une semaine.',
      points: [
        'Le plan de la semaine range les recettes par jour et par repas. Les repas sans recette et les restes se planifient aussi.',
        '« Planifier ma semaine » prépare un brouillon à partir de tes propres recettes : combien de personnes mangent, les jours où tu n’es pas là, la fréquence de chaque repas, rapide ou élaboré. Tu ajustes le brouillon avant de le garder.',
        'Tu choisis le régime (végane, végétarien, avec viande), les calories par jour et un style alimentaire.',
        'Les ingrédients à finir passent en premier, ceux dont tu ne veux jamais sont exclus.',
        'Tu décides après combien de semaines une recette peut revenir et si les restes se mangent le lendemain.',
        '« Qu’est-ce que je cuisine ? » propose des recettes qui vont avec ce que tu as à la maison.',
      ],
    },
    {
      id: 'shop',
      shots: ['shopping-list'],
      eyebrow: 'Faire les courses',
      title: 'La liste de courses s’écrit toute seule',
      body: 'Une semaine entière ou une seule recette devient une liste que tu coches au magasin.',
      points: [
        'La liste est triée par rayon du supermarché, avec des icônes.',
        'Tu peux avoir plusieurs listes.',
        'Ajoute une semaine entière ou une recette, avec le nombre de portions qu’il te faut. Ce que tu as d’habitude à la maison est laissé de côté.',
        'Au magasin, la liste marche hors ligne et se synchronise ensuite. Tout le foyer voit les changements en direct.',
        'Ou envoie plutôt la liste vers l’app Bring!.',
      ],
    },
    {
      id: 'cook',
      shots: ['guided-cooking'],
      eyebrow: 'Cuisiner',
      title: 'Cuisine pas à pas',
      body: 'Le mode guidé affiche toujours l’étape où tu en es.',
      points: [
        'Chaque étape montre les ingrédients dont elle a besoin, que tu peux cocher.',
        'Les minuteurs se lancent directement depuis les étapes.',
        'Les quantités s’adaptent au nombre de personnes pour qui tu cuisines.',
        'L’écran reste allumé, même avec de la farine plein les doigts.',
        'Les doigts qui collent ? Un simple « Dis chef, suivant » suffit. Dans l’app Android, CookPal passe à l’étape d’après, lance le minuteur et te relit l’étape à voix haute.',
      ],
    },
    {
      id: 'together',
      shots: ['household'],
      eyebrow: 'Ensemble',
      title: 'Le livre de recettes de la famille',
      body: 'Un foyer partage un livre de recettes, plus le plan de la semaine et la liste de courses. Les recettes de famille ne finissent plus dans cinq collections différentes.',
      points: [
        'On rejoint le foyer avec un lien d’invitation.',
        'Tout le monde voit le même livre de recettes, le même plan de la semaine et la même liste de courses.',
        'Partage une recette par lien. La personne qui l’ouvre lit la recette sans compte et peut l’ajouter à son propre livre.',
      ],
    },
    {
      id: 'nutrition',
      shots: ['nutrition'],
      eyebrow: 'Nutrition',
      title: 'Calories et nutriments par portion',
      body: 'CookPal estime les calories et les nutriments à partir des ingrédients de ta recette.',
      points: [
        'Les valeurs reposent sur la table allemande de composition des aliments (Bundeslebensmittelschlüssel, BLS) du Max Rubner-Institut.',
        'Dans la planification, tu peux fixer les calories par jour et un style alimentaire : équilibré, pauvre en glucides, pauvre en graisses ou riche en protéines.',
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
    'ingredient-scan': 'CookPal : ingrédients reconnus sur une photo du frigo',
  },
  platforms: {
    title: 'Sur téléphone, tablette et ordinateur',
    android: {
      title: 'App Android',
      body: 'Sur Google Play, ou en APK directement depuis GitHub.',
    },
    web: {
      title: 'App web',
      body: 'Marche dans le navigateur et s’installe sur Android, iPhone, iPad et ordinateur. Sur iPhone, utilise « Sur l’écran d’accueil ».',
    },
    offline: {
      title: 'Marche aussi hors ligne',
      body: 'Recettes, plan de la semaine et liste de courses se consultent hors ligne.',
    },
    webApp: 'Ouvrir l’app web',
  },
  tools: {
    lead: 'Calcule ta pâte à pizza et ta pâte à pain, convertis levures et températures de four, prévois les quantités pour une fête, réussis ton café et ton thé, et regarde ce qui est de saison. Gratuit dans ton navigateur, sans compte.',
  },
  ways: {
    title: 'Deux façons d’utiliser CookPal',
    hosted: {
      title: `Utiliser ${hostedSite}`,
      body: 'Crée un compte et commence ton livre de recettes. L’inscription est ouverte et gratuite.',
      cta: 'Commencer gratuitement',
    },
    selfHosted: {
      title: 'L’héberger toi-même',
      body: 'CookPal tourne avec Docker Compose sur ton propre serveur. Ton livre de recettes et tes données restent chez toi.',
      guide: 'Lire le guide',
    },
  },
  faq: {
    title: 'Questions fréquentes',
    items: [
      {
        question: 'CookPal est-il gratuit ?',
        answer:
          `Oui. L’inscription sur ${hostedSite} est ouverte et gratuite. Si tu héberges CookPal toi-même, seul ton serveur te coûte quelque chose.`,
      },
      {
        question: 'CookPal peut-il proposer des recettes avec ce qu’il y a dans mon frigo ?',
        answer:
          `Oui, sur ${hostedSite} : prends en photo ton frigo ou tes placards, et CookPal te propose des recettes de ta collection qui vont avec ce que tu as.`,
      },
      {
        question: 'Depuis quels sites puis-je importer des recettes ?',
        answer:
          'Beaucoup de sites de recettes qui publient leurs recettes avec des données structurées. Colle le lien et essaie. Si un lien ne marche pas, tu peux saisir la recette toi-même.',
      },
      {
        question: 'Puis-je importer des recettes depuis Instagram ?',
        answer:
          'Oui. Partage la publication ou le reel depuis l’app Instagram vers CookPal, ou colle son lien. Si la recette est dans la légende, elle s’ouvre en brouillon que tu vérifies avant d’enregistrer. Si la publication renvoie seulement vers une recette ailleurs, CookPal propose d’importer ce lien.',
      },
      {
        question: 'Comment partager des recettes depuis d’autres apps ?',
        answer:
          'Dans l’app Android, touche Partager dans Chrome, Instagram ou n’importe quelle autre app et choisis CookPal. Ça marche pour les liens, les textes et les photos. Installée sur Android, l’app web accepte aussi les liens et les textes. Partout ailleurs, copie le lien ou le texte et colle-le dans l’import.',
      },
      {
        question: 'Y a-t-il une app iPhone ?',
        answer:
          'Pas dans l’App Store. L’app web marche cependant dans le navigateur, et sur iPhone tu peux l’installer comme une app avec « Sur l’écran d’accueil ». Pour Android, il y a une app sur Google Play.',
      },
      {
        question: 'Est-ce que je peux piloter CookPal à la voix pendant que je cuisine ?',
        answer:
          'Oui, dans l’app Android. « Dis chef », et CookPal t’écoute : tu continues avec « suivant », « retour », « lire » ou « lancer le minuteur ». La première fois, l’app télécharge un pack vocal, ensuite ça marche aussi sans Internet. Et ce qui se dit dans ta cuisine reste sur ton téléphone.',
      },
      {
        question: 'CookPal marche-t-il hors ligne ?',
        answer:
          'Tu peux lire les recettes, le plan de la semaine et la liste de courses sans connexion. Au magasin, tu coches ta liste hors ligne, et elle se synchronise dès que tu as de nouveau du réseau.',
      },
      {
        question: 'Puis-je planifier avec ma famille ?',
        answer:
          'Oui. Un foyer partage un livre de recettes, un plan de la semaine et une liste de courses. Les nouveaux membres rejoignent le foyer avec un lien d’invitation.',
      },
      {
        question: 'Les valeurs nutritionnelles sont-elles précises ?',
        answer:
          'Ce sont des estimations, calculées à partir des ingrédients de ta recette d’après la table allemande de composition des aliments (BLS) du Max Rubner-Institut. Leur justesse dépend aussi de la précision des quantités d’ingrédients.',
      },
      {
        question: 'Puis-je héberger CookPal moi-même ?',
        answer: 'Oui, avec Docker Compose sur ton propre serveur.',
        link: { label: 'Lire le guide d’auto-hébergement', href: pagePaths.selfHosting.fr },
      },
      {
        question: 'Que deviennent mes données ?',
        answer:
          'Tes recettes restent dans ton compte, et personne d’autre ne les voit tant que tu ne les partages pas avec ton foyer ou que tu n’en transmets pas une par lien. Si tu veux tout garder chez toi, héberge CookPal toi-même.',
      },
    ],
  },
  closing: {
    title: 'Commence ton livre de recettes dès aujourd’hui',
    body: 'Crée un compte et enregistre tes premières recettes, ou fais tourner CookPal sur ton propre serveur.',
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
