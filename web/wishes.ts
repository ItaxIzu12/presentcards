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
      "Zum Geburtstag alles Gute",
      "Für dein neues Jahr hoffe ich auf viel Zeit für das, was dir guttut, und auf Menschen um dich, die sich mitfreuen, wenn du etwas Eigenes wagst.",
    ],
    [
      "Für dein neues Lebensjahr",
      "Auf Begegnungen, die dich neugierig machen, und Gespräche, die noch lange nachklingen. Auf eines davon mit dir freue ich mich schon.",
    ],
    [
      "Auf dich und dieses Jahr",
      "Ich wünsche dir Abende, an denen du das Licht erst spät einschaltest, weil das Gespräch so gut ist, und Morgen, an denen dich nichts drängt. Heute stoße ich in Gedanken auf dich an.",
    ],
  ),
  group(
    "Herzlich",
    [
      "Schön, dass es dich gibt",
      "Ich sage es dir viel zu selten: Ich bin wirklich gern mit dir zusammen. Heute steht es hier, schwarz auf weiß.",
    ],
    [
      "Von Herzen alles Liebe",
      "Wenn du im nächsten Jahr etwas zu feiern hast, feiere ich gern mit dir. Und wenn es dir mal nicht gut geht und du jemanden zum Reden brauchst, bin ich genauso gern da.",
    ],
    [
      "Alles Liebe zu deinem Tag",
      "Ich habe überlegt, was ich dir schreibe, und bin beim Einfachsten geblieben: Ich mag dich sehr. Hab einen Tag mit Menschen, denen es genauso geht.",
    ],
  ),
  group(
    "Freundschaft",
    [
      "Auf unsere Freundschaft",
      "Auch wenn wir uns eine Weile nicht sehen, bleibt es zwischen uns leicht. Trotzdem hätte ich nichts dagegen, wenn die Pausen in diesem Jahr kürzer werden.",
    ],
    [
      "Zu deinem Geburtstag",
      "Bei dir kann ich auch mal sagen, dass es mir gerade nicht gut geht. Du hörst zu und lässt mir Zeit. Ich hoffe, du weißt, dass du das bei mir genauso kannst.",
    ],
    [
      "Für meine liebste Gesellschaft",
      "Mit dir ist sogar ein verregneter Nachmittag ein guter. Ich hoffe, dein neues Jahr hält ein paar davon für uns frei.",
    ],
  ),
  group(
    "Familie",
    [
      "Zum Geburtstag eine Umarmung",
      "Am liebsten sitze ich noch mit dir am Tisch, wenn längst alle fertig sind. Davon hätte ich in diesem Jahr gern mehr.",
    ],
    [
      "Heute denke ich an dich",
      "Ich bin froh, dass du zu meiner Familie gehörst. Für dein neues Lebensjahr wünsche ich dir vor allem Zeit für das, was du selbst schon lange machen möchtest. Erzähl mir beim nächsten Mal davon.",
    ],
    [
      "Für dich, von uns allen",
      "Sonst kümmerst du dich um alle anderen. Heute drehen wir den Spieß um: Lehn dich zurück, lass dich feiern und überlass das Aufräumen ausnahmsweise uns.",
    ],
  ),
  group(
    "Romantisch",
    [
      "Für dich, mein Herz",
      "Manchmal passiert mir mitten am Tag etwas ganz Kleines, und mein erster Gedanke ist, dass ich es dir erzählen will.\n\nIch liebe dich.",
    ],
    [
      "Alles Gute, mein Schatz",
      "Wenn du von etwas erzählst, das dich begeistert, vergisst du alles andere, und ich höre dir gern dabei zu. Ich bin gespannt, was es in diesem Jahr sein wird.",
    ],
    [
      "Noch ein Jahr an deiner Seite",
      "Ich weiß inzwischen, wie du deinen Kaffee trinkst, wann du leise wirst und worüber du am lautesten lachst. Und trotzdem überraschst du mich immer noch. Alles Gute, mein Liebling.",
    ],
  ),
  group(
    "Humorvoll",
    [
      "Auf ein langes Frühstück",
      "Hoffentlich dauert dein Geburtstagsfrühstück so lange, dass man direkt zum Kuchen übergehen kann. Falls du dabei Gesellschaft brauchst: Ich hätte Zeit.",
    ],
    [
      "Herzlichen Glückwunsch",
      "Mit dir gehe ich am liebsten „nur kurz“ einen Kaffee trinken. Drei Stunden später stehen wir dann noch eine halbe Stunde vor der Tür und reden weiter. Wann machen wir das wieder?",
    ],
    [
      "Ein Jahr weiser",
      "Man sagt, mit jedem Jahr wird man weiser. Bei dir merkt man davon zum Glück wenig, du bist immer noch für jeden Unsinn zu haben. Bleib genau so.",
    ],
  ),
  group(
    "Runder Geburtstag",
    [
      "Auf dieses besondere Jahr",
      "Ein runder Geburtstag ist ein guter Moment, kurz stehen zu bleiben und zu sehen, was du alles schon geschafft hast. Ich sehe eine ganze Menge, und ich bin stolz, dich zu kennen.",
    ],
    [
      "Zu deinem großen Tag",
      "Fürs neue Jahrzehnt hoffe ich auf genau die richtige Mischung aus Vertrautem und Neuem. Und heute auf einen Abend, an dem alle da sind, die dir wichtig sind.",
    ],
    [
      "Auf die nächsten zehn Jahre",
      "Behalte deine Neugier und gönn dir ein bisschen mehr Zeit zum Durchatmen. Für alles andere hast du jetzt ein ganzes Jahrzehnt.",
    ],
  ),
  group(
    "Kollegial",
    [
      "Alles Gute zum Geburtstag",
      "Mit dir im Team zu arbeiten, macht auch die vollen Wochen leichter. Ich wünsche dir einen Tag ohne Termine und ein Jahr mit vielen Erfolgen, die du richtig feiern kannst.",
    ],
    [
      "Herzlichen Glückwunsch von uns",
      "Danke, dass man dich fragen kann, wenn etwas festhängt. Heute lassen wir dich damit in Ruhe und kümmern uns um den Kuchen.",
    ],
    [
      "Für einen schönen Tag",
      "Heute soll dein Postfach still bleiben, und den Tag verbringst du hoffentlich mit Menschen, die dir guttun. Alles Gute für dein neues Jahr.",
    ],
  ),
  group(
    "Schlicht",
    ["Alles Gute zum Geburtstag", "Hab einen schönen Tag. Ich denke an dich."],
    ["Für dich, heute", "Bleib gesund und lass es dir gut gehen."],
    [
      "Einen lieben Gruß",
      "Mehr als ein paar Zeilen braucht es nicht: Schön, dass es dich gibt, und alles Gute für dein neues Jahr.",
    ],
  ),
  group(
    "Für zwei oder mehr",
    [
      "Alles Gute euch beiden",
      "Zwei Geburtstage, eine Karte. Der Kuchen darf trotzdem doppelt so groß sein.",
    ],
    [
      "Herzlichen Glückwunsch, ihr Lieben",
      "Ich denke heute an euch und hoffe, ihr feiert so, wie es euch gefällt.",
    ],
    [
      "Auf euch",
      "Einer von euch bläst die Kerzen aus, der andere schneidet an. Wer was macht, klärt ihr unter euch.",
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
          "Alles Liebe, Mama",
          "Heute kümmert sich mal jemand um dich. Setz dich hin, lass dir den Kaffee bringen und tu so, als hättest du die Krümel nicht gesehen.",
        ],
        [
          "Für dich, Mama",
          "Ich bin froh, dass ich dich anrufen kann, wenn etwas Schönes passiert, und auch, wenn etwas schiefgeht. Hab einen Geburtstag, der dir gehört.",
        ],
        [
          "Zu deinem Geburtstag, Mama",
          "Je älter ich werde, desto besser verstehe ich, was du alles nebenbei geschafft hast. Danke. Und jetzt leg bitte die Schürze weg.",
        ],
      ),
      group(
        "Vater",
        [
          "Alles Gute, Papa",
          "Du sagst wahrscheinlich wieder, dass du nichts brauchst. Dann nimm wenigstens das hier: Ich hab dich lieb, und ich bin stolz auf dich.",
        ],
        [
          "Für dich, Papa",
          "Bei vielem, was ich heute kann, habe ich dir irgendwann zugeschaut. Danke dafür. Lass es dir heute gut gehen.",
        ],
        [
          "Zu deinem Geburtstag, Papa",
          "Heute hast du bei allem das letzte Wort: beim Essen, bei der Musik und bei der Frage, wann Schluss ist.",
        ],
      ),
      group(
        "Geschwister",
        [
          "Auf dich",
          "Niemand sonst weiß so genau, wie es bei uns zu Hause war. Ich bin froh, dass ich das mit dir teile.",
        ],
        [
          "Alles Gute, du Nervensäge",
          "Ich hätte mir dich nicht aussuchen können. Inzwischen würde ich es tun. Feier schön, und heb mir ein Stück Kuchen auf.",
        ],
        [
          "Für dich, von mir",
          "Wir hören uns mal mehr und mal weniger, aber auf dich ist Verlass. Auf mich auch, das wollte ich dir heute noch mal schreiben.",
        ],
      ),
      group(
        "Großeltern",
        [
          "Von Herzen alles Gute",
          "Ich schicke dir eine feste Umarmung und freue mich auf den nächsten Nachmittag bei dir. Du erzählst, ich höre zu.",
        ],
        [
          "Für dich zum Geburtstag",
          "Deine Geschichten von früher höre ich gern, auch die, die ich schon kenne. Bleib gesund und lass dich heute verwöhnen.",
        ],
        [
          "Ein lieber Gruß zu deinem Tag",
          "Ich hoffe, heute klingelt oft das Telefon und der Kuchen reicht für alle, die vorbeikommen.",
        ],
      ),
      group(
        "Tochter oder Sohn",
        [
          "Für mein Kind",
          "Egal, wie groß du bist und wo du gerade steckst: Hier ist immer ein Platz für dich. Ich hab dich lieb.",
        ],
        [
          "Ich bin stolz auf dich",
          "Nicht wegen der Noten, der Arbeit oder sonst etwas, das man vorzeigen kann. Einfach so. Hab einen wunderbaren Geburtstag.",
        ],
        [
          "Zu deinem neuen Lebensjahr",
          "Geh deinen Weg, auch wenn ich manchmal frage, ob du dir sicher bist. Ich frage, weil du mir wichtig bist, und ich stehe hinter dir.",
        ],
      ),
      group(
        "Patenkind",
        [
          "Für mein Patenkind",
          "Es ist schön zu sehen, was für ein Mensch du wirst. Wenn du mal jemanden brauchst, der nicht deine Eltern ist, ruf mich an.",
        ],
        [
          "Alles Liebe zum Geburtstag",
          "Heute darfst du dir etwas aussuchen, das wir zusammen machen. Ich halte mir einen Tag dafür frei.",
        ],
        [
          "Einen großen Glückwunsch",
          "Bleib so neugierig. Und frag weiter nach, auch wenn die Erwachsenen keine Antwort haben.",
        ],
      ),
      group(
        "Geschwister, mit Humor",
        [
          "Glückwunsch zum Älterwerden",
          "Ich habe genau nachgerechnet. Der Abstand zwischen uns bleibt gleich, du kannst also aufhören zu hoffen.",
        ],
        [
          "An mein Lieblingsgeschwister",
          "Verrate den anderen nichts davon. Falls es keine anderen gibt, war es ein harter Wettbewerb.",
        ],
        [
          "Alles Gute von mir",
          "Heute darfst du nach vorn sitzen, die Musik aussuchen und das größere Stück nehmen. Morgen gelten wieder die alten Regeln.",
        ],
      ),
      group(
        "Tante oder Onkel",
        [
          "Alles Liebe zum Geburtstag",
          "Schön, dass du zur Familie gehörst. Lass dich heute verwöhnen, am besten mit Nachtisch.",
        ],
        [
          "Ein Gruß aus der Verwandtschaft",
          "Wir sehen uns nicht jede Woche, aber ich freue mich jedes Mal, wenn du dabei bist.",
        ],
        [
          "Für dich zu deinem Tag",
          "Ich hoffe, du hast heute gute Gesellschaft und bekommst am Telefon auch mal jemanden dazwischen.",
        ],
      ),
      group(
        "Schwiegereltern",
        [
          "Herzliche Glückwünsche",
          "Ich fühle mich bei euch zu Hause, und das ist nicht selbstverständlich. Danke dafür, und hab einen schönen Geburtstag.",
        ],
        [
          "Alles Gute von mir",
          "Danke für alles, was du deinem Kind mitgegeben hast. Ich habe jeden Tag etwas davon.",
        ],
        [
          "Für einen schönen Tag",
          "Ich hoffe, du lässt dich heute bedienen. Den Abwasch übernehme ich, auch wenn ich vielleicht den falschen Schrank erwische.",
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
          "Für dich",
          "Bei dir muss ich nichts erklären und nichts vorspielen. Das ist mir viel wert, und heute ist ein guter Tag, um es dir zu sagen.",
        ],
        [
          "Schön, dass wir uns haben",
          "Ich hoffe, dein Jahr wird so, dass du mir ständig etwas erzählen musst. Ich habe Zeit und bringe etwas zu essen mit.",
        ],
        [
          "Auf dich, heute und sowieso",
          "Du bist einer der Menschen, die ich auch nachts anrufen würde. Umgekehrt gilt das genauso, nicht nur an Geburtstagen.",
        ],
      ),
      group(
        "Lange nicht gesehen",
        [
          "Ein Gruß nach langer Zeit",
          "Wir haben länger nichts voneinander gehört. An deinen Geburtstag habe ich trotzdem gedacht. Erzähl mir gern, wie es dir geht.",
        ],
        [
          "Ich denke an dich",
          "Manche Menschen bleiben einem wichtig, auch wenn man sich selten schreibt. Du gehörst für mich dazu. Alles Gute für dich.",
        ],
        [
          "Lass uns mal wieder treffen",
          "Dein Geburtstag ist ein guter Anlass, das nicht länger aufzuschieben. Schlag einen Tag vor, ich richte mich nach dir.",
        ],
      ),
      group(
        "Nachbarschaft",
        [
          "Herzlichen Glückwunsch von nebenan",
          "Schön, dich in der Nähe zu wissen. Falls heute Stühle, Gläser oder Zucker fehlen, klingel einfach.",
        ],
        [
          "Alles Gute von Tür zu Tür",
          "Heute darf es ruhig etwas lauter werden. Von mir kommt keine Beschwerde, höchstens die Frage, ob noch Kuchen da ist.",
        ],
        [
          "Einen schönen Geburtstag",
          "Gute Nachbarschaft merkt man an den kleinen Dingen. Danke dafür, und lass dich heute feiern.",
        ],
      ),
      group(
        "Noch nicht lange bekannt",
        [
          "Alles Gute zu deinem Tag",
          "Wir kennen uns noch nicht lange, aber ich freue mich, dass wir uns begegnet sind. Hab einen schönen Geburtstag.",
        ],
        [
          "Einen guten Start ins neue Lebensjahr",
          "Ich hoffe, du feierst so, wie du es magst, ob groß, klein oder mit einem Buch auf dem Sofa.",
        ],
        [
          "Ein Gruß zum Geburtstag",
          "Kuchen, ein paar gute Gespräche und kein Termin vor zehn Uhr. So stelle ich mir einen gelungenen Tag für dich vor.",
        ],
      ),
      group(
        "Locker",
        [
          "Alles Gute, du",
          "Kein langes Gedicht, nur eine Frage: Wann stoßen wir an? Ich richte mich nach dir und nach dem Kuchen.",
        ],
        [
          "Hoch die Tassen",
          "Ich hoffe, dein Tag hat gutes Essen, gute Musik und niemanden, der nach deinem Alter fragt.",
        ],
        ["Feier schön", "Und wenn du morgen müde bist, war es genau richtig."],
      ),
      group(
        "Bekannte, schlicht",
        [
          "Herzlichen Glückwunsch",
          "Ich habe gesehen, dass du heute Geburtstag hast, und wünsche dir einen angenehmen Tag.",
        ],
        [
          "Alles Gute für dich",
          "Ich freue mich immer, wenn wir uns über den Weg laufen. Auf ein gutes neues Lebensjahr.",
        ],
        [
          "Beste Wünsche zum Geburtstag",
          "Ein kurzer Gruß, damit du heute einen mehr bekommst.",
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
          "Dein Geburtstag, mein Glück",
          "Ich freue mich gerade über vieles, und meistens hat es mit dir zu tun. Heute feiern wir dich.",
        ],
        [
          "Für dich",
          "Ich will noch so viel über dich wissen. Fangen wir damit an, welchen Kuchen du am liebsten magst.",
        ],
        [
          "Schön, dass es dich gibt",
          "Seit du da bist, schaue ich öfter aufs Handy und lächle dabei. Alles Liebe zum Geburtstag.",
        ],
      ),
      group(
        "Viele gemeinsame Jahre",
        [
          "Immer noch am liebsten mit dir",
          "Wir haben Alltag, Einkaufslisten und eine Meinung dazu, wie man die Spülmaschine einräumt. Ich möchte nichts davon mit jemand anderem haben.",
        ],
        [
          "Alles Liebe, mein Mensch",
          "Nach all den Jahren freue ich mich noch, wenn ich deinen Schlüssel in der Tür höre. Heute bleibt der Haushalt liegen, und wir feiern dich.",
        ],
        [
          "Auf dein neues Jahr",
          "Ich liebe dich in den ruhigen Zeiten und in den anderen. Lass uns heute Abend das Telefon ausmachen und lange sitzen bleiben.",
        ],
      ),
      group(
        "Fernbeziehung",
        [
          "Alles Liebe über die Entfernung",
          "Ich wäre heute gern bei dir. Weil das nicht geht, ist diese Karte zuerst da, und ich rufe an, sobald du Zeit hast.",
        ],
        [
          "Heute besonders weit weg",
          "An deinem Geburtstag merke ich jeden Kilometer. Heb mir eine Kerze auf, wir zünden sie an, wenn wir uns wiedersehen.",
        ],
        [
          "Für dich, bis bald",
          "Stell dir vor, ich stehe mit Kuchen vor deiner Tür. Beim nächsten Besuch holen wir genau das nach.",
        ],
      ),
      group(
        "Mit Humor",
        [
          "Alles Liebe, du Wunder",
          "Du hältst es mit mir aus, freiwillig und bei vollem Bewusstsein. Heute bekommst du dafür Frühstück ans Bett. Krümel inklusive.",
        ],
        [
          "Heute gehört dir alles",
          "Die ganze Decke, die Fernbedienung und das letzte Wort. Um Mitternacht hole ich mir die Decke zurück.",
        ],
        [
          "Gutschein für heute",
          "Einmal recht haben, ohne Diskussion. Nicht übertragbar, gültig bis Mitternacht.",
        ],
      ),
      group(
        "Schlicht",
        [
          "Für dich",
          "Ich bin froh, dass es dich gibt, und noch froher, dass du neben mir sitzt.",
        ],
        [
          "Alles Liebe zum Geburtstag",
          "Du bist mir der liebste Mensch. Das gilt auch morgen noch.",
        ],
        [
          "Nur ein paar Worte",
          "Ich liebe dich. Alles andere sage ich dir heute Abend.",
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
          "Alles Gute von uns allen",
          "Heute übernehmen wir. Mach pünktlich Schluss, oder besser noch etwas früher.",
        ],
        [
          "Zum Geburtstag",
          "Es arbeitet sich gut mit dir, auch an den Tagen, an denen alles gleichzeitig kommt. Danke dafür, und feier schön.",
        ],
        [
          "Herzliche Grüße aus dem Team",
          "Für heute steht nur ein Punkt auf der Tagesordnung: Kuchen. Alles andere vertagen wir.",
        ],
      ),
      group(
        "Vorgesetzte",
        [
          "Herzlichen Glückwunsch zum Geburtstag",
          "Danke für dein offenes Ohr und dafür, dass man bei dir nachfragen kann. Hab einen schönen Tag und ein gutes neues Lebensjahr.",
        ],
        [
          "Alles Gute für dich",
          "Ich hoffe, der Kalender lässt dir heute Zeit für die Menschen, die nicht mit dir im Büro sitzen.",
        ],
        [
          "Zum Geburtstag die besten Wünsche",
          "Auf ein Jahr mit guten Entscheidungen, kurzen Besprechungen und einem Urlaub, in dem niemand anruft.",
        ],
      ),
      group(
        "Geschäftlich",
        [
          "Die besten Wünsche zum Geburtstag",
          "Vielen Dank für die gute Zusammenarbeit. Für das neue Lebensjahr wünsche ich dir Gesundheit, Erfolg und genügend freie Tage.",
        ],
        [
          "Herzlichen Glückwunsch und alles Gute",
          "Auf ein erfolgreiches Jahr und darauf, dass neben der Arbeit genug Zeit für alles andere bleibt.",
        ],
        [
          "Mit besten Grüßen zum Geburtstag",
          "Ich freue mich, dass wir miteinander zu tun haben, und wünsche dir heute einen Tag ohne dringende Anrufe.",
        ],
      ),
      group(
        "Mit „Sie“",
        [
          "Herzlichen Glückwunsch zum Geburtstag",
          "Ich danke Ihnen für die angenehme Zusammenarbeit und wünsche Ihnen einen schönen Tag und ein gesundes neues Lebensjahr.",
        ],
        [
          "Die besten Wünsche für Sie",
          "Ich hoffe, Ihr Kalender lässt Ihnen heute Zeit für die Familie, für Freunde oder einfach für einen freien Nachmittag.",
        ],
        [
          "Alles Gute zu Ihrem Geburtstag",
          "Mit Ihnen zu arbeiten ist unkompliziert und verlässlich. Dafür möchte ich mich heute bedanken.",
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
          "Ein Gruß aus der Ferne",
          "Zwischen uns liegt gerade ein ganzes Stück Weg. Heute denke ich trotzdem so an dich, als säßest du mir gegenüber.",
        ],
        [
          "Post von weit her",
          "Ich kann heute nicht mit dir anstoßen, also mache ich es hier für mich, auf dich. Erzähl mir später, wie dein Tag war.",
        ],
        [
          "Bis wir uns wiedersehen",
          "Ich schicke dir eine Umarmung voraus. Die echte bekommst du, sobald ich vor dir stehe.",
        ],
      ),
      group(
        "Schweres Jahr",
        [
          "Ich denke heute an dich",
          "Vielleicht ist dir dieses Jahr nicht nach Feiern. Das ist in Ordnung. Ich bin da, mit Kuchen oder ohne.",
        ],
        [
          "Ein ruhiger Gruß zum Geburtstag",
          "Hinter dir liegt eine schwere Zeit. Für das neue Lebensjahr wünsche ich dir vor allem, dass es leichter wird, Stück für Stück.",
        ],
        [
          "Für dich, ganz ohne Erwartungen",
          "Du musst heute nicht fröhlich sein und auch nicht antworten. Ich wollte nur, dass du weißt, dass jemand an dich denkt.",
        ],
      ),
      group(
        "Krank am Geburtstag",
        [
          "Gefeiert wird später",
          "Heute zählt nur, dass du dich ausruhst. Der Kuchen läuft nicht weg, und ich auch nicht.",
        ],
        [
          "Alles Gute, und werd bald gesund",
          "So hast du dir deinen Geburtstag bestimmt nicht vorgestellt. Sag Bescheid, wenn du etwas brauchst, und schlaf so viel du kannst.",
        ],
        [
          "Ein Geburtstagsgruß ans Bett",
          "Tee statt Sekt, Decke statt Tanzfläche. Wir holen alles nach, sobald du wieder auf den Beinen bist.",
        ],
      ),
      group(
        "Neuanfang",
        [
          "Auf das, was jetzt kommt",
          "Bei dir verändert sich gerade viel. Ich hoffe, dein neues Lebensjahr bringt dir Mut für die ersten Schritte und Geduld für den Rest.",
        ],
        [
          "Ein Geburtstag am Anfang von etwas",
          "Du musst noch nicht wissen, wie alles ausgeht. Ich bin gespannt und drücke dir die Daumen.",
        ],
        [
          "Neues Jahr, neuer Weg",
          "Falls du beim Kistenschleppen, beim Nachdenken oder beim Feiern Hilfe brauchst, melde dich bei mir.",
        ],
      ),
      group(
        "Mit kleinem Kind",
        [
          "Heute geht es um dich",
          "Seit bei euch jemand Kleines mitredet, kommst du selbst oft zuletzt dran. Heute nicht. Alles Liebe zum Geburtstag.",
        ],
        [
          "Ein Geburtstag mit wenig Schlaf",
          "Zwei Stunden Ruhe am Stück, ein warmer Kaffee und jemand, der das Aufräumen übernimmt. Das wäre mein Geschenk, wenn man es einpacken könnte.",
        ],
        [
          "Für dich zwischen Brei und Bauklötzen",
          "Du machst das gut, auch an den Tagen, an denen es sich nicht so anfühlt. Lass dich heute feiern.",
        ],
      ),
    ],
  },
];

