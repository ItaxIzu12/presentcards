// Several people write to one: "wir" and "du", in English "we". Templates of
// a single sender without any "ich" join in by themselves, see occasion-library.ts.
import { set, type TextSet } from "./occasion-texts";
import type { OccasionKind } from "./app/occasion-cards";
import { group } from "./wishes";

const newYear = group(
  "Herzlich",
  [
    "Ein gutes neues Jahr von uns",
    "Wir wünschen dir Gesundheit, freie Wochenenden und öfter mal einen Abend mit uns.",
  ],
  [
    "Auf dein neues Jahr",
    "Mehr von dem, was dir Freude macht. Beim Rest helfen wir, wenn du Bescheid sagst.",
  ],
  [
    "Ein neues Jahr, und wir sind dabei",
    "Danke für das letzte. Wir freuen uns auf alles, was du in den nächsten zwölf Monaten zu erzählen hast.",
  ],
);

const parents = group(
  "Herzlich",
  [
    "Danke, von uns allen für dich",
    "Für alles, was du getan hast, ohne ein Wort darüber zu verlieren. Wir haben mehr davon bemerkt, als du denkst.",
  ],
  [
    "Heute übernehmen wir",
    "Setz dich hin. Wir kochen, wir räumen auf, und wir streiten uns erst danach darüber, wer was gemacht hat.",
  ],
  [
    "Alles Liebe für dich, von uns",
    "Dein Rat ist uns wichtig, auch wenn wir ihn nicht immer gleich befolgen.",
  ],
);

const newYearEn = group(
  "Warm",
  [
    "Happy New Year from all of us",
    "We wish you good health, free weekends and more evenings with us.",
  ],
  [
    "To your new year",
    "More of what you enjoy. For everything else, you know where to find us.",
  ],
  [
    "A new year, and we're in it too",
    "Thank you for the last one. We can't wait to hear what you'll have to tell us in this one.",
  ],
);

const parentsEn = group(
  "Warm",
  [
    "Thank you, from all of us",
    "For everything you did without ever mentioning it. We noticed more than you think.",
  ],
  [
    "Today it's our turn",
    "Sit down. We're cooking and tidying up, and we'll only argue afterwards about who did what.",
  ],
  [
    "With all our love today",
    "We value your advice, even when it takes us a while to follow it.",
  ],
);

