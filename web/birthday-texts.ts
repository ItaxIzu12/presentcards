// Birthday texts for several senders and for several people who celebrate
// together. Each is written for its form, nothing is turned from one form into
// another. The texts for one sender and one person are in wishes.ts.
import { group, type Group } from "./wishes";

/** Several senders, one person: "wir" and "du". */
export const birthdayWe: Group[] = [
  group(
    "Herzlich",
    [
      "Alles Liebe zum Geburtstag",
      "Wir denken heute an dich und hoffen, du hast einen richtig schönen Tag. Bleib gesund und lass dich feiern.",
    ],
    [
      "Schön, dass es dich gibt",
      "Von uns allen die liebsten Grüße zum Geburtstag. Wir freuen uns, wenn wir dich bald wieder in den Arm nehmen können.",
    ],
    [
      "Heute feiern wir dich",
      "Für dein neues Lebensjahr wünschen wir dir Gesundheit, gute Laune und viele Tage, an denen einfach alles passt.",
    ],
  ),
  group(
    "Familie",
    [
      "Alles Liebe von uns allen",
      "Wir sind froh, dass du zu uns gehörst. Hab einen schönen Geburtstag und lass dich heute verwöhnen.",
    ],
    [
      "Zum Geburtstag viel Liebe",
      "Du bist uns wichtig, heute und an jedem anderen Tag. Wir drücken dich ganz fest.",
    ],
    [
      "Unser Geburtstagskind",
      "Die ganze Familie denkt heute an dich. Genieß deinen Tag, und heb uns bitte ein Stück Kuchen auf.",
    ],
  ),
  group(
    "Freundschaft",
    [
      "Alles Gute von uns",
      "Wir haben dich sehr gern und stoßen heute auf dich an. Auf ein Jahr, das dir guttut.",
    ],
    [
      "Auf dich",
      "Bleib genau so, wie du bist. Wir freuen uns aufs nächste Wiedersehen mit dir.",
    ],
    [
      "Heute ist dein Tag",
      "Feier schön und lass es dir gut gehen. Wir sind in Gedanken dabei und heben das Glas auf dich.",
    ],
  ),
  group(
    "Humorvoll",
    [
      "Wieder ein Jahr, steht dir gut",
      "Wir haben zusammengelegt und das Beste besorgt, was es gibt: ganz viele gute Wünsche. Der Kuchen ist deine Sache.",
    ],
    [
      "Wir haben nachgezählt",
      "Es sind mehr Kerzen als letztes Jahr. Puste kräftig, wir halten Abstand und gratulieren dir von Herzen.",
    ],
    [
      "Glückwunsch vom ganzen Haufen",
      "Wir waren uns selten so einig: Du sollst heute einen großartigen Geburtstag haben.",
    ],
  ),
  group(
    "Kollegial",
    [
      "Alles Gute zum Geburtstag",
      "Das ganze Team gratuliert dir herzlich. Hab einen schönen Tag und nach der Arbeit einen noch schöneren Abend.",
    ],
    [
      "Herzlichen Glückwunsch vom Team",
      "Wir arbeiten gern mit dir zusammen und wünschen dir ein gesundes, gutes neues Lebensjahr.",
    ],
    [
      "Geburtstagsgrüße aus dem Team",
      "Lass heute ruhig etwas liegen und feier schön. Wir wünschen dir alles Gute.",
    ],
  ),
  group(
    "Schlicht",
    [
      "Herzlichen Glückwunsch",
      "Wir gratulieren dir zum Geburtstag und wünschen dir alles Gute.",
    ],
    [
      "Zum Geburtstag alles Gute",
      "Wir denken an dich. Hab einen schönen Tag und ein gutes neues Lebensjahr.",
    ],
    [
      "Viele Grüße zum Geburtstag",
      "Gesundheit, Glück und Zeit für schöne Dinge, das wünschen wir dir.",
    ],
  ),
];

/** One sender, several people: "ich" and "ihr". */
export const birthdaySeveral: Group[] = [
  group(
    "Herzlich",
    [
      "Alles Liebe zu eurem Geburtstag",
      "Ich denke heute an euch und hoffe, ihr habt einen wunderschönen Tag. Lasst euch feiern.",
    ],
    [
      "Schön, dass es euch gibt",
      "Bleibt gesund und genau so, wie ihr seid. Ich drücke euch ganz fest.",
    ],
    [
      "Heute seid ihr dran",
      "Für euer neues Lebensjahr Gesundheit, Glück und viele Gründe zum Lachen. Das wünsche ich euch von Herzen.",
    ],
  ),
  group(
    "Elegant",
    [
      "Herzlichen Glückwunsch, ihr Lieben",
      "Ich stoße heute auf euch an. Möge das neue Lebensjahr euch vieles bringen, worauf ihr euch freut.",
    ],
    [
      "Die besten Wünsche zum Geburtstag",
      "Euch einen schönen Tag mit lieben Menschen und ein Jahr mit vielen guten Momenten.",
    ],
    [
      "Alles Gute für euch",
      "Gesundheit, Zuversicht und Zeit füreinander, mehr braucht ein gutes Jahr kaum. Ich wünsche euch reichlich davon.",
    ],
  ),
  group(
    "Humorvoll",
    [
      "Gemeinsam feiert es sich besser",
      "Ein Datum, mehrere Geburtstage, hoffentlich auch mehrere Kuchen. Ich gratuliere euch von Herzen.",
    ],
    [
      "Teilen könnt ihr ja",
      "Den Tag müsst ihr euch teilen, die guten Wünsche nicht. Jeder von euch bekommt die volle Portion.",
    ],
    [
      "Kerzen in rauen Mengen",
      "Stellt vorsichtshalber einen Eimer Wasser neben die Torte. Alles Gute euch und feiert schön.",
    ],
  ),
];

