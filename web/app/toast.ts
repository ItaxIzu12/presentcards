import { Component, inject } from "@angular/core";
import { APP } from "./app-ref";

/** Confirmations and errors as a pop-up; confirmations leave on their own. */
@Component({ selector: "pc-toast", templateUrl: "toast.html" })
export class Toast {
  app = inject(APP);
}
