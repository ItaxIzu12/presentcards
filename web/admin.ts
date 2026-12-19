import { Component, Input, OnInit, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
type Account = {
  id: number;
  username: string;
  active: boolean;
  protected: boolean;
  lastLogin: string | null;
};
@Component({
  selector: "pc-admin",
  imports: [FormsModule],
  templateUrl: "admin.html",
})
export class Admin implements OnInit {
  @Input({ required: true }) csrf = "";
  users = signal<Account[]>([]);
  busy = signal(false);
  error = signal("");
  notice = signal("");
  ready = signal(false);
  query = "";
  action: "create" | "status" | "password" | null = null;
  target: Account | null = null;
  username = "";
  password = "";
  repeat = "";
  adminPassword = "";
  ngOnInit() {
    void this.refresh();
  }
  filtered() {
    return this.users().filter((u) =>
      u.username.toLocaleLowerCase().includes(this.query.toLocaleLowerCase()),
    );
  }
  open(
    action: "create" | "status" | "password",
    target: Account | null = null,
  ) {
    this.close();
    this.action = action;
    this.target = target;
    this.error.set("");
    this.notice.set("");
    setTimeout(() => document.getElementById("account-editor")?.focus());
  }
  close() {
    this.action = null;
    this.target = null;
    this.username = "";
    this.password = "";
    this.repeat = "";
    this.adminPassword = "";
  }
  async call(path: string, data?: unknown) {
    const response = await fetch("/api/admin/" + path, {
      method: data ? "POST" : "GET",
      cache: "no-store",
      headers: { "Content-Type": "application/json", "X-CSRFToken": this.csrf },
      body: data ? JSON.stringify(data) : undefined,
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 401 || response.status === 403)
        this.users.set([]);
      throw Error(
        response.status === 429
          ? "Zu viele Versuche. Bitte " +
              (response.headers.get("Retry-After") || "60") +
              " Sekunden warten."
          : result.error ||
              "Anfrage fehlgeschlagen. Bitte Anmeldung und Verbindung prüfen.",
      );
    }
    this.users.set(result.users);
    this.ready.set(true);
  }
  async refresh() {
    this.busy.set(true);
    this.error.set("");
    try {
      await this.call("users");
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.busy.set(false);
    }
  }
  async submit() {
    if (this.busy() || !this.action) return;
    if (this.action !== "status" && this.password !== this.repeat) {
      this.error.set("Die neuen Passwörter stimmen nicht überein.");
      return;
    }
    this.busy.set(true);
    this.error.set("");
    const action = this.action;
    const data =
      action === "create"
        ? {
            username: this.username,
            password: this.password,
            adminPassword: this.adminPassword,
          }
        : action === "status"
          ? {
              id: this.target!.id,
              active: !this.target!.active,
              adminPassword: this.adminPassword,
            }
          : {
              id: this.target!.id,
              password: this.password,
              adminPassword: this.adminPassword,
            };
    try {
      await this.call(action, data);
      this.close();
      this.notice.set(
        action === "create"
          ? "Konto angelegt. Zugangsdaten persönlich und sicher übergeben."
          : action === "password"
            ? "Passwort geändert. Bisherige Sitzungen und Push-Anmeldungen wurden beendet."
            : "Kontostatus aktualisiert.",
      );
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.adminPassword = "";
      this.password = "";
      this.repeat = "";
      this.busy.set(false);
    }
  }
}
