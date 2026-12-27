// Text library: occasions → tones → exactly three variants each. Birthdays
// have a level above: who the card is for, or what their situation is.
// Written in plain, personal German with "ich" and "du". A template must not
// claim things the sender may never have experienced (no invented shared
// memories), since several people may send the same text. No exclamation
// marks. scripts/check_wishes.py enforces the measurable rules in CI:
// headline ≤ 90 characters, message ≤ 1200, few "Ich wünsche" openings.

type Text = { headline: string; message: string };
type Pair = [string, string];
export type Group = { tone: string; texts: Text[] };
export type Occasion = { name: string; groups: Group[] };

export function group(tone: string, ...variants: [Pair, Pair, Pair]): Group {
  return {
    tone,
    texts: variants.map(([headline, message]) => ({ headline, message })),
  };
}

export const wishes: Group[] = [
  group(
    "Elegant",
    [
      "Alles Gute zum Geburtstag",
      "Für dein neues Lebensjahr wünsche ich dir Gesundheit, Glück und viel Zeit für alles, was dir Freude macht.",
    ],
    [
      "Herzlichen Glückwunsch zum Geburtstag",
      "Von Herzen alles Gute für dich. Auf ein Jahr mit vielen schönen Momenten und Menschen, die dir guttun.",
    ],
    [
      "Die besten Wünsche zum Geburtstag",
      "Ich stoße heute auf dich an und hoffe, dass im neuen Lebensjahr vieles so wird, wie du es dir vorstellst.",
    ],
  ),
  group(
    "Herzlich",
    [
      "Schön, dass es dich gibt",
      "Alles Liebe zum Geburtstag. Lass dich heute richtig feiern, du hast es verdient.",
    ],
    [
      "Alles Liebe zum Geburtstag",
      "Ich hoffe, du hast heute einen wunderschönen Tag mit deinen Liebsten. Bleib gesund und genau so, wie du bist.",
    ],
    [
      "Von Herzen alles Gute",
      "Ich denke heute ganz fest an dich und drücke dich. Genieß deinen Tag in vollen Zügen.",
    ],
  ),
  group(
    "Freundschaft",
    [
      "Alles Gute zum Geburtstag",
      "Danke, dass ich dich zu meinen besten Freunden zählen darf. Ich freue mich schon darauf, mit dir anzustoßen.",
    ],
    [
      "Happy Birthday",
      "Ich bin froh, dass ich dich habe. Feier schön heute, und wir sehen uns hoffentlich ganz bald.",
    ],
    [
      "Auf dich und unsere Freundschaft",
      "Alles Liebe zu deinem Geburtstag. Auf viele weitere Jahre, viel Quatsch und gute Gespräche.",
    ],
  ),
  group(
    "Familie",
    [
      "Alles Liebe zum Geburtstag",
      "Fühl dich ganz fest umarmt. Ich hab dich lieb und freue mich, wenn wir uns bald wiedersehen.",
    ],
    [
      "Ich denk an dich",
      "Alles Gute zu deinem Geburtstag. Ich bin froh, dass wir dich in der Familie haben. Bleib gesund und lass es dir gut gehen.",
    ],
    [
      "Alles Gute von uns allen",
      "Heute musst du mal gar nichts machen. Lass dich verwöhnen und genieß deinen Tag.",
    ],
  ),
  group(
    "Romantisch",
    [
      "Alles Liebe, mein Schatz",
      "Ich bin so froh, dass ich dich habe. Heute machen wir es uns richtig schön.\n\nIch liebe dich.",
    ],
    [
      "Happy Birthday, mein Herz",
      "Du machst mich jeden Tag glücklich. Ich hoffe, heute kann ich dir ein bisschen davon zurückgeben.",
    ],
    [
      "Alles Gute, mein Liebling",
      "Ich freue mich auf das nächste Jahr mit dir und auf alle, die danach kommen. Ich liebe dich sehr.",
    ],
  ),
  group(
    "Humorvoll",
    [
      "Alles Gute zum Geburtstag",
      "Man wird ja nicht älter, nur besser. Feier schön und iss ein Stück Kuchen für mich mit.",
    ],
    [
      "Herzlichen Glückwunsch, altes Haus",
      "Schon wieder ein Jahr rum. Ich finde, du hast dich gut gehalten. Lass dich feiern.",
    ],
    [
      "Wieder ein Jahr älter",
      "Und immer noch kein bisschen erwachsen. Bleib so, ich mag dich genau so.",
    ],
  ),
  group(
    "Runder Geburtstag",
    [
      "Alles Gute zum runden Geburtstag",
      "So ein Geburtstag ist nur alle zehn Jahre. Also lass es heute krachen und genieß es, dass sich alles um dich dreht.",
    ],
    [
      "Herzlichen Glückwunsch zu deinem großen Tag",
      "Für das neue Jahrzehnt wünsche ich dir vor allem Gesundheit und ganz viel Freude mit deinen Liebsten.",
    ],
    [
      "Auf die nächsten zehn Jahre",
      "Eine neue Zahl vorne, und du bist zum Glück immer noch du. Alles Liebe und eine tolle Feier.",
    ],
  ),
  group(
    "Kollegial",
    [
      "Alles Gute zum Geburtstag",
      "Schön, mit dir zusammenzuarbeiten. Hab einen tollen Tag und lass dich ordentlich feiern.",
    ],
    [
      "Happy Birthday vom ganzen Team",
      "Wir wünschen dir alles Gute, viel Gesundheit und einen entspannten Tag. Und wir hoffen natürlich auf Kuchen.",
    ],
    [
      "Herzlichen Glückwunsch",
      "Hab heute einen richtig schönen Tag und lass die Arbeit mal Arbeit sein. Alles Gute für dich.",
    ],
  ),
  group(
    "Schlicht",
    ["Alles Gute zum Geburtstag", "Hab einen wunderschönen Tag und lass dich feiern."],
    ["Alles Liebe für dich", "Viel Glück und vor allem Gesundheit im neuen Lebensjahr."],
    [
      "Liebe Grüße zum Geburtstag",
      "Ich wollte dir schnell alles Gute wünschen. Genieß deinen Tag.",
    ],
  ),
  group(
    "Für zwei oder mehr",
    [
      "Alles Gute euch beiden",
      "Zwei Geburtstage auf einmal, das muss gefeiert werden. Lasst es euch gut gehen.",
    ],
    [
      "Herzlichen Glückwunsch, ihr Lieben",
      "Ich denke heute an euch und wünsche euch einen wunderschönen Tag. Fühlt euch gedrückt.",
    ],
    [
      "Happy Birthday euch zwei",
      "Feiert schön und hebt mir ein Stück Kuchen auf. Alles Liebe für euch.",
    ],
  ),
];

