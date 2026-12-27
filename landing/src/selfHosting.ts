import { links } from './site';
import type { Lang } from './languages';

// Backticks in text render as inline code.
export type Block =
  | { type: 'p'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'code'; code: string }
  | { type: 'table'; head: [string, string]; rows: [string, string][] }
  | { type: 'link'; label: string; href: string };

export interface Section {
  id: string;
  title: string;
  blocks: Block[];
}

export interface SelfHostingContent {
  title: string;
  description: string;
  eyebrow: string;
  h1: string;
  lead: string;
  sections: Section[];
}

const installCode = `git clone ${links.github}\ncd opencookbook/compose`;
const startCode = 'docker compose up -d';
const updateCode = 'docker compose pull && docker compose up -d';

const de: SelfHostingContent = {
  title: 'Rezeptverwaltung selbst hosten mit Docker Compose | CookPal',
  description:
    'So hostest du CookPal selbst: Installation mit Docker Compose, die wichtigsten Einstellungen, die rechtlichen Texte, Updates und Backups.',
  eyebrow: 'Selbst hosten',
  h1: 'CookPal selbst hosten',
  lead: 'CookPal läuft mit Docker Compose auf deinem eigenen Server. Deine Rezepte, dein Wochenplan und deine Einkaufslisten bleiben bei dir.',
  sections: [
    {
      id: 'requirements',
      title: 'Was du brauchst',
      blocks: [
        {
          type: 'list',
          items: [
            'Einen Server oder Rechner mit Docker und Docker Compose.',
            'Für den öffentlichen Betrieb eine Domain und einen Reverse Proxy mit HTTPS. Er muss `X-Forwarded-For` setzen, damit CookPal Anmeldeversuche pro Besucher zählt; Traefik, Caddy und Nginx Proxy Manager tun das von selbst.',
            'Optional einen SMTP-Zugang, damit Mails verschickt werden können. Ohne ihn läuft CookPal auch, siehe Erster Start.',
          ],
        },
        {
          type: 'p',
          text: 'Docker Compose startet fünf Container: den Proxy, das Web-Frontend, den API-Server, PostgreSQL und einen Dienst für den Rezeptimport.',
        },
      ],
    },
    {
      id: 'install',
      title: 'Installation',
      blocks: [
        { type: 'p', text: '1. Lade das Projekt herunter und wechsle in den Ordner `compose`.' },
        { type: 'code', code: installCode },
        {
          type: 'p',
          text: '2. Passe die Datei `.env` an. Ändere mindestens `DB_PASSWORD` und setze `INSTANCE_URL` auf die öffentliche Adresse ohne `/app` (z. B. `https://kochbuch.example.com` oder `http://<Server>:3009`). Die wichtigsten Einstellungen stehen im Abschnitt „Wichtige Einstellungen“.',
        },
        { type: 'p', text: '3. Starte CookPal.' },
        { type: 'code', code: startCode },
        {
          type: 'p',
          text: 'Die App ist danach auf dem Port erreichbar, den `httpPort` festlegt (Standard 3009). Stelle für den öffentlichen Betrieb einen Reverse Proxy mit HTTPS davor.',
        },
        { type: 'link', label: 'Ordner compose auf GitHub', href: links.githubCompose },
      ],
    },
    {
      id: 'first-start',
      title: 'Erster Start',
      blocks: [
        {
          type: 'p',
          text: 'Öffne direkt nach dem Start `https://<deine Domain>/admin`, ohne Domain `http://<Server>:3009/admin`. Wer zuerst dort ist, wird Administrator, also tu das sofort. Bis dahin bleibt die App geschlossen. Die Administration ist nur auf Englisch.',
        },
        {
          type: 'list',
          items: [
            'Lege das Administrator-Konto an.',
            'Prüfe die Übersicht unter „Instance“: Sie zeigt deine Konfiguration und ob Mailserver, Rezeptimport und Fotoerkennung funktionieren.',
            'Wähle die Registrierung: „Open“ (jeder kann sich registrieren) oder „Invitation only“ (nur mit Einladung).',
            'Lade Leute unter „Invitations“ ein: Du erzeugst einen Link und gibst ihn weiter. Ein Link gilt einmal und läuft nach 1, 7 oder 30 Tagen ab. Wer ihn öffnet, wählt E-Mail-Adresse und Passwort.',
          ],
        },
        {
          type: 'p',
          text: 'Mail ist optional. Mails brauchen `SMTP_*` und `INSTANCE_URL`. Ohne sie bleiben offene Registrierungen gesperrt, bis ein Administrator sie unter „Users“ in der Administration aktiviert. Einladungs- und Passwort-Links werden nicht verschickt, sondern in der Administration angezeigt, damit du sie weitergeben kannst.',
        },
      ],
    },
    {
      id: 'settings',
      title: 'Wichtige Einstellungen',
      blocks: [
        {
          type: 'table',
          head: ['Einstellung', 'Bedeutung'],
          rows: [
            ['tag', 'Die Version, die gestartet wird.'],
            ['httpPort', 'Der Port, auf dem die App erreichbar ist (Standard 3009).'],
            ['DB_PASSWORD', 'Das Passwort der Datenbank. Ändere es.'],
            [
              'INSTANCE_URL',
              'Die öffentliche Adresse ohne `/app`. Immer setzen: Einladungs- und Passwort-Links, jede Mail und geteilte Rezepte nutzen sie, und ohne sie werden keine Mails verschickt.',
            ],
            ['SMTP_*, MAIL_FROM', 'Optional: Zugangsdaten und Absender für Mails. Zusammen mit `INSTANCE_URL` nötig, sonst verschickt CookPal keine Mails.'],
            [
              'LANDING_ENABLED',
              'Zeigt diese Projektseite unter `/`. Standardmäßig aus, dann öffnet `/` die App.',
            ],
            [
              'TOOLS_PUBLIC',
              'Macht die Küchenhelfer auch ohne Konto nutzbar (Standard `false`).',
            ],
            [
              'LEGAL_DIR',
              'Ordner mit den rechtlichen Texten, die in der App angezeigt werden (Standard `./legal`).',
            ],
            ['MAX_UPLOAD_SIZE_MB', 'Die größte Datenmenge pro Upload in Megabyte.'],
            [
              'BACKEND_MEMORY_LIMIT',
              'Wie viel Arbeitsspeicher das Backend höchstens nutzen darf (Standard `384m`, das ist auch das Minimum). Erhöhe den Wert, z. B. auf `1g`, wenn viele Leute CookPal gleichzeitig nutzen oder das Backend immer wieder neu startet.',
            ],
          ],
        },
        { type: 'link', label: 'Alle Einstellungen in der .env', href: links.envReference },
      ],
    },
    {
      id: 'legal',
      title: 'Rechtliche Texte',
      blocks: [
        {
          type: 'p',
          text: 'In `LEGAL_DIR` liegen drei Dateien: `terms.html`, `privacy.html` und `imprint.html`. Die App zeigt sie als Nutzungsbedingungen, Datenschutzerklärung und Impressum an.',
        },
        {
          type: 'p',
          text: 'Eine öffentlich erreichbare Instanz braucht diese Texte in der Regel. Was darin stehen muss, hängt von deinem Land und deinem Betrieb ab.',
        },
      ],
    },
    {
      id: 'android',
      title: 'Android-App mit eigenem Server',
      blocks: [
        {
          type: 'p',
          text: 'Die Android-App verbindet sich mit deinem Server, wenn du in den Anmeldeeinstellungen (Zahnrad-Symbol) die Serveradresse einträgst.',
        },
      ],
    },
    {
      id: 'updating',
      title: 'Updates',
      blocks: [
        {
          type: 'p',
          text: 'Aktualisiere immer alle Images gemeinsam, denn App und Server einer Version gehören zusammen. Setze bei Bedarf `tag` auf die neue Version, dann:',
        },
        { type: 'code', code: updateCode },
        {
          type: 'p',
          text: 'Ein Reverse Proxy muss die `Cache-Control`-Header des Frontends unverändert durchreichen, sonst zeigen Browser nach einem Update teils noch die alte Version.',
        },
      ],
    },
    {
      id: 'backups',
      title: 'Backups',
      blocks: [
        {
          type: 'p',
          text: 'Im Adminbereich unter `/admin` sicherst du unter „Backups“ die Datenbank samt Rezeptbildern, auf Wunsch mit Passwort verschlüsselt. Du kannst das Backup herunterladen oder CookPal täglich oder wöchentlich selbst sichern lassen und festlegen, wie viele automatische Backups bleiben.',
        },
        {
          type: 'p',
          text: 'Die Backups liegen auf dem Server in `BACKUP_DIR`. Kopiere sie regelmäßig auf ein anderes Gerät, damit sie auch einen Ausfall der Festplatte überstehen.',
        },
        {
          type: 'p',
          text: 'An derselben Stelle spielst du ein Backup wieder ein. Auf einem neuen Server geht das gleich bei der Einrichtung unter `/admin`: Wähle dort „Restore a backup instead“. Backups aus älteren CookPal-Versionen werden dabei auf den neuesten Stand gebracht. Stammt ein Backup aus einer neueren Version, aktualisiere zuerst den Server. Deine Einstellungen in `.env` und die Rechtstexte in `LEGAL_DIR` kopierst du selbst.',
        },
      ],
    },
  ],
};

