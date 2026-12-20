import { Component, Input } from "@angular/core";

@Component({ selector: "pc-motif", templateUrl: "motif.html" })
export class Motif {
  @Input({ required: true }) theme = "";
}

@Component({ selector: "pc-card-symbol", templateUrl: "card-symbol.html" })
export class CardSymbol {
  @Input({ required: true }) kind = "birthday";
}