export const occasions: Occasion[] = [
  { name: "Geburtstag", groups: wishes },
  {
    name: "Weihnachten",
    groups: [
      group(
        "Herzlich",
        [
          "Frohe Weihnachten",
          "Ich hoffe, du hast ein paar Tage, an denen niemand etwas von dir will und keiner auf die Uhr schaut.",
        ],
        [
          "Ein Weihnachtsgruß für dich",
          "Ich denke gerade an dich und hoffe, du hast es warm, etwas Gutes auf dem Teller und jemanden zum Lachen neben dir.",
        ],
        [
          "Zum Fest an dich gedacht",
          "Wenn bei dir an den Feiertagen die Kerzen brennen, stell dir vor, dass ich kurz mit am Tisch sitze. Ich wünsche dir ruhige Feiertage und einen guten Übergang ins neue Jahr.",
        ],
      ),
      group(
        "Familie",
        [
          "Weihnachten mit euch",
          "Am meisten freue ich mich an Weihnachten darauf, dass wir alle an einem Tisch sitzen und dieselben Geschichten erzählen wie jedes Jahr.",
        ],
        [
          "Auch aus der Ferne",
          "Dieses Weihnachten sind wir nicht zusammen, und das merke ich. Ich schicke dir eine feste Umarmung und freue mich auf den Tag, an dem wir wieder an einem Tisch sitzen.",
        ],
        [
          "Frohe Weihnachten, ihr Lieben",
          "Ich hoffe, bei euch riecht es nach Zimt und von den Plätzchen ist noch etwas übrig. Habt ruhige Tage mit gutem Essen und langen Gesprächen.",
        ],
      ),
      group(
        "Elegant",
        [
          "Besinnliche Feiertage",
          "Ich wünsche dir zum Fest stille Stunden, warmes Licht und Menschen, mit denen du gern zusammen bist. Danke für alles, was du dieses Jahr mit mir geteilt hast.",
        ],
        [
          "Zu Weihnachten alles Gute",
          "Am Ende eines Jahres merke ich, wem ich am meisten verdanke. Du gehörst dazu. Ich wünsche dir ein friedliches Fest und einen leichten Start ins neue Jahr.",
        ],
        [
          "Am Ende des Jahres",
          "Zu Weihnachten denke ich an die Menschen, die mir wichtig sind, also auch an dich. Hab ein frohes Fest.",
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
          "Hoffentlich findest du im neuen Jahr oft Zeit für das, was im Alltag zu kurz kommt. Ein paar dieser Stunden würde ich sehr gern mit dir verbringen.",
        ],
        [
          "Auf das neue Jahr",
          "Ich weiß nicht, was das neue Jahr uns bringt. Aber ich weiß, dass ich mich darauf freue, dir davon zu erzählen und zu hören, wie es dir geht.",
        ],
        [
          "Alles Gute für dein neues Jahr",
          "Für die nächsten zwölf Monate: öfter tun, worauf du Lust hast, und seltener, was nur erledigt werden muss. Auf ein gutes Jahr für dich.",
        ],
      ),
      group(
        "Humorvoll",
        [
          "Mein guter Vorsatz",
          "Im neuen Jahr möchte ich öfter mit dir essen gehen. Endlich mal ein Vorsatz, den ich bestimmt einhalte.",
        ],
        [
          "Auf uns",
          "Ich wünsche dir zwölf Monate mit mehr freien Wochenenden als guten Vorsätzen. Für das erste freie Wochenende hätte ich schon eine Idee.",
        ],
        [
          "Neues Jahr, alte Freundschaft",
          "Ich habe mir vorgenommen, im neuen Jahr pünktlicher zu sein. Falls das bis Februar hält, lade ich dich zum Essen ein. Falls nicht, auch.",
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
          "Alles Gute zum Mondneujahr",
          "Zum neuen Jahr wünsche ich dir und den Menschen, die dir nahestehen, Gesundheit und viele Gelegenheiten, miteinander zu feiern.",
        ],
        [
          "Ein glückliches neues Jahr",
          "Auf einen guten Start ins neue Jahr und endlich Gelegenheit für das, was du schon lange ausprobieren möchtest.",
        ],
        [
          "Für ein gutes neues Jahr",
          "Ich hoffe, das neue Jahr bringt dir volle Tische, ruhige Nächte und gute Nachrichten von den Menschen, die du liebst.",
        ],
      ),
      group(
        "Familie",
        [
          "Zum Frühlingsfest",
          "新年快乐！Ich wünsche euch Gesundheit und Glück. Am liebsten würde ich jetzt mit euch am Tisch sitzen und mir noch eine Portion nehmen.",
        ],
        [
          "Ein Gruß nach Hause",
          "Heute liegen viele Kilometer zwischen uns. Ich denke an euch und freue mich auf den Tag, an dem ich wieder bei euch vor der Tür stehe.",
        ],
        [
          "Für euch zum neuen Jahr",
          "Ich denke an volle Tische, an Teigtaschen, von denen keine wie die andere aussieht, und an das Lachen dazu. Ich wünsche euch ein Jahr voller Gesundheit und solcher Abende.",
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
          "Für dich, heute und sonst auch",
          "Ich brauche eigentlich keinen besonderen Tag, um dir das zu sagen. Aber heute schreibe ich es auf: Ich bin sehr gern mit dir zusammen.",
        ],
        [
          "Mein Lieblingsmensch",
          "Ich mag den Alltag mit dir, sogar den Teil mit dem Einkaufen. Danke, dass du da bist.",
        ],
        [
          "Für dich, mein Herz",
          "Ich mag, wie du mich ansiehst, wenn ich wieder zu viel rede. Und ich mag, dass du trotzdem zuhörst.\n\nIch liebe dich.",
        ],
      ),
      group(
        "Humorvoll",
        [
          "Alles Liebe zum Valentinstag",
          "Ich habe dir keine Rosen gekauft. Dafür überlasse ich dir heute die Fernbedienung und das letzte Stück Schokolade. Größer kann Liebe kaum sein.",
        ],
        [
          "Du und ich",
          "Wir sind nicht immer einer Meinung, zum Beispiel bei der Zahnpastatube. Ich würde uns trotzdem wieder nehmen.",
        ],
        [
          "Für meinen Lieblingsmenschen",
          "Danke, dass du meine Witze immer noch lustig findest. Zumindest tust du sehr überzeugend so.",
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
          "Zu eurer Hochzeit",
          "Ich wünsche euch, dass ihr euch auch in vielen Jahren noch mitten in einem vollen Raum anseht und sofort wisst, was der andere gerade denkt.",
        ],
        [
          "Alles Liebe für euch beide",
          "Wenn es heute zwischendurch zu trubelig wird, stehlt euch für ein paar Minuten davon, nur ihr zwei.",
        ],
        [
          "Heute wird gefeiert",
          "Ich freue mich riesig mit euch. Feiert, bis die Schuhe drücken, und dann barfuß weiter.",
        ],
      ),
      group(
        "Elegant",
        [
          "Für euren gemeinsamen Weg",
          "Auf ein Zuhause, in dem ihr beide gehört werdet und eure eigenen Träume genauso viel Platz haben wie die gemeinsamen.",
        ],
        [
          "Für euer Leben zu zweit",
          "Hoffentlich entdeckt ihr auch nach vielen gemeinsamen Jahren noch neue Seiten aneinander.",
        ],
        [
          "Zur Vermählung alles Gute",
          "Für die schweren Tage Geduld, für alle anderen Leichtigkeit, und immer jemanden neben euch, der zuhört. Das wünsche ich euch beiden.",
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
          "Ein weiteres Jahr mit dir",
          "Wenn ich an uns denke, sehe ich uns in der Küche stehen, Musik hören und beim Kochen die Zeit vergessen. Von solchen Abenden wünsche ich mir noch ganz viele.",
        ],
        [
          "Für uns zwei",
          "Lass uns heute noch einmal so tun, als hätten wir uns gerade erst kennengelernt. Ich frage dich, was du gern isst, und tue überrascht.",
        ],
        [
          "Auf uns",
          "Noch ein Jahr, in dem ich morgens neben dir aufwache und abends weiß, wem ich vom Tag erzähle. Mehr brauche ich nicht.",
        ],
      ),
      group(
        "Humorvoll",
        [
          "Auf ein weiteres Jahr",
          "Ich teile mit dir sogar meine Pommes. Falls du dich je gefragt hast, wie ernst es mir mit uns ist.",
        ],
        [
          "Du und ich",
          "Nach all der Zeit weiß ich immer noch nicht, was wir heute Abend essen sollen. Aber mit wem ich am liebsten am Tisch sitze, weiß ich ganz genau.",
        ],
        [
          "Glückwunsch, du hältst es aus",
          "Noch ein Jahr, in dem du meine Playlists im Auto erträgst. Ich weiß das wirklich zu schätzen. Und dich noch viel mehr.",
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
          "Willkommen, kleiner Mensch",
          "Wie schön, dass du da bist. Deine Eltern üben noch, sei ein bisschen geduldig mit ihnen. Sie freuen sich seit Monaten auf dich.",
        ],
        [
          "Zur Geburt alles Liebe",
          "Ich freue mich so sehr mit euch. Genießt die ersten Wochen, auch wenn sie müde machen. Wenn ihr Essen oder eine Stunde Schlaf braucht, meldet euch.",
        ],
        [
          "Für eure kleine Familie",
          "Eure Familie ist gewachsen. Ich wünsche euch viele ruhige Nächte und noch mehr Momente, in denen ihr einfach nur staunt.",
        ],
      ),
      group(
        "Taufe",
        [
          "Zu deiner Taufe",
          "Ich wünsche dir, dass du immer Menschen um dich hast, die auf dich aufpassen und dich trotzdem deinen eigenen Weg gehen lassen.",
        ],
        [
          "Alles Gute zum Tauftag",
          "Heute feiern alle dich, auch wenn du davon später nichts mehr weißt. Wir erzählen dir dann gern, wie schön es war.",
        ],
        [
          "Für deinen Weg",
          "Ich hoffe, du findest Menschen, denen du vertrauen kannst, und den Mut, auch einmal anders zu entscheiden als sie.",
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
          "Willkommen im neuen Zuhause",
          "Hoffentlich fühlen sich die neuen Räume schnell nach euch an. Und bald gibt es dort die erste Tasse Kaffee mit Freunden.",
        ],
        [
          "Alles Gute zum Einzug",
          "Ich hoffe, ihr findet schnell euren Lieblingsplatz, und die Nachbarn sind so nett, wie sie im Treppenhaus wirken.",
        ],
        [
          "Auf eure neuen vier Wände",
          "Ich hoffe, die Kartons sind bald ausgepackt und das Sofa steht am richtigen Platz. Ich komme gern zur Einweihung, mit Brot und Salz.",
        ],
      ),
      group(
        "Humorvoll",
        [
          "Endlich angekommen",
          "Ihr habt den Umzug überstanden. Jetzt fehlt nur noch, dass ihr wisst, in welchem Karton der Korkenzieher ist.",
        ],
        [
          "Glückwunsch zur neuen Wohnung",
          "Neue Wohnung, neue Nachbarn, neues Glück. Und eine neue Ausrede, warum noch keine Bilder an der Wand hängen.",
        ],
        [
          "Herzlich willkommen daheim",
          "Ich bringe zur Einweihung Pflanzen mit. Ich gieße sie auch, versprochen, zumindest beim ersten Besuch.",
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
          "Du hast es geschafft",
          "Ich weiß, wie viel Zeit du dir dafür genommen hast und wie oft du trotzdem gezweifelt hast. Ich freue mich riesig für dich. Heute wird gefeiert.",
        ],
        [
          "Herzlichen Glückwunsch zum Abschluss",
          "Du hast so lange auf diesen Moment hingearbeitet. Ich hoffe, du kannst ihn heute in Ruhe genießen und stolz auf dich sein.",
        ],
        [
          "Ich bin so stolz auf dich",
          "Hinter diesem Abschluss stecken viele späte Abende und mehr Geduld, als man von außen sieht. Du hast ihn dir verdient. Lass dich heute richtig feiern.",
        ],
      ),
      group(
        "Humorvoll",
        [
          "Endlich geschafft",
          "Herzlichen Glückwunsch. Ab heute darfst du wieder ein Buch aufschlagen, ohne dir etwas merken zu müssen.",
        ],
        [
          "Bestanden",
          "Ich habe deinen neuen Lernplan fertig. Heute ausschlafen, morgen feiern und übermorgen schauen wir weiter.",
        ],
        [
          "Glückwunsch zum Abschluss",
          "Jetzt darfst du ganz offiziell so tun, als hättest du alles schon immer gewusst. Ich glaube es dir sowieso.",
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
          "Alles Gute für die neue Zeit",
          "Nach so vielen Jahren voller Termine gehört dein Kalender jetzt ganz dir. Ich wünsche dir, dass du ihn mit lauter Dingen füllst, auf die du dich freust.",
        ],
        [
          "Zum Ruhestand",
          "Danke für alles, was du all die Jahre gegeben hast. Jetzt ist Zeit für langes Frühstück, späte Spaziergänge und alles, was bisher warten musste.",
        ],
        [
          "Auf deine freien Tage",
          "Ich bin gespannt, was du mit all der Zeit anfängst. Wenn du für irgendetwas davon Gesellschaft suchst, weißt du, wo du mich findest.",
        ],
      ),
      group(
        "Kollegial",
        [
          "Danke für die gemeinsamen Jahre",
          "Du hast unser Team mit deinem Wissen geprägt und mit deiner Ruhe, wenn es hektisch wurde. Du wirst uns fehlen. Genieß jeden freien Tag.",
        ],
        [
          "Alles Gute zum Abschied",
          "Ab Montag wird hier vieles anders, vor allem die Kaffeepausen. Wir wünschen dir eine wunderbare Zeit und freuen uns, wenn du mal vorbeischaust.",
        ],
        [
          "Für deinen Ruhestand",
          "Kein Wecker, keine Besprechung, kein Postfach. Wir sind ein bisschen neidisch und wünschen dir trotzdem von Herzen, dass du jede Minute genießt.",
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
          "Ich merke immer öfter, wie viel von dir in mir steckt. Bei manchen Dingen nervt es mich, bei den meisten bin ich sehr froh darüber. Danke, dass du da bist.",
        ],
        [
          "Für dich heute",
          "Du hast mir so vieles beigebracht, oft ohne dass ich es gemerkt habe, und du hast mir Mut gemacht, wenn ich keinen hatte. Heute möchte ich einfach Danke sagen.",
        ],
        [
          "Alles Liebe für dich",
          "Ich rufe dich heute an, aber ich wollte es dir auch aufschreiben: Ich hab dich lieb, und ich bin dankbar für jede Stunde an deinem Tisch.",
        ],
      ),
      group(
        "Humorvoll",
        [
          "Zum Ehrentag",
          "Danke, dass du mich großgezogen hast, obwohl ich dir die Sache nicht immer leicht gemacht habe. Heute koche ich. Du darfst trotzdem in der Küche stehen und Tipps geben.",
        ],
        [
          "Für die Beste der Welt",
          "Ich weiß, du sagst jedes Jahr, du brauchst nichts. Deshalb bekommst du dieses Jahr wieder genau das: mich, ganz viel Zeit und ein Stück Kuchen.",
        ],
        [
          "Für den Besten der Welt",
          "Danke für deine Ratschläge, auch die, die ich nicht befolgt habe. Im Nachhinein hattest du bei den meisten recht. Sag es aber nicht weiter.",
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
          "Ich wünsche dir freie Tage mit Sonne im Gesicht, einem langen Frühstück und Zeit für die Menschen, die dir lieb sind.",
        ],
        [
          "Ein Ostergruß für dich",
          "Endlich wird es draußen wieder hell und warm. Ich hoffe, du findest an diesen Tagen Ruhe und vielleicht auch das ein oder andere Schokoei.",
        ],
        [
          "Schöne Feiertage",
          "Hoffentlich sind die Ostereier dieses Jahr nicht so gut versteckt, dass man sie erst im Sommer findet. Ich wünsche dir sonnige Tage und ein volles Osternest.",
        ],
      ),
      group(
        "Familie",
        [
          "Frohe Ostern, ihr Lieben",
          "Ich freue mich auf den Spaziergang nach dem Essen, wenn alle zu satt zum Reden sind und wir trotzdem nicht aufhören. Bis bald am Tisch.",
        ],
        [
          "Für euch zu Ostern",
          "Ich schicke euch einen Frühlingsgruß und hoffe, alle Eier werden gefunden, bevor die Schokolade in der Sonne schmilzt.",
        ],
        [
          "Ostern ist für uns da",
          "Ostern heißt für mich: alle wieder zusammen, Hefezopf und viel zu viel Kaffee. Ich freue mich auf euch.",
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
          "Danke fürs Zuhören",
          "Als ich dir davon erzählt habe, wusste ich selbst kaum, wo ich anfangen sollte. Du hast mir Zeit gelassen. Genau das habe ich gebraucht.",
        ],
        [
          "Das hat mir viel bedeutet",
          "Ich denke immer wieder daran, wie du an diesem Tag einfach für mich da warst. Ich weiß nicht, ob ich dir damals richtig dafür gedankt habe. Deshalb mache ich es heute.",
        ],
        [
          "Danke, dass du da warst",
          "Du hast nie viel Aufhebens darum gemacht, aber ich habe gemerkt, wie oft du still für mich mitgedacht hast. Danke dafür.",
        ],
      ),
      group(
        "Kurz",
        [
          "Danke für deine Zeit",
          "Du hattest selbst so viel um die Ohren und hast dir trotzdem Zeit für mich genommen. Das vergesse ich dir nie.",
        ],
        [
          "Von Herzen danke",
          "Deine Hilfe hat meinen Tag leichter gemacht. Das wollte ich dir unbedingt noch sagen.",
        ],
        [
          "Einfach danke",
          "Für deine Hilfe, deine Geduld und den Kaffee zwischendurch. Ich revanchiere mich, versprochen.",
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
          "Ich denke an dich",
          "Du musst auf diese Nachricht nicht antworten. Ich wollte dich einfach wissen lassen, dass ich an dich denke und dir alles Gute wünsche.",
        ],
        [
          "Für dich",
          "Hoffentlich kommst du heute ein wenig zur Ruhe. Wenn dir nach Gesellschaft ist, sitze ich auch gern einfach still neben dir.",
        ],
        [
          "Werd bald wieder gesund",
          "Lass dir die Zeit, die dein Körper braucht. Alles andere kann warten. Ich drücke dir ganz fest die Daumen.",
        ],
      ),
      group(
        "Freundschaft",
        [
          "Ich bin für dich da",
          "Ich kann dir diese Woche gern einen Einkauf abnehmen oder etwas zu essen vorbeibringen. Sag einfach, was dir gerade helfen würde.",
        ],
        [
          "Ein kleiner Gruß",
          "Bis du wieder Lust auf draußen hast, bringe ich den Kaffee gern zu dir. Und wenn dir nicht nach Reden ist, stelle ich ihn nur vor die Tür.",
        ],
        [
          "Gute Besserung",
          "Wenn du magst, bringe ich dir einen Stapel Lieblingsfilme vorbei und koche sogar Suppe dazu.",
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
          "In stiller Anteilnahme",
          "Mir fehlen die richtigen Worte, und vielleicht gibt es sie auch nicht. Ich denke an dich und bin da, wann immer du reden oder einfach nicht allein sein möchtest.",
        ],
        [
          "Ich denke an dich",
          "Ich denke an dich, heute und in den Wochen, in denen es um dich herum wieder stiller wird. Auch dann kannst du mich anrufen.",
        ],
        [
          "Mein tiefes Mitgefühl",
          "Du musst nichts erklären und auf nichts antworten. Ich wollte dir nur sagen, dass ich an dich denke. Wenn du etwas brauchst, bin ich da.",
        ],
      ),
      group(
        "Erinnerung",
        [
          "In Erinnerung",
          "Ich denke an euch und an den Menschen, der jetzt fehlt. Wenn ihr mögt, erzählt mir von früher. Ich höre gern zu.",
        ],
        [
          "Was bleibt",
          "Es gibt nichts, was ich schreiben könnte, damit es weniger wehtut. Ich hoffe, dass die schönen Erinnerungen mit der Zeit lauter werden als dieser Tag.",
        ],
        [
          "Für euch in dieser Zeit",
          "Ich bin traurig mit euch. Wenn ihr in den nächsten Wochen Hilfe braucht, beim Einkaufen, beim Organisieren oder einfach zum Reden, sagt es mir.",
        ],
      ),
    ],
  },
];
