import { Component, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { APP } from "./app-ref";

/** Sign-in, or sign-up with an invite link, opened or pasted. */
@Component({
  selector: "pc-sign-in",
  imports: [FormsModule],
  templateUrl: "sign-in.html",
})
export class SignIn {
  app = inject(APP);
  username = "";
  password = "";
  repeat = "";
  registering = signal(false);
  async signIn() {
    const ok = await this.app.request("login", {
      username: this.username,
      password: this.password,
    });
    if (ok) this.password = "";
  }
  /** The button is never greyed out, so it has to say what it is waiting for. */
  missing() {
    const field = this.username ? "password" : "user";
    document.querySelector<HTMLElement>(`.login [name="${field}"]`)?.focus();
    this.app.error.set(this.username ? "Bitte trag dein Passwort ein." : "Bitte trag deinen Benutzernamen ein.");
  }
  async register() {
    const app = this.app;
    if (this.registering()) return;
    app.error.set("");
    if (this.password !== this.repeat) {
      app.error.set("Die Passwörter stimmen nicht überein.");
      return;
    }
    this.registering.set(true);
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": app.state()?.csrf || "",
        },
        body: JSON.stringify({
          invite: app.invite,
          username: this.username,
          password: this.password,
        }),
        cache: "no-store",
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok)
        throw Error(
          res.status === 429
            ? "Zu viele Versuche. Bitte " +
                (res.headers.get("Retry-After") || "60") +
                " Sekunden warten."
            : body.error || "Anfrage fehlgeschlagen. Bitte Verbindung prüfen.",
        );
      app.invite = "";
      app.go("");
      this.password = "";
      this.repeat = "";
      app.state.set(body);
      app.infoTitle.set("Willkommen bei Sealday");
      app.info.set(
        app.welcome()
          ? "Dein Konto ist angelegt. Deine Karte von vorhin liegt hier. Ergänze, was noch fehlt, und speichere sie."
          : "Dein Konto ist angelegt. Trag als Erstes die Geburtstage ein, an die du erinnert werden möchtest.",
      );
    } catch (e) {
      app.error.set((e as Error).message);
    } finally {
      this.registering.set(false);
    }
  }
  leaveInvite() {
    this.app.invite = "";
    this.app.error.set("");
    this.app.go("#anmelden");
  }

  /** The app on a home screen has no address bar, so a link can be pasted here. */
  link = "";
  redeem() {
    const code = /(?:^|#invite\/)([\w-]{40,64})$/.exec(this.link.trim())?.[1];
    if (code) location.hash = "#invite/" + code;
    else this.app.error.set("Das ist kein Einladungslink. Er enthält „#invite/“ und danach eine lange Folge aus Buchstaben und Ziffern.");
  }
}
