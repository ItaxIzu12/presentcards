// Text library of the occasions area: occasion → language → topic → tones.
// Birthday texts live in wishes.ts and never appear here. The rules are the
// same: plain and personal, no invented memories, no exclamation marks.
// scripts/check_wishes.py checks both files.
import { group, occasions, type Group } from "./wishes";
import type { Language, OccasionKind } from "./app/occasion-cards";

/** Texts on one subject. Most occasions have one, "custom" has many. */
export type Topic = { name: string; groups: Group[] };
export type TextSet = { topics: Topic[]; closings: string[] };

const from = (name: string): Topic => occasions.find((o) => o.name === name)!;
const parents = from("Muttertag & Vatertag").groups;

// By relationship and situation, next to the tones each occasion already has.
const christmasTeam = group(
  "Kollegial",
  [
    "Frohe Weihnachten aus dem Team",
    "Danke für ein Jahr, in dem ich gern mit dir gearbeitet habe. Klapp den Rechner zu und lass ihn bis Januar zu.",
  ],
  [
    "Schöne Feiertage",
    "Alles, was jetzt noch offen ist, darf es bis zum neuen Jahr bleiben. Genieß die freien Tage.",
  ],
  [
    "Zum Jahresende",
    "Vielen Dank für die gute Zusammenarbeit. Ich wünsche dir und den Menschen, die dir nahestehen, ein ruhiges Fest.",
  ],
);
const christmasQuiet = group(
  "Nach einem schweren Jahr",
  [
    "Ein stiller Weihnachtsgruß",
    "Weihnachten kann schwer sein, wenn jemand oder etwas fehlt. Ich denke an dich. Wenn du nicht allein sein möchtest, ruf mich an.",
  ],
  [
    "An Weihnachten bei dir",
    "In Gedanken jedenfalls. Du musst nicht in Stimmung sein und nichts vorbereiten.",
  ],
  [
    "Ruhige Tage für dich",
    "Ich hoffe, zwischen den Feiertagen findest du etwas, das dir guttut, und wenn es nur ein Spaziergang ist.",
  ],
);
const newyearQuiet = group(
  "Nach einem schweren Jahr",
  [
    "Auf ein leichteres Jahr",
    "Das alte hat dir viel abverlangt. Ich hoffe, das neue geht sanfter mit dir um, und ich bin da, wenn du mich brauchst.",
  ],
  [
    "Ein leiser Neujahrsgruß",
    "Keine Vorsätze, keine großen Pläne. Ich wünsche dir für den Anfang nur ein paar gute Tage hintereinander.",
  ],
  [
    "Schritt für Schritt",
    "Ein neuer Kalender macht nicht alles neu. Aber du gehst nicht allein hinein.",
  ],
);
const newyearTeam = group(
  "Kollegial",
  [
    "Ein gutes neues Jahr",
    "Auf spannende Aufgaben, kurze Besprechungen und genug Urlaub. Ich freue mich darauf, weiter mit dir zu arbeiten.",
  ],
  [
    "Willkommen zurück im Januar",
    "Das Postfach ist voll, der Kaffee ist heiß. Lass es langsam angehen.",
  ],
  [
    "Auf ein weiteres Jahr",
    "Danke für die gute Zusammenarbeit in den letzten Monaten. Für die nächsten zwölf wünsche ich dir Gesundheit und ruhige Freitage.",
  ],
);
const marriageFamily = group(
  "Familie",
  [
    "Für euch zwei, von der Familie",
    "Heute wächst unsere Familie, und ich freue mich über jeden, der dazukommt. Willkommen, und alles Liebe euch beiden.",
  ],
  [
    "Ihr zwei",
    "Ich habe mir für dich immer jemanden gewünscht, bei dem du zu Hause bist. Schön, dass du diesen Menschen gefunden hast.",
  ],
  [
    "Mit Freude und einem Taschentuch",
    "Falls ich heute weine, liegt es nicht am Wind. Ich hab euch lieb.",
  ],
);
const marriageTeam = group(
  "Kollegial",
  [
    "Herzlichen Glückwunsch zur Hochzeit",
    "Wir halten hier die Stellung. Genießt euren Tag und die Zeit danach, und bringt uns ein Foto mit.",
  ],
  [
    "Alles Gute zur Vermählung",
    "Für euren gemeinsamen Weg die besten Wünsche von allen, die dich sonst nur mit Kaffeetasse kennen.",
  ],
  [
    "Auf euch beide",
    "Viel Freude an eurem großen Tag, und danach ein paar Wochen, in denen niemand etwas von euch will.",
  ],
);
const grandparents = group(
  "Großeltern",
  [
    "Auch für dich ist heute",
    "Du hast schon die nächste Generation mit großgezogen und tust so, als wäre das nichts. Danke dafür.",
  ],
  [
    "Für dich, von deinem Enkelkind",
    "Bei dir darf ich so lange sitzen bleiben, wie ich will. Hab einen schönen Tag.",
  ],
  [
    "Ein Gruß an dich",
    "Ich denke heute an dich und freue mich auf den nächsten Besuch. Den Kuchen bringe diesmal ich mit.",
  ],
);
const chosenFamily = group(
  "Wie ein Elternteil",
  [
    "Weil du da bist",
    "Du müsstest dich nicht um mich kümmern, und du tust es trotzdem. Deshalb bekommst du heute auch eine Karte.",
  ],
  [
    "Danke, dass du mich aufgenommen hast",
    "In deiner Familie fühle ich mich willkommen. Das liegt vor allem an dir.",
  ],
  [
    "Heute auch für dich",
    "Familie ist, wer nachfragt, ob man gut angekommen ist. Danke, dass du das tust.",
  ],
);
const christmasTeamEn = group(
  "For colleagues",
  [
    "Happy holidays from the team",
    "Thank you for a year I've enjoyed working with you. Close the laptop and leave it closed until January.",
  ],
  [
    "Enjoy the break",
    "Whatever is still open can stay open until the new year. Have a restful few days.",
  ],
  [
    "At the end of the year",
    "Thank you for working together so well. I wish you and the people close to you a peaceful holiday.",
  ],
);
const christmasQuietEn = group(
  "After a hard year",
  [
    "A quiet Christmas note",
    "Christmas can be hard when someone or something is missing. I'm thinking of you. If you'd rather not be alone, call me.",
  ],
  [
    "With you this Christmas",
    "In my thoughts, at least. You don't have to be in the mood or prepare anything.",
  ],
  [
    "Gentle days to you",
    "I hope you find something in these days that does you good, even if it's only a walk.",
  ],
);
const newyearQuietEn = group(
  "After a hard year",
  [
    "To an easier year",
    "The last one asked a lot of you. I hope the new one is kinder, and I'm here when you need me.",
  ],
  [
    "A quiet New Year's note",
    "No resolutions, no big plans. Just a few good days in a row, to begin with.",
  ],
  [
    "One step at a time",
    "A new calendar doesn't make everything new. But you're not walking into it alone.",
  ],
);
const marriageFamilyEn = group(
  "Family",
  [
    "For you two, from the family",
    "Our family is growing today, and I couldn't be happier about it. Welcome, and all my love to you both.",
  ],
  [
    "The two of you",
    "I always hoped you would find someone who feels like home. I'm so glad you did.",
  ],
  [
    "With joy and a handkerchief",
    "If I cry today, it isn't the wind. I love you both.",
  ],
);
const grandparentsEn = group(
  "For grandparents",
  [
    "Today is for you too",
    "You helped raise the next generation as well, and you act as if it were nothing. Thank you.",
  ],
  [
    "From your grandchild",
    "At your place I can stay at the table as long as I like. Have a lovely day.",
  ],
  [
    "A note for you",
    "I'm thinking of you today and looking forward to my next visit. This time I'll bring the cake.",
  ],
);