/** Birthday texts by relationship and situation, the general ones first. */
export const birthdayTopics: { name: string; groups: Group[] }[] = [
  { name: "Für alle", groups: wishes },
  {
    name: "Familie",
    groups: [
      group(
        "Mutter",
        [
          "Alles Liebe zum Geburtstag, Mama",
          "Danke für alles, was du für mich tust. Heute lässt du dich bitte mal verwöhnen. Ich hab dich lieb.",
        ],
        [
          "Für die beste Mama",
          "Alles Gute zu deinem Geburtstag. Ich bin so froh, dass ich dich habe. Hab einen wunderschönen Tag.",
        ],
        [
          "Happy Birthday, Mama",
          "Du bist immer für mich da, und das ist nicht selbstverständlich. Danke dafür. Ich drück dich ganz fest.",
        ],
      ),
      group(
        "Vater",
        [
          "Alles Gute zum Geburtstag, Papa",
          "Danke, dass ich mich immer auf dich verlassen kann. Ich hab dich lieb. Lass dich heute feiern.",
        ],
        [
          "Für den besten Papa",
          "Alles Liebe zu deinem Geburtstag. Bleib gesund und genieß deinen Tag, am besten mit einem kalten Bier oder einem großen Stück Kuchen.",
        ],
        [
          "Happy Birthday, Papa",
          "Ich bin stolz, dass du mein Papa bist. Mach dir heute einen richtig schönen Tag.",
        ],
      ),
      group(
        "Geschwister",
        [
          "Alles Liebe zum Geburtstag",
          "Ich könnte mir niemand Besseren zum Aufwachsen vorstellen. Hab dich lieb, und lass dich schön feiern.",
        ],
        [
          "Alles Gute, du Nervensäge",
          "Ich hab dich trotzdem lieb. Feier schön und heb mir was vom Kuchen auf.",
        ],
        [
          "Happy Birthday",
          "Egal, was ist, du kannst dich immer auf mich verlassen. Hab einen tollen Tag. Hab dich lieb.",
        ],
      ),
      group(
        "Großeltern",
        [
          "Alles Liebe zum Geburtstag",
          "Bleib gesund und munter. Ich freue mich schon auf den nächsten Besuch bei dir und drück dich ganz fest.",
        ],
        [
          "Herzlichen Glückwunsch zum Geburtstag",
          "Schön, dass wir dich haben. Lass dich heute von allen verwöhnen und genieß deinen Tag.",
        ],
        [
          "Alles Gute und ganz liebe Grüße",
          "Ich denke heute an dich und hoffe, es geht dir gut. Hab einen gemütlichen Geburtstag mit Kaffee und Kuchen.",
        ],
      ),
      group(
        "Tochter oder Sohn",
        [
          "Alles Liebe, mein Schatz",
          "Ich bin so froh, dass es dich gibt. Egal, wie alt du wirst, du bleibst immer mein Kind. Hab dich lieb.",
        ],
        [
          "Happy Birthday, mein Großes",
          "Ich bin unheimlich stolz auf dich. Bleib, wie du bist, und genieß deinen Tag.",
        ],
        [
          "Alles Gute zu deinem Geburtstag",
          "Für dein neues Lebensjahr wünsche ich dir alles Glück der Welt. Und denk dran: Ich bin immer für dich da.",
        ],
      ),
      group(
        "Patenkind",
        [
          "Alles Liebe zum Geburtstag",
          "Ich bin so froh, dass du mein Patenkind bist. Hab einen tollen Tag und viele schöne Geschenke.",
        ],
        [
          "Happy Birthday",
          "Heute ist dein Tag. Lass dich feiern, iss viel Kuchen und hab ganz viel Spaß.",
        ],
        [
          "Herzlichen Glückwunsch, du",
          "Wie schnell du groß wirst. Ich drück dich und freue mich, wenn wir uns bald sehen.",
        ],
      ),
      group(
        "Geschwister, mit Humor",
        [
          "Glückwunsch zum Älterwerden",
          "Keine Sorge, ich verrate niemandem, wie alt du wirst. Feier schön, hab dich lieb.",
        ],
        [
          "Alles Gute, Lieblingsgeschwister",
          "Sag es bitte nicht den anderen. Und heb mir ein großes Stück Kuchen auf.",
        ],
        [
          "Happy Birthday von mir",
          "Heute bin ich mal ganz lieb zu dir. Morgen ist wieder alles wie immer.",
        ],
      ),
      group(
        "Tante oder Onkel",
        [
          "Alles Liebe zum Geburtstag",
          "Schön, dass du zu unserer Familie gehörst. Lass dich heute schön feiern und verwöhnen.",
        ],
        [
          "Liebe Grüße aus der Familie",
          "Alles Gute und vor allem Gesundheit für dich. Ich freue mich, wenn wir uns bald mal wieder sehen.",
        ],
        [
          "Herzlichen Glückwunsch",
          "Ich hoffe, du hast heute einen wunderbaren Tag mit lieben Menschen um dich. Fühl dich gedrückt.",
        ],
      ),
      group(
        "Schwiegereltern",
        [
          "Herzlichen Glückwunsch zum Geburtstag",
          "Danke, dass du mich so lieb in die Familie aufgenommen hast. Hab einen wunderschönen Tag.",
        ],
        [
          "Alles Liebe zum Geburtstag",
          "Ich bin froh, dass ich dich in meiner Familie habe. Bleib gesund und lass dich feiern.",
        ],
        [
          "Alles Gute für dich",
          "Genieß deinen Tag und lass heute mal die anderen machen. Ganz liebe Grüße.",
        ],
      ),
    ],
  },
  {
    name: "Freunde und Bekannte",
    groups: [
      group(
        "Enge Freundschaft",
        [
          "Happy Birthday, du Lieblingsmensch",
          "Danke, dass du immer für mich da bist. Ich hab dich sehr lieb und wünsche dir den schönsten Tag.",
        ],
        [
          "Alles Liebe für dich",
          "Was würde ich ohne dich machen. Lass dich heute richtig feiern, wir holen unsere Runde bald nach.",
        ],
        [
          "Schön, dass es dich gibt",
          "Alles Gute zum Geburtstag. Du bist mir unglaublich wichtig, und das wollte ich dir mal wieder sagen.",
        ],
      ),
      group(
        "Lange nicht gesehen",
        [
          "Alles Gute zum Geburtstag",
          "Wir haben lange nichts voneinander gehört, aber deinen Geburtstag habe ich nicht vergessen. Ich hoffe, es geht dir gut. Melde dich gern mal.",
        ],
        [
          "Lange nicht gehört",
          "Trotzdem ganz liebe Geburtstagsgrüße von mir. Ich hoffe, bei dir ist alles gut, und du feierst schön.",
        ],
        [
          "Herzlichen Glückwunsch",
          "Wir haben uns viel zu lange nicht gesehen. Lass uns bald mal wieder treffen, ich würde mich freuen.",
        ],
      ),
      group(
        "Nachbarschaft",
        [
          "Herzlichen Glückwunsch von nebenan",
          "Alles Gute zum Geburtstag und einen schönen Tag. Wenn du noch Stühle oder Gläser brauchst, klingel einfach.",
        ],
        [
          "Alles Gute zum Geburtstag",
          "Schön, dass wir so nett nebeneinander wohnen. Feier schön, es darf heute auch ruhig lauter werden.",
        ],
        [
          "Liebe Grüße aus der Nachbarschaft",
          "Einen wunderschönen Geburtstag wünsche ich dir. Bleib gesund und lass dich feiern.",
        ],
      ),
      group(
        "Noch nicht lange bekannt",
        [
          "Alles Gute zum Geburtstag",
          "Wir kennen uns noch nicht lange, aber ich freue mich, dass wir uns kennengelernt haben. Hab einen tollen Tag.",
        ],
        [
          "Herzlichen Glückwunsch",
          "Ich habe gehört, du hast heute Geburtstag. Alles Gute, und feier schön.",
        ],
        [
          "Liebe Geburtstagsgrüße",
          "Einen schönen Tag und ein tolles neues Lebensjahr wünsche ich dir. Auf dass wir uns noch besser kennenlernen.",
        ],
      ),
      group(
        "Locker",
        [
          "Happy Birthday",
          "Alles Gute, du. Wann stoßen wir an?",
        ],
        [
          "Hoch die Tassen",
          "Alles Gute zum Geburtstag. Trink einen für mich mit und feier ordentlich.",
        ],
        ["Alles Gute", "Lass krachen heute. Schlafen kannst du morgen."],
      ),
      group(
        "Bekannte, schlicht",
        [
          "Herzlichen Glückwunsch zum Geburtstag",
          "Alles Gute für dich und einen schönen Tag.",
        ],
        [
          "Alles Gute zum Geburtstag",
          "Viele Grüße und ein gutes neues Lebensjahr wünsche ich dir.",
        ],
        [
          "Beste Wünsche zum Geburtstag",
          "Genieß deinen Tag und lass dich feiern. Liebe Grüße.",
        ],
      ),
    ],
  },
  {
    name: "Partnerschaft",
    groups: [
      group(
        "Frisch verliebt",
        [
          "Alles Liebe zu deinem Geburtstag",
          "Ich freue mich so, dass ich heute mit dir feiern darf. Du machst mich gerade ziemlich glücklich.",
        ],
        [
          "Happy Birthday, du",
          "Seit es dich in meinem Leben gibt, habe ich ständig gute Laune. Auf dich und auf uns.",
        ],
        [
          "Schön, dass es dich gibt",
          "Ich kann gar nicht aufhören, an dich zu denken. Alles Liebe zum Geburtstag und einen dicken Kuss.",
        ],
      ),
      group(
        "Viele gemeinsame Jahre",
        [
          "Alles Gute, mein Schatz",
          "So viele Jahre, und ich würde dich sofort wieder nehmen. Ich liebe dich.",
        ],
        [
          "Alles Liebe zum Geburtstag",
          "Danke, dass du immer an meiner Seite bist. Heute machen wir uns einen schönen Tag, nur wir.",
        ],
        [
          "Happy Birthday, mein Herz",
          "Ich liebe dich heute noch genauso wie am Anfang, eigentlich sogar mehr. Lass dich verwöhnen.",
        ],
      ),
      group(
        "Fernbeziehung",
        [
          "Alles Liebe zum Geburtstag",
          "Ich wäre heute so gern bei dir. Ich rufe dich an und zähle die Tage, bis wir uns wiedersehen. Ich liebe dich.",
        ],
        [
          "Happy Birthday, ich vermisse dich",
          "Gerade heute ist es doof, dass du so weit weg bist. Wir feiern nach, sobald wir uns sehen.",
        ],
        [
          "Alles Gute, mein Schatz",
          "Ich schicke dir ganz viele Küsse. Den Kuchen gibt es, wenn ich wieder bei dir bin.",
        ],
      ),
      group(
        "Mit Humor",
        [
          "Alles Liebe, mein Schatz",
          "Danke, dass du es schon so lange mit mir aushältst. Heute darfst du dir alles wünschen. Fast alles.",
        ],
        [
          "Happy Birthday",
          "Heute hast du immer recht. Genieß es, morgen ist es wieder vorbei.",
        ],
        [
          "Alles Gute zum Geburtstag",
          "Für mich wirst du nicht älter, nur schöner. Und nein, ich will nichts von dir.",
        ],
      ),
      group(
        "Schlicht",
        [
          "Alles Liebe zum Geburtstag",
          "Ich liebe dich. Schön, dass es dich gibt.",
        ],
        [
          "Alles Gute, mein Schatz",
          "Du bist das Beste, was mir passieren konnte.",
        ],
        [
          "Happy Birthday, mein Liebling",
          "Einen dicken Kuss für dich. Ich freue mich auf heute Abend.",
        ],
      ),
    ],
  },
  {
    name: "Beruf",
    groups: [
      group(
        "Im Team",
        [
          "Alles Gute vom ganzen Team",
          "Wir wünschen dir einen tollen Geburtstag. Mach heute mal früher Schluss und lass dich feiern.",
        ],
        [
          "Herzlichen Glückwunsch zum Geburtstag",
          "Danke für die gute Zusammenarbeit. Hab einen schönen Tag und feier nachher noch ein bisschen.",
        ],
        [
          "Happy Birthday",
          "Alles Gute, viel Gesundheit und starke Nerven für das nächste Jahr mit uns.",
        ],
      ),
      group(
        "Vorgesetzte",
        [
          "Herzlichen Glückwunsch zum Geburtstag",
          "Danke für das gute Miteinander und die Unterstützung. Hab einen schönen Tag mit deiner Familie und deinen Freunden.",
        ],
        [
          "Alles Gute zum Geburtstag",
          "Für das neue Lebensjahr wünsche ich dir Gesundheit, Erfolg und auch mal Zeit zum Durchatmen.",
        ],
        [
          "Die besten Wünsche zum Geburtstag",
          "Alles Gute für dich, beruflich und privat. Genieß deinen Tag.",
        ],
      ),
      group(
        "Geschäftlich",
        [
          "Herzlichen Glückwunsch zum Geburtstag",
          "Vielen Dank für die gute Zusammenarbeit. Alles Gute, Gesundheit und weiterhin viel Erfolg.",
        ],
        [
          "Alles Gute zum Geburtstag",
          "Ich wünsche dir einen schönen Tag und ein erfolgreiches, gesundes neues Lebensjahr.",
        ],
        [
          "Beste Grüße zum Geburtstag",
          "Alles Gute für dich. Ich freue mich auf die weitere Zusammenarbeit.",
        ],
      ),
      group(
        "Mit „Sie“",
        [
          "Herzlichen Glückwunsch zum Geburtstag",
          "Ich wünsche Ihnen alles Gute, Gesundheit und einen schönen Tag im Kreis Ihrer Familie und Freunde.",
        ],
        [
          "Die besten Wünsche zum Geburtstag",
          "Für das neue Lebensjahr wünsche ich Ihnen Glück, Gesundheit und viel Freude.",
        ],
        [
          "Alles Gute zum Geburtstag",
          "Vielen Dank für die gute und angenehme Zusammenarbeit. Ich wünsche Ihnen einen schönen Tag.",
        ],
      ),
    ],
  },
  {
    name: "Besondere Situationen",
    groups: [
      group(
        "Weit weg",
        [
          "Liebe Grüße aus der Ferne",
          "Alles Liebe zum Geburtstag. Schade, dass ich heute nicht dabei sein kann. Ich denke an dich und drück dich.",
        ],
        [
          "Happy Birthday",
          "Ich bin leider weit weg, aber in Gedanken feiere ich mit. Lass dich schön feiern und erzähl mir alles.",
        ],
        [
          "Alles Gute aus der Ferne",
          "Ich vermisse dich und schicke dir eine dicke Umarmung. Wir holen das Anstoßen nach, sobald wir uns sehen.",
        ],
      ),
      group(
        "Schweres Jahr",
        [
          "Ich denke an dich",
          "Dir ist heute vielleicht nicht nach Feiern, und das ist völlig okay. Ich wollte dir nur einen lieben Gruß schicken. Ich bin für dich da.",
        ],
        [
          "Alles Liebe für dich",
          "Du hattest kein leichtes Jahr. Ich wünsche dir von Herzen, dass das neue besser wird. Fühl dich umarmt.",
        ],
        [
          "Ein lieber Gruß zum Geburtstag",
          "Du musst nicht antworten. Ich denke heute besonders an dich und drück dich ganz fest.",
        ],
      ),
      group(
        "Krank am Geburtstag",
        [
          "Alles Gute und gute Besserung",
          "Krank am Geburtstag, das ist wirklich gemein. Ruh dich aus, wir feiern nach.",
        ],
        [
          "Happy Birthday und werd schnell gesund",
          "Kuschel dich ein und lass dich umsorgen. Wenn du etwas brauchst, sag Bescheid.",
        ],
        [
          "Alles Liebe zum Geburtstag",
          "Ich hoffe, dir geht es bald besser. Der Kuchen und das Feiern laufen dir nicht weg.",
        ],
      ),
      group(
        "Neuanfang",
        [
          "Alles Gute zum Geburtstag",
          "Bei dir tut sich gerade so viel. Für alles Neue wünsche ich dir Mut und ganz viel Glück.",
        ],
        [
          "Auf dein neues Lebensjahr",
          "Ich drücke dir die Daumen, dass alles so klappt, wie du es dir wünschst. Du schaffst das.",
        ],
        [
          "Alles Liebe für dich",
          "Neues Lebensjahr, neuer Anfang. Wenn du Hilfe brauchst, melde dich, ich bin da.",
        ],
      ),
      group(
        "Mit kleinem Kind",
        [
          "Alles Liebe zum Geburtstag",
          "Heute stehst du mal an erster Stelle. Ich wünsche dir einen schönen Tag mit deinen Lieben und hoffentlich ein bisschen Ruhe.",
        ],
        [
          "Happy Birthday",
          "Ich wünsche dir einen heißen Kaffee, viel Schlaf und ganz viele Küsschen von deinem kleinen Schatz.",
        ],
        [
          "Alles Gute für dich",
          "Du machst das richtig toll. Genieß deinen Tag und lass dir ruhig mal etwas abnehmen.",
        ],
      ),
    ],
  },
];

