// Several people write to one: "wir" and "du", in English "we". Templates of
// a single sender without any "ich" join in by themselves, see occasion-library.ts.
import { set, type TextSet } from "./occasion-texts";
import type { OccasionKind } from "./app/occasion-cards";
import { group } from "./wishes";

const newYear = group(
  "Herzlich",
  [
    "Frohes neues Jahr von uns",
    "Wir wünschen dir Gesundheit, Glück und ganz viele schöne Momente. Hoffentlich sehen wir uns bald.",
  ],
  [
    "Ein gutes neues Jahr",
    "Alles Liebe für dich und deine Familie von uns allen. Bleib gesund.",
  ],
  [
    "Alles Gute fürs neue Jahr von uns",
    "Komm gut rein. Wir freuen uns, wenn wir bald zusammen anstoßen.",
  ],
);

const parents = group(
  "Herzlich",
  [
    "Alles Liebe von uns für dich",
    "Danke, dass du immer für uns da bist. Wir haben dich ganz doll lieb.",
  ],
  [
    "Du bist einfach toll",
    "Danke für alles, was du für uns gemacht hast und immer noch machst. Fühl dich gedrückt.",
  ],
  [
    "Danke von uns allen",
    "Wir sagen es viel zu selten: Wir sind froh, dass wir dich haben. Mach dir heute einen schönen Tag.",
  ],
);

const newYearEn = group(
  "Warm",
  [
    "Happy New Year from all of us",
    "We wish you health, happiness and lots of good times. Hope to see you soon.",
  ],
  [
    "Best wishes for the new year from us",
    "All the best to you and your family. Take care of yourself.",
  ],
  [
    "Have a great new year, love from us",
    "We hope it's a really good one for you. Let's all catch up soon.",
  ],
);

const parentsEn = group(
  "Warm",
  [
    "With love from all of us",
    "Thank you for always being there for us. We love you so much.",
  ],
  [
    "You're simply the best",
    "Thank you for everything you've done for us and still do. Big hug from us all.",
  ],
  [
    "Thank you from all of us",
    "We don't say it often enough: we're so lucky to have you. Have a lovely day.",
  ],
);

