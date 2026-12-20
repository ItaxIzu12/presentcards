import { Component, Input, inject } from "@angular/core";
import { APP } from "./app-ref";
import { celebration, designName } from "./designs";
import { otherScript } from "./dates";
import { CardSymbol, Motif } from "./symbols";
import type { Person } from "./types";

/** The card itself, used on the public page, in the editor and in the preview. */
@Component({
  selector: "article[pcGreeting]",
  imports: [Motif, CardSymbol],
  templateUrl: "greeting.html",
  host: {
    "[class]": "'greeting ' + p.theme",
    "[attr.data-celebration]": "celebration(p.theme)",
    "[attr.tabindex]": "app.publicView ? -1 : null",
  },
})
export class Greeting {
  app = inject(APP);
  @Input({ required: true }) p!: Person;
  celebration = celebration;
  designName = designName;
  otherScript = otherScript;
}
