import { Component, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { APP } from "./app-ref";

/** Sign-in, or sign-up when the page was opened with an invite link. */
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
      history.replaceState(null, "", "/");
      this.password = "";
      this.repeat = "";
      app.state.set(body);
      app.infoTitle.set("Willkommen bei Sealday");
      app.info.set(
        "Dein Konto ist angelegt. Trag als Erstes die Geburtstage ein, an die du erinnert werden möchtest.",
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
    history.replaceState(null, "", "/");
  }
}