export const weTexts: Partial<Record<OccasionKind, TextSet>> = {
  holyeve: set(
    "Heiligabend",
    ["Alles Liebe von uns", "Von Herzen", "Bis ganz bald"],
    group(
      "Herzlich",
      [
        "Einen schönen Heiligabend von uns",
        "Wir hoffen, bei dir brennt ein Licht und es riecht nach etwas Gutem. Mach es dir gemütlich.",
      ],
      [
        "Wir denken heute Abend an dich",
        "Wir schicken dir eine Umarmung und freuen uns, bald von dir zu hören.",
      ],
      [
        "Für dich zum Heiligen Abend, von uns allen",
        "Ein Platz an unserem Tisch ist in Gedanken deiner. Hab einen friedlichen Abend.",
      ],
    ),
  ),
  christmas: set(
    "Weihnachten",
    ["Frohe Festtage", "Alles Liebe von uns", "Bis bald"],
    group(
      "Herzlich",
      [
        "Frohe Weihnachten von uns",
        "Wir hoffen, du hast ein paar Tage ohne Termine, etwas Gutes auf dem Teller und jemanden zum Lachen neben dir.",
      ],
      [
        "Unser Weihnachtsgruß für dich",
        "Wir denken gerade an dich und haben schon einen Teller mehr im Schrank. Komm bald vorbei, die Plätzchen halten nicht ewig.",
      ],
      [
        "Schöne Feiertage für dich",
        "Lass es ruhig angehen. Wir denken an dich und freuen uns auf das nächste Mal am selben Tisch.",
      ],
    ),
    group(
      "Kollegial",
      [
        "Frohe Weihnachten von uns aus dem Team",
        "Danke für ein Jahr, in dem wir gern mit dir gearbeitet haben. Der Rechner bleibt jetzt zu.",
      ],
      [
        "Genieß die freien Tage",
        "Wir kommen bis Januar ohne dich zurecht. Danach bitte nicht mehr.",
      ],
      [
        "Danke zum Jahresende von uns",
        "Auf dich war Verlass, auch wenn es eng wurde. Erhol dich gut.",
      ],
    ),
  ),
  silvester: {
    topics: [
      {
        name: "Silvester",
        groups: [
          group(
            "Herzlich",
            [
              "Guten Rutsch von uns",
              "Wir stoßen heute auch auf dich an. Schön, dass es dich in unserem Jahr gab.",
            ],
            [
              "Komm gut hinüber, wünschen wir",
              "Nimm mit, was gut war, und lass den Rest hier. Wir sehen uns auf der anderen Seite.",
            ],
            [
              "Auf dich, zum Jahresende",
              "Hab einen Abend mit Menschen, die du magst. Um zwölf denken wir an dich.",
            ],
          ),
        ],
      },
      {
        name: "Neues Jahr",
        groups: [
          newYear,
        ],
      },
    ],
    closings: ["Feier schön", "Alles Liebe von uns", "Auf ein gutes Jahr"],
  },
  newyear: set(
    "Neujahr",
    ["Auf ein gutes Jahr", "Alles Liebe von uns", "Bis bald"],
    newYear,
  ),
  marriage: set(
    "Hochzeit",
    ["Alles Liebe von uns", "Von Herzen", "Wir drücken dich"],
    group(
      "Herzlich",
      [
        "Alles Liebe zu deiner Hochzeit, von uns",
        "Heute ist euer Tag, und wir freuen uns besonders für dich. Genieß jede Minute davon.",
      ],
      [
        "Wir freuen uns für dich",
        "Du heiratest, und bei uns wird schon über die Musik diskutiert. Wir sehen uns auf der Tanzfläche.",
      ],
      [
        "Für dich, von uns allen",
        "Auf jemanden an deiner Seite, der zuhört, mitlacht und auch mal den Müll runterbringt.",
      ],
    ),
    group(
      "Kollegial",
      [
        "Glückwunsch zu deiner Hochzeit, aus dem Team",
        "Wir halten hier die Stellung. Mach dir um nichts Gedanken und bring uns ein Foto mit.",
      ],
      [
        "Heute hast du wirklich frei",
        "Wir rufen nicht an, wir schreiben nicht, wir finden die Datei schon. Hab einen wunderbaren Tag.",
      ],
      [
        "Alles Gute von uns zur Hochzeit",
        "Für dich und euren gemeinsamen Weg die besten Wünsche. Den Kuchen danach erwarten wir trotzdem.",
      ],
    ),
  ),
  wedding: set(
    "Hochzeitstag",
    ["Alles Liebe von uns", "Von Herzen", "Alles Gute"],
    group(
      "Herzlich",
      [
        "Alles Liebe zu deinem Hochzeitstag, von uns",
        "Ein weiteres gemeinsames Jahr, und wir freuen uns mit dir darüber.",
      ],
      [
        "Heute denken wir an dich und dein Ja",
        "Hoffentlich habt ihr heute einen Abend nur für euch. Wir passen gern auf alles andere auf.",
      ],
      [
        "Unser Gruß zum Hochzeitstag",
        "Lass dich heute ausführen. Falls daraus nichts wird, kommst du zu uns, wir haben immer etwas im Kühlschrank.",
      ],
    ),
  ),
  anniversary: set(
    "Jahrestag",
    ["Alles Liebe von uns", "Von Herzen", "Alles Gute"],
    group(
      "Herzlich",
      [
        "Alles Liebe zu deinem Jahrestag, von uns",
        "Wir freuen uns, dass du jemanden hast, mit dem auch der Alltag Spaß macht.",
      ],
      [
        "Heute ist dein und euer Tag",
        "Macht es euch schön. Wir stoßen aus der Ferne mit an.",
      ],
      [
        "Wir gratulieren dir",
        "Wieder ein Jahr zu zweit. Uns gefällt, wie gut es dir damit geht.",
      ],
    ),
  ),
  mothersday: set(
    "Muttertag",
    ["Wir haben dich lieb", "Von Herzen", "Deine Kinder"],
    parents,
  ),
  fathersday: set(
    "Vatertag",
    ["Wir haben dich lieb", "Von Herzen", "Deine Kinder"],
    parents,
  ),
  milestone: set(
    "Geschafft",
    ["Stolz auf dich", "Von Herzen", "Alles Liebe von uns"],
    group(
      "Herzlich",
      [
        "Du hast es geschafft, und wir freuen uns",
        "Feier das heute richtig. Das nächste Ziel läuft dir nicht weg, und wir auch nicht.",
      ],
      [
        "Wir sind stolz auf dich",
        "Dahinter steckt mehr Arbeit, als die meisten sehen. Ein bisschen was davon haben wir mitbekommen.",
      ],
      [
        "Unseren Glückwunsch",
        "Du hattest dir das vorgenommen, und jetzt ist es da. Erzähl uns alles, sobald du wieder Luft hast.",
      ],
    ),
  ),
  nameday: set(
    "Namenstag",
    ["Alles Liebe von uns", "Von Herzen", "Bis bald"],
    group(
      "Herzlich",
      [
        "Alles Liebe zum Namenstag von uns",
        "Dein Name steht heute im Kalender, und wir nehmen das gern als Anlass, dir zu schreiben.",
      ],
      [
        "Heute feiern wir deinen Namen mit",
        "Er passt zu dir. Hab einen schönen Tag, am besten mit Kuchen.",
      ],
      [
        "Wir denken zum Namenstag an dich",
        "Hoffentlich bringt dich heute jemand zum Lachen. Wenn nicht, ruf uns an.",
      ],
    ),
  ),
  custom: {
    topics: [
      {
        name: "Ein Gruß",
        groups: [
          group(
            "Ruhig",
            [
              "Wir denken an dich",
              "Wir wissen, welcher Tag heute ist. Du musst nicht antworten, wir wollten dir nur schreiben.",
            ],
            [
              "Ein Gruß von uns",
              "Heute sind wir in Gedanken bei dir. Wenn du reden möchtest, ruf einen von uns an, egal wen.",
            ],
            [
              "Du bist heute nicht allein",
              "Auch wenn wir gerade nicht neben dir sitzen.",
            ],
          ),
          group(
            "Fröhlich",
            [
              "Ein Tag zum Feiern, finden wir",
              "Wir haben uns das Datum gemerkt und freuen uns mit dir. Mach dir einen schönen Tag.",
            ],
            [
              "Heute stoßen wir auf dich an",
              "Heb uns ein Stück Kuchen auf. Oder besser zwei, wir sind mehrere.",
            ],
            [
              "Alles Gute für heute, von uns allen",
              "Auf einen Tag, an den du gern zurückdenkst.",
            ],
          ),
        ],
      },
      {
        name: "Dankeschön",
        groups: [
          group(
            "Persönlich",
            [
              "Wir danken dir",
              "Du hast dir Zeit für uns genommen, obwohl du selbst genug um die Ohren hattest. Das vergessen wir nicht.",
            ],
            [
              "Danke, von uns allen",
              "Mit deiner Hilfe war es nur noch halb so schwer. Beim nächsten Mal sind wir dran.",
            ],
            [
              "Das wollten wir dir noch sagen",
              "Ohne dich hätten wir es nicht so gut hinbekommen. Danke für deine Geduld mit uns.",
            ],
          ),
        ],
      },
      {
        name: "Gute Besserung",
        groups: [
          group(
            "Einfühlsam",
            [
              "Gute Besserung von uns",
              "Lass dir die Zeit, die dein Körper braucht. Um alles andere kümmern wir uns.",
            ],
            [
              "Wir drücken dir die Daumen",
              "Sag uns, was du brauchst: Einkauf, Suppe oder einfach Ruhe. Wir teilen uns auf.",
            ],
            [
              "Werd in Ruhe gesund",
              "Du fehlst uns, aber das ist kein Grund, dich zu beeilen.",
            ],
          ),
        ],
      },
      {
        name: "Beileid",
        groups: [
          group(
            "Einfühlsam",
            [
              "In stiller Anteilnahme, von uns allen",
              "Uns fehlen die richtigen Worte. Wir denken an dich und sind da, wenn du nicht allein sein möchtest.",
            ],
            [
              "Unser tiefes Mitgefühl",
              "Du musst nichts erklären und auf nichts antworten. Wenn du etwas brauchst, genügt ein Wort an einen von uns.",
            ],
            [
              "Wir sind für dich da",
              "Heute und auch später, wenn es um dich herum wieder stiller wird.",
            ],
          ),
        ],
      },
    ],
    closings: ["Von Herzen", "In Gedanken bei dir", "Alles Liebe von uns"],
  },
};