/** For everyone addressed as "Sie". The group from "Beruf" comes first. */
const formalGroups: Group[] = [
  ...birthdayTopics.flatMap((t) => t.groups).filter((g) => g.tone === "Mit „Sie“"),
  group(
    "Herzlich",
    [
      "Alles Gute zu Ihrem Geburtstag",
      "Heute denke ich besonders an Sie. Lassen Sie sich feiern und genießen Sie den Tag.",
    ],
    [
      "Von Herzen alles Gute",
      "Bleiben Sie gesund und zuversichtlich. Haben Sie einen schönen Geburtstag.",
    ],
    [
      "Herzliche Grüße zum Geburtstag",
      "Schön, dass wir uns kennen. Für das neue Lebensjahr wünsche ich Ihnen viele gute Tage und liebe Menschen um Sie herum.",
    ],
  ),
  group(
    "Kurz",
    [
      "Alles Gute zum Geburtstag",
      "Haben Sie einen schönen Tag. Kommen Sie gut ins neue Lebensjahr.",
    ],
    [
      "Herzlichen Glückwunsch",
      "Viel Gesundheit und Freude im neuen Lebensjahr. Lassen Sie es sich heute gut gehen.",
    ],
    [
      "Beste Wünsche zum Geburtstag",
      "Feiern Sie schön. Ihnen alles Gute für das, was Sie sich vorgenommen haben.",
    ],
  ),
];
const englishGroups: Group[] = [
  group(
    "Warm",
    [
      "Happy birthday",
      "I'm so glad you're in my life. Have a wonderful day and let people make a fuss of you.",
    ],
    [
      "Thinking of you today",
      "I hope your birthday is full of good food and good people. Sending you a big hug.",
    ],
    [
      "Lots of love on your birthday",
      "Here's to you. I hope the next year brings you plenty of reasons to smile.",
    ],
  ),
  group(
    "Short",
    ["Happy birthday to you", "Have a great day and enjoy the cake."],
    ["All the best on your birthday", "Hope today is a really good one."],
    ["Many happy returns", "Take it easy today. You've earned it."],
  ),
  group(
    "For a colleague",
    [
      "Happy birthday from work",
      "It's a pleasure working with you. Have a lovely day and leave the emails for tomorrow.",
    ],
    [
      "Best wishes on your birthday",
      "Thank you for all your help. I hope you have time to celebrate properly.",
    ],
    [
      "Wishing you a happy birthday",
      "All the best for the year ahead, at work and everywhere else.",
    ],
  ),
];
const formalTopics = [{ name: "Mit „Sie“", groups: formalGroups }];
const englishTopics = [{ name: "Englisch", groups: englishGroups }];
/** The same list every time, so an open library keeps its place. */
export function birthdayTexts(language = "de", formal = false) {
  return language === "en" ? englishTopics : formal ? formalTopics : birthdayTopics;
}