const some = (tone: string, ...texts: Group["texts"]): Group => ({ tone, texts });

export const occasionTexts: Record<OccasionKind, Record<Language, TextSet>> = {
  christmas: {
    de: {
      topics: [{ name: "Weihnachten", groups: [...from("Weihnachten").groups, christmasTeam, christmasQuiet] }],
      closings: ["Frohe Festtage", "Von Herzen", "Bis bald"],
    },
    en: {
      topics: [
        {
          name: "Christmas",
          groups: [
            group(
              "Warm",
              [
                "Merry Christmas",
                "I hope the next few days are slow ones, with good food, someone to laugh with and nothing on the list that can't wait.",
              ],
              [
                "Thinking of you this Christmas",
                "When you light the candles tonight, picture me at the table for a minute. I'd love to hear how your year has been.",
              ],
              [
                "A Christmas note for you",
                "May there be a comfortable chair, a second helping and no reason to get up early. You've earned a proper rest.",
              ],
            ),
            group(
              "Elegant",
              [
                "Season's greetings",
                "Wishing you quiet hours, warm light and the company of people you're glad to see. Thank you for being part of my year.",
              ],
              [
                "With warm wishes for Christmas",
                "As the year comes to an end, I think of the people who made it better. You are one of them.",
              ],
              [
                "Peace and rest this Christmas",
                "I hope these days bring you some calm, and that the new year begins gently for you.",
              ],
            ),
            christmasTeamEn,
            christmasQuietEn,
          ],
        },
      ],
      closings: ["Warm wishes", "With love", "See you soon"],
    },
  },
  newyear: {
    de: {
      topics: [{ name: "Neujahr", groups: [...from("Neujahr").groups, newyearTeam, newyearQuiet] }],
      closings: ["Auf ein gutes Jahr", "Von Herzen", "Bis bald"],
    },
    en: {
      topics: [
        {
          name: "New Year",
          groups: [
            group(
              "Warm",
              [
                "Happy New Year",
                "I hope this year leaves you more time for the things that usually get squeezed out. I'd be glad to share some of it with you.",
              ],
              [
                "Here's to your year",
                "Nobody knows what the next twelve months will bring. I'm looking forward to hearing about them from you.",
              ],
              [
                "A good start to you",
                "More of what you enjoy, less of what just has to get done. That's what I wish you for this year.",
              ],
            ),
            group(
              "Light-hearted",
              [
                "My one resolution",
                "To have dinner with you more often. I finally picked one I can keep.",
              ],
              [
                "New calendar, same friends",
                "Mine is still empty, so choose a weekend before the dentist does.",
              ],
              [
                "Twelve fresh months",
                "May your free weekends outnumber your good intentions. I have an idea for the first one.",
              ],
            ),
            newyearQuietEn,
          ],
        },
      ],
      closings: ["To a good year", "With love", "See you soon"],
    },
  },
  marriage: {
    de: {
      topics: [{ name: "Hochzeit", groups: [...from("Hochzeit").groups, marriageFamily, marriageTeam] }],
      closings: ["Alles Liebe für euch", "Von Herzen", "Auf euch beide"],
    },
    en: {
      topics: [
        {
          name: "Wedding",
          groups: [
            group(
              "Warm",
              [
                "To the two of you",
                "If it all gets a bit much today, slip away for five minutes, just you two. The party will still be there.",
              ],
              [
                "On your wedding day",
                "I'm so happy for you both. Dance until your shoes hurt, then take them off and carry on.",
              ],
              [
                "With all my love to you both",
                "May you still catch each other's eye across a crowded room many years from now, and know exactly what the other one is thinking.",
              ],
            ),
            group(
              "Elegant",
              [
                "For your life together",
                "I wish you a home where you are both heard, with as much room for your own dreams as for the ones you share.",
              ],
              [
                "Congratulations on your marriage",
                "Patience for the hard days, lightness for all the others, and always something new to discover in each other.",
              ],
              [
                "To your shared path",
                "May your marriage be a place where you can both rest and both grow.",
              ],
            ),
            marriageFamilyEn,
          ],
        },
      ],
      closings: ["All my love to you both", "Yours", "To you two"],
    },
  },
  wedding: {
    de: {
      topics: [
        {
          name: "Hochzeitstag",
          groups: [
            group(
              "Herzlich",
              [
                "Alles Liebe zum Hochzeitstag",
                "Ein Jahr mehr, in dem ihr euch füreinander entschieden habt, auch an den Tagen, an denen es nicht leicht war. Das feiere ich heute gern mit euch.",
              ],
              [
                "Auf euch zwei",
                "Nehmt euch heute Zeit nur für euch. Der Abwasch, die Post und alle anderen dürfen bis morgen warten.",
              ],
              [
                "Schön, dass ihr euch habt",
                "Ich freue mich, dass ihr zusammen seid, und hoffe, ihr habt heute einen Abend ganz nach eurem Geschmack.",
              ],
            ),
            group(
              "Elegant",
              [
                "Zu eurem Hochzeitstag",
                "Auf alles, was ihr miteinander aufgebaut habt, und auf das, was ihr euch noch vorgenommen habt.",
              ],
              [
                "Auf viele weitere gemeinsame Jahre",
                "Mögen sie euch ruhige Morgen bringen, gute Gespräche und immer wieder einen Grund, miteinander anzustoßen.",
              ],
              [
                "Für euren gemeinsamen Weg",
                "Heute ist ein guter Tag, um kurz stehen zu bleiben und zurückzuschauen. Ich wünsche euch, dass euch gefällt, was ihr seht.",
              ],
            ),
            group(
              "Romantisch",
              [
                "Ich würde wieder Ja sagen",
                "Heute, morgen und an jedem Tag, an dem du mich fragst.",
              ],
              [
                "Für dich, zu unserem Tag",
                "Mit dir ist aus vielen kleinen Tagen ein gemeinsames Leben geworden. Ich bin froh, dass es deins und meins ist.",
              ],
              [
                "Noch immer du",
                "Wenn die Tür aufgeht und du nach Hause kommst, freue ich mich. Daran hat sich nichts geändert.",
              ],
            ),
          ],
        },
      ],
      closings: ["Auf euch", "Von Herzen", "In Liebe"],
    },
    en: {
      topics: [
        {
          name: "Wedding anniversary",
          groups: [
            group(
              "Warm",
              [
                "Happy wedding anniversary",
                "Another year of choosing each other, on the easy days and the other ones. I'm glad to celebrate that with you.",
              ],
              [
                "To you two",
                "Take tonight for yourselves. The dishes, the post and the rest of us can wait until tomorrow.",
              ],
              [
                "So good that you have each other",
                "I hope you get an evening exactly the way you both like it.",
              ],
            ),
            group(
              "Romantic",
              [
                "I'd say yes again",
                "Today, tomorrow and on any day you ask me.",
              ],
              [
                "For you, on our day",
                "A lot of small days with you have turned into a life. I'm happy that it's ours.",
              ],
              [
                "Still you",
                "I'm glad every time the door opens and you're home. That hasn't changed.",
              ],
            ),
          ],
        },
      ],
      closings: ["To you both", "With love", "Yours"],
    },
  },
  anniversary: {
    de: {
      topics: [
        {
          name: "Jahrestag",
          groups: [
            ...from("Jahrestag").groups,
            group(
              "Für ein Paar",
              [
                "Auf viele weitere gemeinsame Jahre",
                "Ich freue mich, dass ihr zwei euch gefunden habt. Macht euch heute einen schönen Tag.",
              ],
              [
                "Alles Liebe zu eurem Jahrestag",
                "Ein Jahr mehr zu zweit. Ich hoffe, ihr stoßt heute darauf an und denkt dabei nur an euch.",
              ],
              [
                "Euch beiden alles Gute",
                "Behaltet eure kleinen Gewohnheiten, die niemand sonst versteht. Und erlaubt euch jedes Jahr eine neue.",
              ],
            ),
          ],
        },
      ],
      closings: ["In Liebe", "Von Herzen", "Dein Lieblingsmensch"],
    },
    en: {
      topics: [
        {
          name: "Anniversary",
          groups: [
            group(
              "Romantic",
              [
                "Another year with you",
                "I still want to tell you first when something happens, the big things and the silly ones.",
              ],
              [
                "To us",
                "Whatever we end up doing today, I'm happy as long as you're there.",
              ],
              [
                "Happy anniversary, love",
                "You make ordinary evenings the part of the day I look forward to.",
              ],
            ),
            group(
              "For a couple",
              [
                "To many more years together",
                "I'm glad you two found each other. Have a lovely day, just the way you like it.",
              ],
              [
                "Happy anniversary to you both",
                "One more year side by side. I hope you raise a glass to it tonight.",
              ],
              [
                "All the best to you two",
                "Keep the little habits nobody else understands, and allow yourselves a new one every year.",
              ],
            ),
          ],
        },
      ],
      closings: ["With all my love", "Yours", "To you both"],
    },
  },
  mothersday: {
    de: {
      topics: [
        {
          name: "Muttertag",
          groups: [
            group(
              "Herzlich",
              [
                "Alles Liebe zum Muttertag",
                "Heute sollst du dich um nichts kümmern müssen. Sag mir, worauf du Lust hast, und lass mich den Rest machen.",
              ],
              [
                "Danke, Mama",
                "Für alles, was du getan hast, ohne ein Wort darüber zu verlieren. Ich habe mehr davon bemerkt, als du denkst.",
              ],
              [
                "Für dich, Mama",
                "Dein Rat ist mir wichtig, auch wenn ich ihn nicht immer gleich befolge. Schön, dass ich dich fragen kann.",
              ],
            ),
            some("Dankbar", ...parents[0].texts),
            some("Humorvoll", parents[1].texts[0], parents[1].texts[1], {
              headline: "Zum Muttertag",
              message:
                "Ja, ich habe eine Jacke dabei. Ja, ich habe etwas gegessen. Und ja, ich melde mich, wenn ich angekommen bin. Danke, dass du fragst.",
            }),
            grandparents,
            chosenFamily,
          ],
        },
      ],
      closings: ["Hab dich lieb", "Von Herzen", "Dein Kind"],
    },
    en: {
      topics: [
        {
          name: "Mother's Day",
          groups: [
            group(
              "Warm",
              [
                "Happy Mother's Day",
                "You shouldn't have to look after anything today. Tell me what you feel like doing and leave the rest to me.",
              ],
              [
                "Thank you, Mum",
                "For everything you did without ever mentioning it. I noticed more than you think.",
              ],
              [
                "For you, Mum",
                "I value your advice, even when it takes me a while to follow it. I'm glad I can always ask you.",
              ],
            ),
            group(
              "Light-hearted",
              [
                "On Mother's Day",
                "Yes, I have a jacket. Yes, I've eaten. And yes, I'll text you when I get there. Thank you for asking.",
              ],
              [
                "To the head of the kitchen",
                "I'm cooking today. You may sit down, and you may have opinions.",
              ],
              [
                "You said you don't need anything",
                "So you're getting my time, and cake.",
              ],
            ),
            grandparentsEn,
          ],
        },
      ],
      closings: ["Love you", "With love", "Your child"],
    },
  },
  fathersday: {
    de: {
      topics: [
        {
          name: "Vatertag",
          groups: [
            group(
              "Herzlich",
              [
                "Alles Liebe zum Vatertag",
                "Ich hoffe, du hast heute Zeit für das, was du am liebsten machst. Und wenn du magst, Gesellschaft dabei.",
              ],
              [
                "Danke, Papa",
                "Du machst nicht viele Worte um das, was du für andere tust. Deshalb sage ich es heute: Ich sehe es, und ich bin dir dankbar.",
              ],
              [
                "Für dich, Papa",
                "Wenn ich nicht weiterweiß, überlege ich, was du dazu sagen würdest. Das hilft erstaunlich oft.",
              ],
            ),
            some("Dankbar", ...parents[0].texts),
            some("Humorvoll", parents[1].texts[0], parents[1].texts[2], {
              headline: "Zum Vatertag",
              message:
                "Heute darfst du die Temperatur an der Heizung selbst bestimmen, die Route auch, und niemand sagt etwas zu deinen Witzen.",
            }),
            grandparents,
            chosenFamily,
          ],
        },
      ],
      closings: ["Hab dich lieb", "Von Herzen", "Dein Kind"],
    },
    en: {
      topics: [
        {
          name: "Father's Day",
          groups: [
            group(
              "Warm",
              [
                "Happy Father's Day",
                "I hope you get to do your favourite thing today. And if you'd like company, I'm in.",
              ],
              [
                "Thank you, Dad",
                "You never make much of what you do for other people. So I'll say it today: I see it, and I'm grateful.",
              ],
              [
                "For you, Dad",
                "When I'm stuck, I try to think what you would say. It helps surprisingly often.",
              ],
            ),
            group(
              "Light-hearted",
              [
                "On Father's Day",
                "Today you're in charge of the thermostat and the route, and nobody will say a word about your jokes.",
              ],
              [
                "About all that advice",
                "You were right more often than I admitted. Please don't quote me on it.",
              ],
              [
                "For the family engineer",
                "Whatever is broken can stay broken until tomorrow. Sit down.",
              ],
            ),
            grandparentsEn,
          ],
        },
      ],
      closings: ["Love you", "With love", "Your child"],
    },
  },
  milestone: {
    de: {
      topics: [
        {
          name: "Geschafft",
          groups: [
            group(
              "Herzlich",
              [
                "Du hast es geschafft",
                "Ich freue mich riesig mit dir. Feier das heute, bevor du dir das nächste Ziel suchst.",
              ],
              [
                "Ein großer Tag für dich",
                "Dahinter steckt mehr Arbeit, als die meisten sehen. Sei heute ruhig stolz auf dich, ich bin es auch.",
              ],
              [
                "Darauf stoßen wir an",
                "Du hattest dir das vorgenommen, und jetzt ist es da. Erzähl mir alles, wenn du wieder Luft hast.",
              ],
            ),
            group(
              "Elegant",
              [
                "Herzlichen Glückwunsch",
                "Zu dem, was du erreicht hast, und zu der Ausdauer, die es gebraucht hat.",
              ],
              [
                "Zu diesem besonderen Tag",
                "Etwas Altes ist abgeschlossen, etwas Neues fängt an. Für beides wünsche ich dir alles Gute.",
              ],
              [
                "Mit Respekt und Freude",
                "Ich gratuliere dir herzlich und bin gespannt, wohin dich dein Weg von hier aus führt.",
              ],
            ),
          ],
        },
        from("Prüfung & Abschluss"),
        from("Ruhestand"),
        from("Neues Zuhause"),
        from("Geburt & Taufe"),
      ],
      closings: ["Stolz auf dich", "Von Herzen", "Weiter so"],
    },
    en: {
      topics: [
        {
          name: "Milestone",
          groups: [
            group(
              "Warm",
              [
                "You did it",
                "I'm so happy for you. Celebrate this one before you go looking for the next.",
              ],
              [
                "A big day for you",
                "There's more work behind this than most people will ever see. Be proud today. I am.",
              ],
              [
                "This calls for a toast",
                "You set your mind on it, and here it is. Tell me everything once you've caught your breath.",
              ],
            ),
            group(
              "Elegant",
              [
                "Congratulations",
                "On what you have achieved, and on the patience it took to get here.",
              ],
              [
                "On this special day",
                "One thing is finished and another begins. I wish you all the best for both.",
              ],
              [
                "With great respect",
                "My warmest congratulations. I look forward to seeing where you go from here.",
              ],
            ),
          ],
        },
      ],
      closings: ["Proud of you", "With love", "Onwards"],
    },
  },
  nameday: {
    de: {
      topics: [
        {
          name: "Namenstag",
          groups: [
            group(
              "Herzlich",
              [
                "Alles Liebe zum Namenstag",
                "Dein Name steht heute im Kalender, und ich nehme das gern als Anlass, dir zu schreiben. Hab einen schönen Tag.",
              ],
              [
                "Heute ist dein Tag",
                "Ein kleiner Gruß zu deinem Namenstag. Gönn dir etwas Gutes, am besten mit Sahne.",
              ],
              [
                "Ich denke an dich",
                "Zum Namenstag wünsche ich dir einen Tag, an dem dich jemand zum Lachen bringt.",
              ],
            ),
            group(
              "Elegant",
              [
                "Zum Namenstag alles Gute",
                "Ich wünsche dir einen Tag in angenehmer Gesellschaft und ein wenig Zeit nur für dich.",
              ],
              [
                "Herzliche Grüße zum Namenstag",
                "Möge dir der heutige Tag etwas Schönes bringen, mit dem du nicht gerechnet hast.",
              ],
              [
                "Zu deinem Ehrentag",
                "Ein Name wird erst durch den Menschen besonders, der ihn trägt. Alles Gute für dich.",
              ],
            ),
          ],
        },
      ],
      closings: ["Alles Liebe", "Von Herzen", "Bis bald"],
    },
    en: {
      topics: [
        {
          name: "Name day",
          groups: [
            group(
              "Warm",
              [
                "Happy name day",
                "Your name is in the calendar today, which is a good excuse to write to you. Have a lovely day.",
              ],
              [
                "Today is your day",
                "A small note for your name day. Treat yourself to something good.",
              ],
              [
                "Thinking of you today",
                "I hope someone makes you laugh on your name day.",
              ],
            ),
            group(
              "Elegant",
              [
                "Best wishes on your name day",
                "May you spend it in good company, with a little time just for yourself.",
              ],
              [
                "Warm greetings on your name day",
                "I hope today brings you something nice that you didn't see coming.",
              ],
              [
                "To you, on your name day",
                "It takes a person to make a name special. All the best to you.",
              ],
            ),
          ],
        },
      ],
      closings: ["All the best", "With love", "See you soon"],
    },
  },
  custom: {
    de: {
      topics: [
        {
          name: "Ein Gruß",
          groups: [
            group(
              "Ruhig",
              [
                "Ich denke an dich",
                "Ich weiß, welcher Tag heute ist. Du musst nicht antworten, ich wollte dir nur schreiben.",
              ],
              [
                "Ein Gruß für dich",
                "Heute bin ich in Gedanken bei dir. Wenn du reden möchtest, ruf mich an.",
              ],
              [
                "An diesem Tag",
                "Ich hoffe, du hast heute Menschen um dich, die dir guttun.",
              ],
            ),
            group(
              "Fröhlich",
              [
                "Ein Tag zum Feiern",
                "Ich habe mir das Datum gemerkt und freue mich mit dir. Mach dir einen schönen Tag.",
              ],
              [
                "Heute wird angestoßen",
                "Auf dich und auf diesen Tag. Heb mir ein Stück Kuchen auf.",
              ],
              [
                "Alles Gute für heute",
                "Ich wünsche dir einen Tag, an den du gern zurückdenkst.",
              ],
            ),
          ],
        },
        from("Valentinstag"),
        from("Ostern"),
        from("Mondneujahr"),
        from("Dankeschön"),
        from("Gute Besserung"),
        from("Beileid"),
      ],
      closings: ["Von Herzen", "In Gedanken bei dir", "Bis bald"],
    },
    en: {
      topics: [
        {
          name: "A note",
          groups: [
            group(
              "Quiet",
              [
                "I'm thinking of you",
                "I know what day it is. You don't have to reply, I just wanted to write.",
              ],
              [
                "A note for you",
                "You're on my mind today. If you feel like talking, call me.",
              ],
              [
                "On this day",
                "I hope you have people around you who do you good.",
              ],
            ),
            group(
              "Cheerful",
              [
                "A day to celebrate",
                "I made a note of the date, and I'm happy for you. Have a wonderful day.",
              ],
              [
                "Here's to today",
                "To you, and to this day. Save me a slice of cake.",
              ],
              [
                "All the best for today",
                "I hope it's one you'll enjoy looking back on.",
              ],
            ),
          ],
        },
      ],
      closings: ["With love", "In my thoughts", "See you soon"],
    },
  },
};
