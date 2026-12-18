export const wishes = [
  {
    tone: "Elegant",
    texts: [
      {
        headline: "Zum Geburtstag alles Gute",
        message:
          "Ich wünsche dir für das kommende Jahr die Freiheit, deine Zeit so zu verbringen, wie es dir guttut. Und Menschen, die sich mit dir freuen, wenn du deinen ganz eigenen Weg gehst.",
      },
      {
        headline: "Für dein neues Lebensjahr",
        message:
          "Ich wünsche dir Begegnungen, die dich neugierig machen, und Gespräche, die noch lange in dir nachklingen. Auf eines davon mit dir freue ich mich schon.",
      },
    ],
  },
  {
    tone: "Herzlich",
    texts: [
      {
        headline: "Schön, dass es dich gibt",
        message:
          "Ich sag es dir viel zu selten, aber ich bin wirklich gern mit dir zusammen. Ich hoffe, du spürst heute, wie viel du den Menschen um dich herum bedeutest. Mir bedeutest du viel.",
      },
      {
        headline: "Von Herzen alles Liebe",
        message:
          "Wenn du im nächsten Jahr etwas zu feiern hast, feiere ich gern mit dir. Und wenn du an einem ganz gewöhnlichen Dienstag jemanden zum Reden brauchst, bin ich genauso gern da.",
      },
    ],
  },
  {
    tone: "Freundschaft",
    texts: [
      {
        headline: "Auf unsere Freundschaft",
        message:
          "Ich mag es, dass wir nach Wochen einfach da weiterreden können, wo wir aufgehört haben. Für dieses Jahr hab ich trotzdem einen Wunsch. Lass uns die Abstände ein bisschen kürzer machen.",
      },
      {
        headline: "Alles Liebe zum Geburtstag",
        message:
          "Bei dir kann ich auch mal sagen, dass es mir gerade nicht so gut geht. Du hörst zu und lässt mir Zeit. Das bedeutet mir viel. Ich hoffe, du weißt, dass du das bei mir auch kannst.",
      },
    ],
  },
  {
    tone: "Familie",
    texts: [
      {
        headline: "Zum Geburtstag eine Umarmung",
        message:
          "Wenn ich an unsere schönsten Stunden denke, sitzen wir meistens noch am Tisch, obwohl längst alle fertig sind. Ich wünsche uns dieses Jahr ganz viele solcher Abende.",
      },
      {
        headline: "Heute denke ich an dich",
        message:
          "Ich bin froh, dass du zu meiner Familie gehörst. Für dein neues Lebensjahr wünsche ich dir vor allem Zeit für das, was du selbst schon lange machen möchtest. Erzähl mir beim nächsten Mal davon.",
      },
    ],
  },
  {
    tone: "Romantisch",
    texts: [
      {
        headline: "Für dich, mein Herz",
        message:
          "Manchmal passiert mir mitten am Tag etwas ganz Kleines, und mein erster Gedanke ist, dass ich es dir erzählen will. So viel schöner ist mein Alltag, seit du darin vorkommst.\n\nIch liebe dich.",
      },
      {
        headline: "Alles Liebe zum Geburtstag",
        message:
          "Ich liebe es, wenn du von etwas erzählst, das dich begeistert. Dann leuchten deine Augen und ich könnte dir ewig zuhören. Ich bin gespannt, wofür du dich in diesem Jahr begeistern wirst.",
      },
    ],
  },
  {
    tone: "Humorvoll",
    texts: [
      {
        headline: "Auf ein langes Frühstück",
        message:
          "Ich wünsche dir einen Geburtstag, an dem das Frühstück so lange dauert, dass man direkt zum Kuchen übergehen kann. Für den Fall, dass du dabei Gesellschaft brauchst, halte ich mich bereit.",
      },
      {
        headline: "Herzlichen Glückwunsch",
        message:
          "Mit dir gehe ich am liebsten „nur kurz“ einen Kaffee trinken. Drei Stunden später stehen wir dann noch eine halbe Stunde vor der Tür und reden weiter. Wann machen wir das wieder?",
      },
    ],
  },
];

type Pair = [string, string];
function group(tone: string, first: Pair, second: Pair) {
  return {
    tone,
    texts: [first, second].map(([headline, message]) => ({
      headline,
      message,
    })),
  };
}