export const weTextsEn: Partial<Record<OccasionKind, TextSet>> = {
  holyeve: set(
    "Christmas Eve",
    ["With love from us all", "Warm wishes", "See you very soon"],
    group(
      "Warm",
      [
        "A lovely Christmas Eve from all of us",
        "We hope there's a candle burning at your place and nothing left on the list. We're thinking of you.",
      ],
      [
        "We're thinking of you tonight",
        "There's a seat for you at our table, at least in our thoughts. Have a peaceful evening.",
      ],
      [
        "From our table to yours",
        "Enjoy the quiet, or the noise, whichever you've got this year. We're sending you a hug.",
      ],
    ),
  ),
  christmas: set(
    "Christmas",
    ["Warm wishes", "With love from us all", "See you soon"],
    group(
      "Warm",
      [
        "Merry Christmas from all of us",
        "We hope the next few days are slow ones, with good food and someone to laugh with. Come and see us soon.",
      ],
      [
        "Our Christmas note to you",
        "We're thinking of you and hope you get some proper rest. There's always a chair for you here.",
      ],
      [
        "Happy holidays, from us to you",
        "Thank you for being part of our year. We look forward to seeing you in the next one.",
      ],
    ),
    group(
      "For colleagues",
      [
        "Season's greetings from the team",
        "We've enjoyed working with you this year. Now close the laptop and leave it closed.",
      ],
      [
        "Enjoy your time off",
        "We'll manage without you until January. After that, please come back.",
      ],
      [
        "Thank you for this year",
        "We could count on you, even when things got tight. Have a good rest.",
      ],
    ),
  ),
  silvester: {
    topics: [
      {
        name: "New Year's Eve",
        groups: [
          group(
            "Warm",
            [
              "Here's to tonight, from all of us",
              "We're raising a glass to you too. It was good to have you in our year.",
            ],
            [
              "See you next year",
              "Take the good parts with you and leave the rest behind. We'll be thinking of you at midnight.",
            ],
            [
              "To you, as the year ends",
              "We hope you're spending it with people you like. Save some energy for us in January.",
            ],
          ),
        ],
      },
      {
        name: "The new year",
        groups: [
          newYearEn,
        ],
      },
    ],
    closings: ["Have a great night", "With love from us all", "To a good year"],
  },
  newyear: set(
    "New Year",
    ["To a good year", "With love from us all", "See you soon"],
    newYearEn,
  ),
  marriage: set(
    "Wedding",
    ["With all our love", "Warm wishes", "Love from us all"],
    group(
      "Warm",
      [
        "We're so happy for you",
        "The planning is over, so enjoy every minute. We'll see you on the dance floor.",
      ],
      [
        "On your wedding day, from all of us",
        "To someone at your side who listens, laughs along and takes the bins out now and then.",
      ],
      [
        "With all our love on your big day",
        "If it gets a bit much, come and find us. We'll have cake.",
      ],
    ),
  ),
  wedding: set(
    "Wedding anniversary",
    ["Love from us all", "Warm wishes", "All the best"],
    group(
      "Warm",
      [
        "Happy wedding anniversary from us",
        "Another year, and we're still just as happy for you.",
      ],
      [
        "Thinking of you on your anniversary",
        "We hope there's a lovely evening ahead, with nobody asking for anything.",
      ],
      [
        "To many more years",
        "We're glad you have each other. Have a wonderful day.",
      ],
    ),
  ),
  anniversary: set(
    "Anniversary",
    ["Love from us all", "Warm wishes", "All the best"],
    group(
      "Warm",
      [
        "Happy anniversary from all of us",
        "We're glad you have someone who makes everyday life better.",
      ],
      [
        "A toast to your day",
        "We're joining in from a distance. Have a lovely time together.",
      ],
      [
        "Congratulations from us",
        "One more year, and it suits you well.",
      ],
    ),
  ),
  mothersday: set(
    "Mother's Day",
    ["We love you", "With love from us all", "Your children"],
    parentsEn,
  ),
  fathersday: set(
    "Father's Day",
    ["We love you", "With love from us all", "Your children"],
    parentsEn,
  ),
  milestone: set(
    "Milestone",
    ["Proud of you", "With love from us all", "Onwards"],
    group(
      "Warm",
      [
        "You did it, and we're so pleased",
        "Celebrate properly tonight. The next goal can wait, and so can we.",
      ],
      [
        "We're proud of you",
        "There's more work behind this than most people will ever see.",
      ],
      [
        "Congratulations from all of us",
        "You set your mind on it, and here it is. Tell us everything once you've caught your breath.",
      ],
    ),
  ),
  nameday: set(
    "Name day",
    ["All the best from us", "With love", "See you soon"],
    group(
      "Warm",
      [
        "Happy name day from all of us",
        "Your name is in the calendar today, which gives us a good excuse to write.",
      ],
      [
        "We're celebrating your name today",
        "It suits you. Have a lovely day, with cake if possible.",
      ],
      [
        "Thinking of you on your name day",
        "We hope someone makes you laugh today. If not, call us.",
      ],
    ),
  ),
  custom: set(
    "A note",
    ["With love from us all", "In our thoughts", "See you soon"],
    group(
      "Quiet",
      [
        "We're thinking of you",
        "We know what day it is. You don't have to reply, we just wanted to write.",
      ],
      [
        "A note from all of us",
        "You're on our minds today. If you feel like talking, call any one of us.",
      ],
      [
        "You're not alone today",
        "Even if we can't be sitting next to you right now.",
      ],
    ),
    group(
      "Cheerful",
      [
        "A day to celebrate, we think",
        "We made a note of the date, and we're happy for you. Have a wonderful day.",
      ],
      [
        "We're raising a glass to you",
        "Save us a slice of cake. Better make it two, there are a few of us.",
      ],
      [
        "All the best for today, from us",
        "We hope you'll enjoy looking back on it.",
      ],
    ),
  ),
};