const en: SelfHostingContent = {
  title: 'Self-hosted recipe manager with Docker Compose | CookPal',
  description:
    'How to host CookPal yourself: installation with Docker Compose, the important settings, the legal texts, updates and backups.',
  eyebrow: 'Self-hosting',
  h1: 'Host CookPal yourself',
  lead: 'CookPal runs with Docker Compose on your own server. Your recipes, your week plan and your shopping lists stay with you.',
  sections: [
    {
      id: 'requirements',
      title: 'What you need',
      blocks: [
        {
          type: 'list',
          items: [
            'A server or computer with Docker and Docker Compose.',
            'For public use, a domain and a reverse proxy with HTTPS. It has to set `X-Forwarded-For` so CookPal counts sign-in attempts per visitor; Traefik, Caddy and Nginx Proxy Manager do that out of the box.',
            'Optionally SMTP access, so mails can be sent. CookPal runs without it too, see First start.',
          ],
        },
        {
          type: 'p',
          text: 'Docker Compose starts five containers: the proxy, the web frontend, the API server, PostgreSQL and a recipe import service.',
        },
      ],
    },
    {
      id: 'install',
      title: 'Installation',
      blocks: [
        { type: 'p', text: '1. Download the project and change into the `compose` folder.' },
        { type: 'code', code: installCode },
        {
          type: 'p',
          text: '2. Edit the `.env` file. At the very least change `DB_PASSWORD` and set `INSTANCE_URL` to the public address without `/app` (e.g. `https://cookbook.example.com` or `http://<server>:3009`). The most important settings are in the section Important settings.',
        },
        { type: 'p', text: '3. Start CookPal.' },
        { type: 'code', code: startCode },
        {
          type: 'p',
          text: 'The app is then reachable on the port set by `httpPort` (default 3009). For public use, put a reverse proxy with HTTPS in front.',
        },
        { type: 'link', label: 'The compose folder on GitHub', href: links.githubCompose },
      ],
    },
    {
      id: 'first-start',
      title: 'First start',
      blocks: [
        {
          type: 'p',
          text: 'Right after the start, open `https://<your domain>/admin`, or `http://<server>:3009/admin` without a domain. Whoever gets there first becomes the administrator, so do it immediately. Until then the app stays closed. The admin panel is English only.',
        },
        {
          type: 'list',
          items: [
            'Create the administrator account.',
            'Check the overview under "Instance": it shows your configuration and whether the mail server, the recipe import and the photo recognition work.',
            'Choose the registration: "Open" (anyone can sign up) or "Invitation only".',
            'Invite people under "Invitations": create a link and hand it over. A link works once and expires after 1, 7 or 30 days. Whoever opens it picks an email address and a password.',
          ],
        },
        {
          type: 'p',
          text: 'Mail is optional and needs `SMTP_*` and `INSTANCE_URL`. Without them, open signups stay locked until an administrator activates them under "Users" in the admin panel. Invitation and password reset links are not mailed but shown in the admin panel, so you can hand them over.',
        },
      ],
    },
    {
      id: 'settings',
      title: 'Important settings',
      blocks: [
        {
          type: 'table',
          head: ['Setting', 'Meaning'],
          rows: [
            ['tag', 'The version that is started.'],
            ['httpPort', 'The port the app is reachable on (default 3009).'],
            ['DB_PASSWORD', 'The database password. Change it.'],
            [
              'INSTANCE_URL',
              'The public address without `/app`. Always set it: invitation and password reset links, every mail and shared recipes use it, and no mail is sent without it.',
            ],
            ['SMTP_*, MAIL_FROM', 'Optional: credentials and sender for mails. Needed together with `INSTANCE_URL`, otherwise CookPal sends no mail.'],
            [
              'LANDING_ENABLED',
              'Shows this project page at `/`. Off by default, then `/` opens the app.',
            ],
            [
              'TOOLS_PUBLIC',
              'Lets people use the kitchen tools without an account (default `false`).',
            ],
            [
              'LEGAL_DIR',
              'Folder with the legal texts shown in the app (default `./legal`).',
            ],
            ['MAX_UPLOAD_SIZE_MB', 'The largest upload in megabytes.'],
            [
              'BACKEND_MEMORY_LIMIT',
              'The most memory the backend may use (default `384m`, which is also the minimum). Raise it, for example to `1g`, when many people use CookPal at once or the backend keeps restarting.',
            ],
          ],
        },
        { type: 'link', label: 'All settings in the .env', href: links.envReference },
      ],
    },
    {
      id: 'legal',
      title: 'Legal texts',
      blocks: [
        {
          type: 'p',
          text: '`LEGAL_DIR` holds three files: `terms.html`, `privacy.html` and `imprint.html`. The app shows them as terms, privacy policy and imprint.',
        },
        {
          type: 'p',
          text: 'A publicly reachable instance usually needs these texts. What they have to say depends on your country and how you run it.',
        },
      ],
    },
    {
      id: 'android',
      title: 'The Android app with your own server',
      blocks: [
        {
          type: 'p',
          text: 'The Android app connects to your server once you enter its address as the server address in the login settings (the cog icon).',
        },
      ],
    },
    {
      id: 'updating',
      title: 'Updating',
      blocks: [
        {
          type: 'p',
          text: 'Always update all images together, because app and server of one release belong together. Set `tag` to the new version if needed, then:',
        },
        { type: 'code', code: updateCode },
        {
          type: 'p',
          text: 'A reverse proxy must pass the frontend\'s `Cache-Control` headers through unchanged, or browsers may keep showing the old version after an update.',
        },
      ],
    },
    {
      id: 'backups',
      title: 'Backups',
      blocks: [
        {
          type: 'p',
          text: 'Under Backups, the admin panel at `/admin` backs up the database together with the recipe images, encrypted with a password if you like. Download the backup, or let CookPal take one every day or every week and choose how many automatic backups to keep.',
        },
        {
          type: 'p',
          text: 'Backups are stored on the server in `BACKUP_DIR`. Copy them to another device regularly, so they survive a broken disk as well.',
        },
        {
          type: 'p',
          text: 'You restore a backup in the same place. On a new server you can do it right during the setup at `/admin`: choose “Restore a backup instead”. Backups from older CookPal versions are brought up to date along the way. If a backup comes from a newer version, update the server first. Copy your settings in `.env` and the legal texts in `LEGAL_DIR` yourself.',
        },
      ],
    },
  ],
};