/** Several senders, several people: "wir" and "ihr". */
export const birthdaySeveralWe: Group[] = [
  group(
    "Herzlich",
    [
      "Alles Liebe zu eurem Geburtstag",
      "Wir denken heute an euch und wünschen euch einen wunderschönen Tag. Lasst euch feiern.",
    ],
    [
      "Schön, dass es euch gibt",
      "Von uns allen die liebsten Grüße. Bleibt gesund, und bis hoffentlich ganz bald.",
    ],
    [
      "Heute feiern wir euch",
      "Für euer neues Lebensjahr wünschen wir euch Gesundheit, Glück und viel Zeit miteinander.",
    ],
  ),
  group(
    "Elegant",
    [
      "Herzlichen Glückwunsch",
      "Wir stoßen heute auf euch an. Möge das neue Lebensjahr so werden, wie ihr es euch wünscht.",
    ],
    [
      "Die besten Wünsche für euch",
      "Zu eurem Geburtstag gratulieren wir von Herzen und wünschen euch ein gutes, gesundes Jahr.",
    ],
    [
      "Alles Gute zu eurem Geburtstag",
      "Wir wünschen euch einen schönen Tag mit lieben Menschen und viele gute Momente im neuen Jahr.",
    ],
  ),
  group(
    "Kollegial",
    [
      "Herzlichen Glückwunsch vom Team",
      "Wir gratulieren euch zum Geburtstag und wünschen euch einen schönen Tag und einen frühen Feierabend.",
    ],
    [
      "Alles Gute euch",
      "Schön, dass ihr dabei seid. Das ganze Team wünscht euch ein gutes neues Lebensjahr.",
    ],
    [
      "Geburtstagsgrüße für euch",
      "Lasst euch heute feiern, die Arbeit kann warten. Alles Gute von uns.",
    ],
  ),
];

/** Several senders and "Sie", whether for one person or several. */
export const birthdayFormalWe: Group[] = [
  group(
    "Höflich",
    [
      "Herzlichen Glückwunsch zum Geburtstag",
      "Wir wünschen Ihnen einen schönen Tag und für das neue Lebensjahr Gesundheit, Glück und viel Freude.",
    ],
    [
      "Alles Gute zum Geburtstag",
      "Zu Ihrem Geburtstag gratulieren wir Ihnen herzlich und wünschen Ihnen ein gutes, gesundes Jahr.",
    ],
    [
      "Die besten Wünsche zum Geburtstag",
      "Möge das neue Lebensjahr Ihnen viel Gutes bringen. Wir denken heute an Sie.",
    ],
  ),
  group(
    "Geschäftlich",
    [
      "Herzliche Glückwünsche vom ganzen Team",
      "Wir danken Ihnen für die gute Zusammenarbeit und wünschen Ihnen zum Geburtstag alles Gute.",
    ],
    [
      "Zum Geburtstag die besten Wünsche",
      "Das gesamte Team gratuliert Ihnen und wünscht Ihnen Gesundheit, Erfolg und einen schönen Tag.",
    ],
    [
      "Wir gratulieren Ihnen herzlich",
      "Für das neue Lebensjahr alles Gute. Wir freuen uns auf die weitere Zusammenarbeit mit Ihnen.",
    ],
  ),
];

/** English has one "you", so only the sender makes a difference. */
export const birthdayWeEn: Group[] = [
  group(
    "Warm",
    [
      "Happy birthday from all of us",
      "We're thinking of you today and hope it's a lovely one. Have a wonderful year ahead.",
    ],
    [
      "Today is all about you",
      "We're so glad to have you in our lives. Enjoy your day and have a slice of cake for us.",
    ],
    [
      "Happy birthday with love",
      "Sending you a big hug from all of us. We hope the year ahead is kind to you.",
    ],
  ),
  group(
    "For a colleague",
    [
      "Happy birthday from the team",
      "We enjoy working with you and hope you have a great day. All the best for the year ahead.",
    ],
    [
      "Best wishes from all of us",
      "Have a lovely birthday, and leave the rest of the inbox until tomorrow. We'll manage.",
    ],
    [
      "Many happy returns",
      "The whole team wishes you a good day and a healthy, happy year.",
    ],
  ),
];