export const occasions: Occasion[] = [
  { name: "Geburtstag", groups: wishes },
  {
    name: "Weihnachten",
    groups: [
      group(
        "Herzlich",
        [
          "Frohe Weihnachten",
          "Dir und deiner Familie wünsche ich schöne Feiertage, gutes Essen und ein bisschen Zeit zum Ausruhen.",
        ],
        [
          "Frohe Weihnachten und alles Liebe",
          "Lass es dir gut gehen und genieß die freien Tage. Ich denke an dich.",
        ],
        [
          "Schöne Weihnachten wünsche ich dir",
          "Hab ein paar gemütliche Tage mit deinen Liebsten und komm gut ins neue Jahr.",
        ],
      ),
      group(
        "Familie",
        [
          "Frohe Weihnachten, ihr Lieben",
          "Ich freue mich so auf euch und auf die gemeinsamen Tage. Bis ganz bald.",
        ],
        [
          "Frohe Weihnachten aus der Ferne",
          "Schade, dass wir dieses Jahr nicht zusammen feiern können. Ich denke an dich und drücke dich ganz fest.",
        ],
        [
          "Fröhliche Weihnachten euch allen",
          "Genießt die Feiertage, esst gut und macht es euch gemütlich. Alles Liebe für euch.",
        ],
      ),
      group(
        "Elegant",
        [
          "Besinnliche Weihnachten",
          "Ich wünsche dir ein ruhiges Fest im Kreis deiner Lieben und alles Gute für das neue Jahr.",
        ],
        [
          "Ein frohes und gesegnetes Weihnachtsfest",
          "Von Herzen wünsche ich dir schöne Feiertage, Gesundheit und einen guten Start ins neue Jahr.",
        ],
        [
          "Herzliche Weihnachtsgrüße",
          "Danke für das vergangene Jahr. Ich wünsche dir und deiner Familie ein schönes Fest.",
        ],
      ),
    ],
  },
  {
    name: "Neujahr",
    groups: [
      group(
        "Herzlich",
        [
          "Frohes neues Jahr",
          "Ich wünsche dir Gesundheit, Glück und ganz viele schöne Momente. Hoffentlich sehen wir uns bald.",
        ],
        [
          "Ein gutes neues Jahr",
          "Alles Liebe für dich und deine Familie. Auf ein gesundes und glückliches Jahr.",
        ],
        [
          "Alles Gute fürs neue Jahr",
          "Möge es ein richtig gutes Jahr für dich werden. Bleib gesund und lass uns bald anstoßen.",
        ],
      ),
      group(
        "Humorvoll",
        [
          "Frohes Neues",
          "Meine Vorsätze halten eh nur bis Mitte Januar. Aber dass wir uns öfter sehen, das ziehe ich durch.",
        ],
        [
          "Happy New Year",
          "Auf ein Jahr mit vielen freien Tagen, wenig Stress und noch weniger Kater.",
        ],
        [
          "Prosit Neujahr",
          "Neues Jahr, neues Glück. Und falls nicht, treffen wir uns trotzdem auf ein Getränk.",
        ],
      ),
    ],
  },
  {
    name: "Mondneujahr",
    groups: [
      group(
        "Herzlich",
        [
          "Frohes Mondneujahr",
          "Dir und deiner Familie wünsche ich Glück, Gesundheit und Erfolg im neuen Jahr.",
        ],
        [
          "Alles Gute zum Mondneujahr",
          "Ich wünsche dir ein schönes Fest mit deinen Liebsten und einen guten Start ins neue Jahr.",
        ],
        [
          "Ein glückliches neues Jahr",
          "Viel Glück, Gesundheit und Freude für dich und alle, die du lieb hast.",
        ],
      ),
      group(
        "Familie",
        [
          "Alles Gute zum Frühlingsfest",
          "新年快乐！Ich wünsche euch ein gesundes und glückliches Jahr. Lasst es euch gut schmecken.",
        ],
        [
          "Liebe Grüße nach Hause",
          "Frohes neues Jahr euch allen. Ich vermisse euch und freue mich, wenn wir uns wiedersehen.",
        ],
        [
          "Frohes neues Jahr, ihr Lieben",
          "Bleibt gesund und feiert schön zusammen. Ich denke an euch und drücke euch.",
        ],
      ),
    ],
  },
  {
    name: "Valentinstag",
    groups: [
      group(
        "Romantisch",
        [
          "Alles Liebe zum Valentinstag",
          "Ich bin so froh, dass ich dich habe. Du bist das Beste in meinem Leben.",
        ],
        [
          "Für meinen Lieblingsmenschen",
          "Danke, dass du immer für mich da bist. Ich liebe dich, heute und jeden Tag.",
        ],
        [
          "Für dich, mein Schatz",
          "Mit dir ist alles schöner. Ich freue mich auf unseren Abend.\n\nIch liebe dich.",
        ],
      ),
      group(
        "Humorvoll",
        [
          "Happy Valentinstag",
          "Eigentlich brauchen wir den Tag ja nicht. Aber ich lasse mir keine Gelegenheit entgehen, dir einen Kuss zu geben.",
        ],
        [
          "Ich liebe dich",
          "Auch wenn du nachts die ganze Decke klaust.",
        ],
        [
          "Alles Liebe, mein Schatz",
          "Danke, dass du über meine Witze lachst. Du bist und bleibst mein Lieblingsmensch.",
        ],
      ),
    ],
  },
  {
    name: "Hochzeit",
    groups: [
      group(
        "Herzlich",
        [
          "Alles Liebe zur Hochzeit",
          "Ich freue mich so sehr für euch. Genießt euren großen Tag und feiert, was das Zeug hält.",
        ],
        [
          "Herzlichen Glückwunsch, ihr zwei",
          "Für eure gemeinsame Zukunft wünsche ich euch alles Glück der Welt. Bleibt so verliebt, wie ihr seid.",
        ],
        [
          "Endlich ist es so weit",
          "Alles Liebe zu eurer Hochzeit. Ich wünsche euch einen traumhaften Tag und eine wunderbare Ehe.",
        ],
      ),
      group(
        "Elegant",
        [
          "Herzlichen Glückwunsch zur Hochzeit",
          "Für euren gemeinsamen Lebensweg wünsche ich euch Liebe, Glück und Gesundheit.",
        ],
        [
          "Alles Gute zur Vermählung",
          "Mögen euch viele glückliche Jahre miteinander geschenkt sein. Von Herzen alles Liebe.",
        ],
        [
          "Die besten Wünsche zur Hochzeit",
          "Ich gratuliere euch herzlich und wünsche euch, dass ihr immer füreinander da seid.",
        ],
      ),
    ],
  },
  {
    name: "Jahrestag",
    groups: [
      group(
        "Romantisch",
        [
          "Alles Liebe zu unserem Jahrestag",
          "Ich bin so glücklich mit dir. Auf uns und auf alles, was noch kommt.",
        ],
        [
          "Auf uns, mein Schatz",
          "Noch ein Jahr mit dir, und ich freue mich schon auf das nächste. Ich liebe dich.",
        ],
        [
          "Happy Jahrestag",
          "Danke für jeden Tag mit dir. Ich würde mich immer wieder für dich entscheiden.",
        ],
      ),
      group(
        "Humorvoll",
        [
          "Herzlichen Glückwunsch zu mir",
          "Du bist nämlich das Beste, was mir passiert ist. Alles Liebe zum Jahrestag.",
        ],
        [
          "Schon wieder ein Jahr",
          "Und wir haben uns immer noch lieb. Das muss gefeiert werden.",
        ],
        [
          "Alles Liebe zum Jahrestag",
          "Ein Jahr mehr ausgehalten. Respekt an dich, ich weiß, dass ich nicht immer einfach bin.",
        ],
      ),
    ],
  },
  {
    name: "Geburt & Taufe",
    groups: [
      group(
        "Herzlich",
        [
          "Herzlich willkommen, kleiner Schatz",
          "Wie schön, dass du da bist. Deinen Eltern alles Liebe und eine wunderbare erste Zeit mit dir.",
        ],
        [
          "Herzlichen Glückwunsch zur Geburt",
          "Ich freue mich riesig mit euch. Genießt die Kuschelzeit und meldet euch, wenn ihr etwas braucht.",
        ],
        [
          "Alles Liebe für euch und euer Baby",
          "Von Herzen wünsche ich euch ganz viel Glück, Gesundheit und hoffentlich auch ein bisschen Schlaf.",
        ],
      ),
      group(
        "Taufe",
        [
          "Alles Liebe zu deiner Taufe",
          "Ich wünsche dir Gottes Segen und immer Menschen an deiner Seite, die dich lieb haben.",
        ],
        [
          "Herzlichen Glückwunsch zur Taufe",
          "Heute ist dein großer Tag. Mögest du gesund und glücklich aufwachsen.",
        ],
        [
          "Alles Gute zum Tauffest",
          "Für deinen Lebensweg wünsche ich dir Glück, Gesundheit und immer einen Schutzengel.",
        ],
      ),
    ],
  },
  {
    name: "Neues Zuhause",
    groups: [
      group(
        "Herzlich",
        [
          "Alles Gute im neuen Zuhause",
          "Ich wünsche euch, dass ihr euch schnell einlebt und viele schöne Stunden dort verbringt.",
        ],
        [
          "Herzlichen Glückwunsch zum Einzug",
          "Schön, dass es geklappt hat. Viel Glück und Freude in den neuen vier Wänden.",
        ],
        [
          "Willkommen im neuen Heim",
          "Ich freue mich mit euch und bin schon gespannt, wie es bei euch aussieht. Bis zur Einweihung.",
        ],
      ),
      group(
        "Humorvoll",
        [
          "Endlich drin",
          "Glückwunsch zum neuen Zuhause. Die letzten Kartons dürfen gern bis nächstes Jahr stehen bleiben.",
        ],
        [
          "Schöner wohnen",
          "Alles Gute im neuen Zuhause. Wann ist die Einweihungsparty?",
        ],
        [
          "Glückwunsch zum Umzug",
          "Geschafft. Jetzt erst mal hinsetzen, Pizza bestellen und nie wieder Kisten schleppen.",
        ],
      ),
    ],
  },
  {
    name: "Prüfung & Abschluss",
    groups: [
      group(
        "Herzlich",
        [
          "Herzlichen Glückwunsch zur bestandenen Prüfung",
          "Du hast es geschafft, ich freue mich so für dich. Jetzt wird erst mal gefeiert.",
        ],
        [
          "Glückwunsch zum Abschluss",
          "Du kannst richtig stolz auf dich sein. Alles Gute für das, was jetzt kommt.",
        ],
        [
          "Ich bin so stolz auf dich",
          "Die ganze Mühe hat sich gelohnt. Genieß den Moment und lass dich feiern.",
        ],
      ),
      group(
        "Humorvoll",
        [
          "Bestanden",
          "Glückwunsch. Jetzt darfst du offiziell alles wieder vergessen.",
        ],
        [
          "Na, wer sagt es denn",
          "Herzlichen Glückwunsch. Ich habe von Anfang an gewusst, dass du das packst.",
        ],
        [
          "Glückwunsch, du Superhirn",
          "Jetzt erst mal ausschlafen, feiern und nichts tun. In dieser Reihenfolge oder andersrum.",
        ],
      ),
    ],
  },
  {
    name: "Ruhestand",
    groups: [
      group(
        "Herzlich",
        [
          "Alles Gute zum Ruhestand",
          "Jetzt beginnt die schönste Zeit. Genieß sie, bleib gesund und mach das, worauf du Lust hast.",
        ],
        [
          "Herzlichen Glückwunsch zur Rente",
          "Du hast es dir verdient. Ich wünsche dir viel Zeit für deine Familie, deine Hobbys und schöne Reisen.",
        ],
        [
          "Alles Liebe für deinen Ruhestand",
          "Endlich kein Wecker mehr. Ich freue mich für dich und hoffe, wir sehen uns jetzt öfter.",
        ],
      ),
      group(
        "Kollegial",
        [
          "Alles Gute und danke für alles",
          "Es war schön, mit dir zu arbeiten. Du wirst uns fehlen. Genieß deinen Ruhestand.",
        ],
        [
          "Mach es gut",
          "Wir wünschen dir alles Gute für die Zeit nach der Arbeit. Komm uns gern mal besuchen.",
        ],
        [
          "Schönen Ruhestand",
          "Vielen Dank für die tolle Zusammenarbeit. Wir sind ein bisschen neidisch und wünschen dir nur das Beste.",
        ],
      ),
    ],
  },
  {
    name: "Muttertag & Vatertag",
    groups: [
      group(
        "Herzlich",
        [
          "Danke für alles",
          "Du bist immer für mich da, und dafür bin ich dir unendlich dankbar. Ich hab dich sehr lieb.",
        ],
        [
          "Ein großes Dankeschön",
          "Ohne dich wäre ich heute nicht da, wo ich bin. Danke, dass ich mich immer auf dich verlassen kann.",
        ],
        [
          "Du bist einfach toll",
          "Danke für deine Liebe und deine Geduld mit mir. Ich drück dich ganz fest.",
        ],
      ),
      group(
        "Humorvoll",
        [
          "Danke, dass du mich ausgehalten hast",
          "Ich weiß, es war nicht immer leicht mit mir. Heute darfst du dich dafür verwöhnen lassen.",
        ],
        [
          "Für die Beste der Welt",
          "Danke für alles, vor allem fürs gute Essen und fürs Zuhören. Ich hab dich lieb.",
        ],
        [
          "Für den Besten der Welt",
          "Du kannst alles reparieren, weißt fast alles und hast natürlich immer recht. Na ja, meistens. Hab dich lieb.",
        ],
      ),
    ],
  },
  {
    name: "Ostern",
    groups: [
      group(
        "Herzlich",
        [
          "Frohe Ostern",
          "Ich wünsche dir und deiner Familie schöne Feiertage und hoffentlich viel Sonne.",
        ],
        [
          "Schöne Ostern",
          "Genieß die freien Tage und lass dir die Schokolade schmecken. Liebe Grüße.",
        ],
        [
          "Fröhliche Ostern",
          "Ich wünsche dir ein paar entspannte Tage, gutes Essen und einen fleißigen Osterhasen.",
        ],
      ),
      group(
        "Familie",
        [
          "Frohe Ostern, ihr Lieben",
          "Ich freue mich, euch bald zu sehen. Viel Spaß beim Eiersuchen.",
        ],
        [
          "Liebe Ostergrüße an euch",
          "Habt schöne Feiertage zusammen und genießt das Frühlingswetter. Ich denke an euch.",
        ],
        [
          "Schöne Ostertage euch allen",
          "Lasst es euch gut gehen und esst nicht zu viele Schokoeier. Oder doch.",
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
          "Vielen Dank fürs Zuhören",
          "Das Gespräch mit dir hat mir so gutgetan. Schön, dass ich dich habe.",
        ],
        [
          "Danke von Herzen",
          "Das war so lieb von dir. Ich habe mich wirklich sehr gefreut.",
        ],
        [
          "Danke, dass du für mich da bist",
          "Das bedeutet mir unglaublich viel. Ich hoffe, ich kann dir das mal zurückgeben.",
        ],
      ),
      group(
        "Kurz",
        [
          "Vielen lieben Dank",
          "Du hast mir sehr geholfen. Du hast was gut bei mir.",
        ],
        [
          "Danke dir",
          "Das war richtig nett von dir. Ich weiß das wirklich zu schätzen.",
        ],
        [
          "Du bist ein Schatz",
          "Tausend Dank für deine Hilfe. Ohne dich wäre ich aufgeschmissen gewesen.",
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
          "Gute Besserung",
          "Ich denke an dich und hoffe, dass es dir bald wieder besser geht. Fühl dich gedrückt.",
        ],
        [
          "Werd schnell wieder gesund",
          "Ruh dich aus und nimm dir die Zeit, die du brauchst. Wenn ich etwas für dich tun kann, sag Bescheid.",
        ],
        [
          "Alles Gute für dich",
          "Ich wünsche dir viel Kraft und drücke dir ganz fest die Daumen. Du schaffst das.",
        ],
      ),
      group(
        "Freundschaft",
        [
          "Gute Besserung, du",
          "Soll ich dir etwas einkaufen oder vorbeibringen? Sag einfach, was du brauchst.",
        ],
        [
          "Komm bald wieder auf die Beine",
          "Ohne dich ist es langweilig. Lass dich gut pflegen und schlaf viel.",
        ],
        [
          "Kopf hoch",
          "Das wird wieder. Ich melde mich die Tage bei dir, und wenn du reden magst, ruf an.",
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
          "Mein herzliches Beileid",
          "Es tut mir unendlich leid. Ich wünsche dir viel Kraft für die kommende Zeit und bin für dich da.",
        ],
        [
          "In stiller Anteilnahme",
          "Mir fehlen die Worte. Ich denke an dich und drücke dich ganz fest.",
        ],
        [
          "Ich bin in Gedanken bei dir",
          "Es tut mir so leid. Wenn du reden möchtest oder etwas brauchst, melde dich jederzeit bei mir.",
        ],
      ),
      group(
        "Erinnerung",
        [
          "Herzliches Beileid",
          "Ich denke an euch und wünsche euch viel Kraft. Die schönen Erinnerungen bleiben für immer.",
        ],
        [
          "In liebevoller Erinnerung",
          "Ein lieber Mensch ist gegangen. Ich trauere mit und wünsche viel Kraft für diese schwere Zeit.",
        ],
        [
          "Ich trauere mit euch",
          "Es tut mir von Herzen leid. Wenn ich euch etwas abnehmen kann, sagt mir bitte Bescheid.",
        ],
      ),
    ],
  },
];