export const occasions = [
  { name: "Geburtstag", groups: wishes },
  {
    name: "Weihnachten",
    groups: [
      group(
        "Herzlich",
        [
          "Frohe Weihnachten",
          "Ich wünsche dir ein paar Tage, an denen die Uhr ruhig mal stehen bleiben darf. Mach es dir gemütlich und lass es dir gutgehen.",
        ],
        [
          "Ein Weihnachtsgruß für dich",
          "Ich denke gerade an dich. Ich hoffe, du hast es warm, etwas Gutes auf dem Teller und jemanden zum Lachen an deiner Seite.",
        ],
      ),
      group(
        "Familie",
        [
          "Weihnachten mit euch",
          "Von all den Dingen, auf die ich mich an Weihnachten freue, ist mir eins am liebsten. Wir sitzen alle an einem Tisch und erzählen dieselben Geschichten wie jedes Jahr.",
        ],
        [
          "Auch aus der Ferne",
          "Dieses Weihnachten fehlt mir unser gemeinsames Frühstück. Ich schicke dir eine feste Umarmung und freue mich auf den nächsten Morgen, an dem wir wieder zusammen am Tisch sitzen.",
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
          "Ich wünsche dir ein Jahr, in dem du oft Zeit für das findest, was dir im Alltag fehlt. Ein paar dieser Stunden würde ich sehr gern mit dir verbringen.",
        ],
        [
          "Auf das neue Jahr",
          "Ich weiß nicht, was das Jahr uns bringt. Aber ich weiß, dass ich mich darauf freue, dir davon zu erzählen und zu hören, wie es dir geht.",
        ],
      ),
      group(
        "Humorvoll",
        [
          "Mein guter Vorsatz",
          "Dieses Jahr möchte ich öfter mit dir essen gehen. Das ist endlich mal ein Vorsatz, bei dem ich mir ziemlich sicher bin, dass ich ihn einhalte.",
        ],
        [
          "Auf uns",
          "Ich wünsche dir zwölf Monate mit mehr freien Wochenenden als guten Vorsätzen. Für das erste freie Wochenende hätte ich schon eine Idee.",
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
          "Ich wünsche dir einen schönen Start ins neue Jahr. Möge sich eine Gelegenheit für etwas ergeben, das du schon lange ausprobieren möchtest.",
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
          "Auch wenn uns heute viele Kilometer trennen, bin ich in Gedanken bei euch. Ich freue mich darauf, euch bald wieder in die Arme zu schließen.",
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
          "Genießt diesen besonderen Tag. Und wenn es zwischendurch ganz schön trubelig wird, stehlt euch für ein paar Minuten davon, nur ihr zwei.",
        ],
      ),
      group(
        "Elegant",
        [
          "Für euren gemeinsamen Weg",
          "Ich wünsche euch ein Zuhause, in dem ihr beide gehört werdet und eure eigenen Träume genauso viel Platz haben wie die gemeinsamen.",
        ],
        [
          "Für euer Leben zu zweit",
          "Bleibt neugierig aufeinander. Ich wünsche euch, dass ihr auch nach vielen gemeinsamen Jahren noch neue Seiten aneinander entdeckt.",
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
          "Wenn ich an uns denke, sehe ich uns in der Küche stehen, Musik hören und beim Kochen die Zeit vergessen. Genau solche Abende wünsche ich mir noch ganz viele mit dir.",
        ],
        [
          "Für uns zwei",
          "Heute würde ich am liebsten mit dir noch einmal an den Ort gehen, an dem alles angefangen hat. Weißt du noch, wie aufgeregt wir waren?",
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
          "Ich weiß, wie viel Zeit du dir dafür genommen hast und wie oft du trotzdem gezweifelt hast. Ich freue mich riesig für dich. Heute feiern wir!",
        ],
        [
          "Herzlichen Glückwunsch zum Abschluss",
          "Du hast so lange auf diesen Moment hingearbeitet. Ich hoffe, du kannst ihn heute in Ruhe genießen und stolz auf dich sein.",
        ],
      ),
      group(
        "Humorvoll",
        [
          "Endlich geschafft",
          "Du darfst jetzt wieder ein Buch aufschlagen, ohne dir dabei etwas merken zu müssen. Herzlichen Glückwunsch zur bestandenen Prüfung!",
        ],
        [
          "Bestanden",
          "Ich habe deinen neuen Lernplan fertig. Heute ausschlafen, morgen feiern und übermorgen schauen wir weiter.",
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
      ),
      group(
        "Kurz",
        [
          "Danke für deine Zeit",
          "Du hattest selbst so viel um die Ohren und hast dir trotzdem Zeit für mich genommen. Das weiß ich sehr zu schätzen.",
        ],
        [
          "Von Herzen danke",
          "Deine Hilfe hat meinen Tag leichter gemacht. Das wollte ich dir unbedingt noch sagen.",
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
          "Ich wünsche dir, dass du heute ein wenig zur Ruhe kommst. Wenn dir nach Gesellschaft ist, sitze ich auch gern einfach still neben dir.",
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
          "Unsere Spaziergänge fehlen mir. Bis du wieder Lust darauf hast, bringe ich den Kaffee gern zu dir. Gute Besserung!",
        ],
      ),
    ],
  },
];