export const weTexts: Partial<Record<OccasionKind, TextSet>> = {
  holyeve: set(
    "Heiligabend",
    ["Alles Liebe von uns", "Von Herzen", "Bis ganz bald"],
    group(
      "Herzlich",
      [
        "Schönen Heiligabend von uns",
        "Mach es dir gemütlich und genieß den Abend. Wir denken an dich.",
      ],
      [
        "Frohe Weihnachten zum Heiligabend",
        "Wir drücken dich ganz fest und wünschen dir einen schönen Abend.",
      ],
      [
        "Alles Liebe zum Heiligen Abend von uns",
        "Lass dich reich beschenken und das Essen gut schmecken. Bis bald bei uns.",
      ],
    ),
  ),
  christmas: set(
    "Weihnachten",
    ["Frohe Festtage", "Alles Liebe von uns", "Bis bald"],
    group(
      "Herzlich",
      [
        "Frohe Weihnachten von uns allen",
        "Wir wünschen dir schöne Feiertage, gutes Essen und ein bisschen Zeit zum Ausruhen.",
      ],
      [
        "Frohe Weihnachten und liebe Grüße von uns",
        "Lass es dir gut gehen und genieß die freien Tage. Wir denken an dich.",
      ],
      [
        "Schöne Weihnachten wünschen wir dir",
        "Hab ein paar gemütliche Tage und komm gut ins neue Jahr. Wir freuen uns auf dich.",
      ],
    ),
    group(
      "Kollegial",
      [
        "Frohe Weihnachten vom ganzen Team",
        "Danke für die schöne Zusammenarbeit in diesem Jahr. Wir wünschen dir erholsame Feiertage.",
      ],
      [
        "Schöne Feiertage von uns allen",
        "Schalt mal richtig ab. Wir freuen uns, wenn wir uns im neuen Jahr wiedersehen.",
      ],
      [
        "Frohes Fest und danke für alles",
        "Es macht Spaß, mit dir zusammenzuarbeiten. Wir wünschen dir ein schönes Weihnachtsfest.",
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
              "Hab einen tollen Abend und komm gut ins neue Jahr. Wir stoßen auf dich an.",
            ],
            [
              "Einen guten Rutsch wünschen wir dir",
              "Danke für ein schönes Jahr mit dir. Wir freuen uns auf das nächste.",
            ],
            [
              "Komm gut rüber, liebe Grüße von uns",
              "Wir wünschen dir einen tollen Silvesterabend und für das neue Jahr nur das Beste.",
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
        "Alles Liebe zur Hochzeit von uns",
        "Wir freuen uns so für dich. Genieß jede Minute, heute ist dein großer Tag.",
      ],
      [
        "Herzlichen Glückwunsch zur Hochzeit",
        "Für eure gemeinsame Zukunft wünschen wir dir und deinem Lieblingsmenschen alles Glück der Welt.",
      ],
      [
        "Du heiratest, und wir freuen uns",
        "Feier schön und lass dich hochleben. Wir drücken dich ganz fest.",
      ],
    ),
    group(
      "Kollegial",
      [
        "Alles Gute zur Hochzeit vom ganzen Team",
        "Wir wünschen dir einen traumhaften Tag und schöne Flitterwochen.",
      ],
      [
        "Herzlichen Glückwunsch von uns allen",
        "Genieß deine Hochzeit und denk bloß nicht an die Arbeit. Wir freuen uns mit dir.",
      ],
      [
        "Die besten Wünsche aus dem Kollegenkreis",
        "Für deine Ehe wünschen wir dir viel Glück und Liebe. Wir wollen unbedingt Fotos sehen.",
      ],
    ),
  ),
  wedding: set(
    "Hochzeitstag",
    ["Alles Liebe von uns", "Von Herzen", "Alles Gute"],
    group(
      "Herzlich",
      [
        "Alles Liebe zum Hochzeitstag von uns",
        "Schon wieder ein Jahr. Wir freuen uns mit dir und wünschen euch einen schönen Abend zu zweit.",
      ],
      [
        "Herzlichen Glückwunsch zum Hochzeitstag",
        "Auf viele weitere glückliche Jahre. Wir drücken dich.",
      ],
      [
        "Liebe Grüße von uns zum Hochzeitstag",
        "Wir denken heute an dich. Schön, dass ihr zwei euch habt.",
      ],
    ),
  ),
  anniversary: set(
    "Jahrestag",
    ["Alles Liebe von uns", "Von Herzen", "Alles Gute"],
    group(
      "Herzlich",
      [
        "Alles Liebe zum Jahrestag von uns",
        "Schön, dass ihr zwei euch gefunden habt. Wir wünschen dir einen tollen Tag.",
      ],
      [
        "Herzlichen Glückwunsch zum Jahrestag",
        "Wie die Zeit vergeht. Wir freuen uns mit dir, feiert schön.",
      ],
      [
        "Wir gratulieren zum Jahrestag",
        "Alles Gute für dich und deinen Lieblingsmenschen. Liebe Grüße von uns.",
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
        "Herzlichen Glückwunsch von uns",
        "Du hast es geschafft, wir freuen uns riesig für dich. Lass dich feiern.",
      ],
      [
        "Wir sind so stolz auf dich",
        "Die ganze Mühe hat sich gelohnt. Wir freuen uns so für dich.",
      ],
      [
        "Darauf stoßen wir mit dir an",
        "Super gemacht. Wir wussten, dass du das schaffst.",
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
        "Wir denken heute an dich und wünschen dir einen richtig schönen Tag.",
      ],
      [
        "Alles Gute zum Namenstag",
        "Wir drücken dich ganz fest. Lass es dir gut gehen.",
      ],
      [
        "Herzlichen Glückwunsch zum Namenstag",
        "Schön, dass wir dich haben. Hab einen tollen Tag und iss ein Stück Kuchen für uns mit.",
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
              "Wir wissen, was heute für ein Tag ist. Fühl dich ganz fest gedrückt.",
            ],
            [
              "Ein lieber Gruß von uns",
              "Wir sind heute in Gedanken bei dir. Wenn du reden magst, ruf uns an.",
            ],
            [
              "Alles Liebe für dich von uns",
              "Pass auf dich auf. Du kannst dich jederzeit bei uns melden.",
            ],
          ),
          group(
            "Fröhlich",
            [
              "Herzlichen Glückwunsch von uns allen",
              "Heute wird gefeiert. Wir freuen uns mit dir und wünschen dir einen tollen Tag.",
            ],
            [
              "Wir lassen dich hochleben",
              "Alles Gute und ganz viel Spaß heute. Wir feiern in Gedanken mit.",
            ],
            [
              "Alles Gute für dich von uns",
              "Hab einen wunderschönen Tag und ganz viel Spaß. Wir denken an dich.",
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
              "Vielen lieben Dank von uns",
              "Das war so lieb von dir. Wir haben uns wirklich sehr gefreut.",
            ],
            [
              "Danke dir von uns allen",
              "Du hast uns sehr geholfen. Du hast was gut bei uns.",
            ],
            [
              "Ein dickes Dankeschön",
              "Ohne dich wären wir aufgeschmissen gewesen. Wir wissen das wirklich zu schätzen.",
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
              "Wir denken an dich und hoffen, dass es dir bald wieder besser geht. Fühl dich gedrückt.",
            ],
            [
              "Werd schnell wieder gesund",
              "Ruh dich gut aus. Wenn wir etwas für dich tun können, sag Bescheid.",
            ],
            [
              "Alles Gute für dich von uns allen",
              "Wir wünschen dir viel Kraft und drücken dir ganz fest die Daumen.",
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
              "Unser herzliches Beileid",
              "Es tut uns unendlich leid. Wir wünschen dir viel Kraft und sind für dich da.",
            ],
            [
              "In stiller Anteilnahme",
              "Uns fehlen die Worte. Wir denken an dich und drücken dich ganz fest.",
            ],
            [
              "Wir sind in Gedanken bei dir",
              "Es tut uns so leid. Wenn du reden möchtest oder etwas brauchst, melde dich jederzeit bei uns.",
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
        "Merry Christmas Eve from all of us",
        "Have a lovely, cosy evening. We're thinking of you.",
      ],
      [
        "Thinking of you tonight",
        "We're sending you a big Christmas hug and hope to see you soon.",
      ],
      [
        "Happy Christmas Eve, love from us",
        "We hope you have a great evening with good food and your favourite people.",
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
        "We hope you have a wonderful time, eat well and get some rest.",
      ],
      [
        "Happy Christmas, with love from us",
        "We're thinking of you. Enjoy the holidays and take it easy.",
      ],
      [
        "Best Christmas wishes from us",
        "Have a lovely few days. We can't wait to see you in the new year.",
      ],
    ),
    group(
      "For colleagues",
      [
        "Merry Christmas from the whole team",
        "Thank you for all your hard work this year. We hope you have a good rest.",
      ],
      [
        "Happy holidays from all of us",
        "Switch off and enjoy yourself. We'll see you in the new year.",
      ],
      [
        "Season's greetings from the team",
        "It's a pleasure working with you. We wish you a very happy Christmas.",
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
              "Happy New Year from us",
              "Have a great night and a good start to the new year. We'll be raising a glass to you.",
            ],
            [
              "Cheers from all of us",
              "Thank you for a lovely year. We're looking forward to the next one.",
            ],
            [
              "Have a great New Year's Eve, love from us",
              "We wish you a fun evening and all the best for the new year.",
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
        "Congratulations on your wedding",
        "We're so happy for you. Enjoy every minute of your big day.",
      ],
      [
        "With love from all of us",
        "We wish you a lifetime of love and happiness.",
      ],
      [
        "You're getting married",
        "We're so excited for you. Have the best day ever, and a big hug from us.",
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
        "Another year already. We're so happy for you. Have a lovely evening together.",
      ],
      [
        "Congratulations on your anniversary",
        "Here's to many more happy years. Lots of love from all of us.",
      ],
      [
        "Best anniversary wishes from us",
        "It's so nice that you have each other. We hope you have a wonderful day.",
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
        "We're so glad you found each other. Have a lovely day.",
      ],
      [
        "Happy anniversary, love from us",
        "Time flies. We hope you have a great evening together.",
      ],
      [
        "Here's to you, from all of us",
        "All the best to you and your favourite person on your anniversary.",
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
        "Congratulations from all of us",
        "You did it, and we're so happy for you. Go and celebrate.",
      ],
      [
        "We're so proud of you",
        "All that hard work has paid off. We hope you're celebrating.",
      ],
      [
        "We'll drink to that",
        "Well done. We're really pleased for you and can't wait to hear what's next.",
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
        "We're thinking of you today and hope you have a really nice day.",
      ],
      [
        "All the best on your name day from us",
        "We hope someone spoils you today. Big hug from all of us.",
      ],
      [
        "Lots of love on your name day",
        "We're so glad to have you in our lives. Enjoy your day.",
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
        "We know what day it is today. Sending you a big hug.",
      ],
      [
        "A little note from us",
        "You're in our thoughts today. Call us if you'd like to talk.",
      ],
      [
        "Lots of love today from all of us",
        "Look after yourself. You can get in touch with us any time.",
      ],
    ),
    group(
      "Cheerful",
      [
        "Congratulations from us",
        "Time to celebrate. We're so happy for you, have a brilliant day.",
      ],
      [
        "Three cheers for you from all of us",
        "We hope you have a fantastic day. Enjoy it.",
      ],
      [
        "All the best to you from us",
        "Have a wonderful day and lots of fun. We're thinking of you.",
      ],
    ),
  ),
};