const fr: SelfHostingContent = {
  title: 'Gestionnaire de recettes auto-hébergé avec Docker Compose | CookPal',
  description:
    'Comment héberger CookPal toi-même : installation avec Docker Compose, les réglages importants, les textes légaux, les mises à jour et les sauvegardes.',
  eyebrow: 'Auto-hébergement',
  h1: 'Héberge CookPal toi-même',
  lead: 'CookPal tourne avec Docker Compose sur ton propre serveur. Tes recettes, ton plan de la semaine et tes listes de courses restent chez toi.',
  sections: [
    {
      id: 'requirements',
      title: 'Ce qu’il te faut',
      blocks: [
        {
          type: 'list',
          items: [
            'Un serveur ou un ordinateur avec Docker et Docker Compose.',
            'Pour un usage public, un nom de domaine et un reverse proxy avec HTTPS. Il doit renseigner `X-Forwarded-For` pour que CookPal compte les tentatives de connexion par visiteur ; Traefik, Caddy et Nginx Proxy Manager le font d’office.',
            'Si tu veux, un accès SMTP pour envoyer des e-mails. CookPal marche aussi sans, voir Premier démarrage.',
          ],
        },
        {
          type: 'p',
          text: 'Docker Compose lance cinq conteneurs : le proxy, le frontend web, le serveur d’API, PostgreSQL et un service d’import de recettes.',
        },
      ],
    },
    {
      id: 'install',
      title: 'Installation',
      blocks: [
        { type: 'p', text: '1. Télécharge le projet et va dans le dossier `compose`.' },
        { type: 'code', code: installCode },
        {
          type: 'p',
          text: '2. Modifie le fichier `.env`. Change au minimum `DB_PASSWORD` et mets dans `INSTANCE_URL` l’adresse publique sans `/app` (p. ex. `https://cookbook.example.com` ou `http://<server>:3009`). Les réglages principaux sont dans la section Réglages importants.',
        },
        { type: 'p', text: '3. Démarre CookPal.' },
        { type: 'code', code: startCode },
        {
          type: 'p',
          text: 'L’app est ensuite joignable sur le port défini par `httpPort` (3009 par défaut). Pour un usage public, place devant un reverse proxy avec HTTPS.',
        },
        { type: 'link', label: 'Le dossier compose sur GitHub', href: links.githubCompose },
      ],
    },
    {
      id: 'first-start',
      title: 'Premier démarrage',
      blocks: [
        {
          type: 'p',
          text: 'Juste après le démarrage, ouvre `https://<your domain>/admin`, ou `http://<server>:3009/admin` sans nom de domaine. La première personne qui arrive là devient administrateur, alors fais-le tout de suite. D’ici là, l’app reste fermée. Le panneau d’administration n’existe qu’en anglais.',
        },
        {
          type: 'list',
          items: [
            'Crée le compte administrateur.',
            'Regarde l’aperçu sous « Instance » : il montre ta configuration et si le serveur mail, l’import de recettes et la reconnaissance des photos marchent.',
            'Choisis le mode d’inscription : « Open » (tout le monde peut s’inscrire) ou « Invitation only ».',
            'Invite des gens sous « Invitations » : crée un lien et transmets-le. Un lien sert une seule fois et expire après 1, 7 ou 30 jours. La personne qui l’ouvre choisit une adresse e-mail et un mot de passe.',
          ],
        },
        {
          type: 'p',
          text: 'Les e-mails sont facultatifs et demandent `SMTP_*` et `INSTANCE_URL`. Sans eux, les inscriptions ouvertes restent bloquées jusqu’à ce qu’un administrateur les active sous « Users » dans le panneau d’administration. Les liens d’invitation et de réinitialisation du mot de passe ne sont pas envoyés par e-mail mais affichés dans le panneau d’administration, pour que tu puisses les transmettre.',
        },
      ],
    },
    {
      id: 'settings',
      title: 'Réglages importants',
      blocks: [
        {
          type: 'table',
          head: ['Réglage', 'Signification'],
          rows: [
            ['tag', 'La version qui est lancée.'],
            ['httpPort', 'Le port sur lequel l’app est joignable (3009 par défaut).'],
            ['DB_PASSWORD', 'Le mot de passe de la base de données. Change-le.'],
            [
              'INSTANCE_URL',
              'L’adresse publique sans `/app`. Renseigne-la toujours : les liens d’invitation et de réinitialisation, tous les e-mails et les recettes partagées l’utilisent, et aucun e-mail ne part sans elle.',
            ],
            ['SMTP_*, MAIL_FROM', 'Facultatif : identifiants et expéditeur des e-mails. Nécessaires avec `INSTANCE_URL`, sinon CookPal n’envoie aucun e-mail.'],
            [
              'LANDING_ENABLED',
              'Affiche cette page de présentation sur `/`. Désactivé par défaut, `/` ouvre alors l’app.',
            ],
            [
              'TOOLS_PUBLIC',
              'Permet d’utiliser les outils de cuisine sans compte (`false` par défaut).',
            ],
            [
              'LEGAL_DIR',
              'Dossier avec les textes légaux affichés dans l’app (`./legal` par défaut).',
            ],
            ['MAX_UPLOAD_SIZE_MB', 'La taille maximale d’un envoi, en mégaoctets.'],
            [
              'BACKEND_MEMORY_LIMIT',
              'La mémoire vive maximale que le backend peut utiliser (`384m` par défaut, ce qui est aussi le minimum). Augmente-la, p. ex. à `1g`, si beaucoup de personnes utilisent CookPal en même temps ou si le backend redémarre sans cesse.',
            ],
          ],
        },
        { type: 'link', label: 'Tous les réglages du .env', href: links.envReference },
      ],
    },
    {
      id: 'legal',
      title: 'Textes légaux',
      blocks: [
        {
          type: 'p',
          text: '`LEGAL_DIR` contient trois fichiers : `terms.html`, `privacy.html` et `imprint.html`. L’app les affiche comme conditions d’utilisation, politique de confidentialité et mentions légales.',
        },
        {
          type: 'p',
          text: 'Une instance accessible publiquement a en général besoin de ces textes. Ce qu’ils doivent contenir dépend de ton pays et de la façon dont tu l’exploites.',
        },
      ],
    },
    {
      id: 'android',
      title: 'L’app Android avec ton propre serveur',
      blocks: [
        {
          type: 'p',
          text: 'L’app Android se connecte à ton serveur dès que tu saisis son adresse comme adresse du serveur dans les réglages de connexion (l’icône en forme de roue dentée).',
        },
      ],
    },
    {
      id: 'updating',
      title: 'Mises à jour',
      blocks: [
        {
          type: 'p',
          text: 'Mets toujours à jour toutes les images ensemble, car l’app et le serveur d’une même version vont ensemble. Si besoin, mets `tag` sur la nouvelle version, puis :',
        },
        { type: 'code', code: updateCode },
        {
          type: 'p',
          text: 'Un reverse proxy doit transmettre tels quels les en-têtes `Cache-Control` du frontend, sinon les navigateurs risquent d’afficher encore l’ancienne version après une mise à jour.',
        },
      ],
    },
    {
      id: 'backups',
      title: 'Sauvegardes',
      blocks: [
        {
          type: 'p',
          text: 'Dans la section Backups, le panneau d’administration sous `/admin` sauvegarde la base de données avec les images des recettes, chiffrées par un mot de passe si tu le souhaites. Télécharge la sauvegarde, ou laisse CookPal en faire une chaque jour ou chaque semaine et choisis combien de sauvegardes automatiques garder.',
        },
        {
          type: 'p',
          text: 'Les sauvegardes sont stockées sur le serveur dans `BACKUP_DIR`. Copie-les régulièrement sur un autre appareil pour qu’elles survivent aussi à une panne de disque.',
        },
        {
          type: 'p',
          text: 'Tu restaures une sauvegarde au même endroit. Sur un nouveau serveur, tu peux le faire dès l’installation, sur `/admin` : choisis « Restore a backup instead ». Les sauvegardes d’anciennes versions de CookPal sont mises à jour au passage. Si une sauvegarde vient d’une version plus récente, mets d’abord le serveur à jour. Copie toi-même tes réglages dans `.env` et les textes légaux dans `LEGAL_DIR`.',
        },
      ],
    },
  ],
};

const guides: Record<Lang, SelfHostingContent> = { en, de, fr };

export function getSelfHosting(lang: Lang): SelfHostingContent {
  return guides[lang];
}
