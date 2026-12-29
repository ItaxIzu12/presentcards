import { Component, Input, OnInit, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { FeedbackInbox } from "./app/feedback-inbox";
import { sentOn } from "./app/feedback";
type Totals = {
  registered: number;
  active: number;
  birthdays: number;
  devices: number;
  shared: number;
  copied: number;
  themes: { theme: string; total: number }[];
  phase: {
    days: number;
    reminders: number;
    cardsShared: number;
    cardsOpened: number;
    interest: number;
    invitesOpen: number;
    invitesUsed: number;
  };
  journey: { accounts: number; started: number; reminded: number; shared: number; again: number };
  // Push reliability, counts and delays only.
  delivery: {
    days: number;
    handedOver: number;
    pending: number;
    failed: number;
    expired: number;
    retried: number;
    medianDelay: number | null;
    maxDelay: number | null;
    received: number;
    medianReceive: number | null;
    errors: Record<string, number>;
    invalidSubscriptions: number;
    workerBeat: string | null;
    workerStarted: string | null;
    workerOutages: number;
    workerLongestGap: number;
  };
};
type Action = "create" | "status" | "password" | "delete" | "invite" | "feature" | "invite-revoke";
type Account = {
  id: number;
  username: string;
  active: boolean;
  protected: boolean;
  lastLogin: string | null;
  features: string[];
};
type OpenInvite = { id: number; expires: string; by: string };
@Component({
  selector: "pc-admin",
  imports: [FormsModule, FeedbackInbox],
  templateUrl: "admin.html",
})
export class Admin implements OnInit {
  @Input({ required: true }) csrf = "";
  @Input() canViewStats = false;
  @Input() designs: { id: string; title: string }[] = [];
  totals = signal<Totals | null>(null);
  loadingStats = signal(false);
  statsError = signal(false);
  themeTitle(id: string) {
    return this.designs.find(d => d.id === id)?.title ?? id;
  }
  async loadStats() {
    if (!this.canViewStats || this.loadingStats()) return;
    this.loadingStats.set(true);
    this.statsError.set(false);
    try {
      const result = await fetch("/api/admin/statistics", { cache: "no-store" });
      if (!result.ok) throw Error();
      this.totals.set(await result.json());
    } catch {
      this.totals.set(null);
      this.statsError.set(true);
    } finally {
      this.loadingStats.set(false);
    }
  }
  users = signal<Account[]>([]);
  invites = signal<OpenInvite[]>([]);
  chosen: OpenInvite | null = null;
  on = sentOn;
  busy = signal(false);
  error = signal("");
  notice = signal("");
  ready = signal(false);
  query = "";
  action: Action | null = null;
  // Shown once after creating an invite; only its digest is stored.
  inviteLink = signal("");
  /** "12 s", "4 min", "2 h" for a delay in seconds. */
  duration(seconds: number | null) {
    if (seconds === null) return "–";
    if (seconds < 120) return seconds + " s";
    if (seconds < 7200) return Math.round(seconds / 60) + " min";
    return Math.round(seconds / 3600) + " h";
  }
  workerAge(beat: string | null) {
    return beat ? this.duration(Math.max(0, Math.round((Date.now() - Date.parse(beat)) / 1000))) : null;
  }
  errorList(errors: Record<string, number>) {
    return Object.entries(errors)
      .map(([code, n]) => (code === "network" ? "keine Verbindung" : code === "config" ? "Serverkonfiguration" : code === "outage" ? "Ausfall bis zum Kartenablauf" : code === "unknown" ? "unbekannt" : "HTTP " + code) + ": " + n)
      .join(", ");
  }
  percent(part: number, whole: number) {
    return whole ? Math.round((100 * part) / whole) + " %" : "–";
  }
  async copyInvite() {
    try {
      await navigator.clipboard.writeText(this.inviteLink());
      this.notice.set("Einladungslink kopiert.");
    } catch {
      this.notice.set("Bitte den Link markieren und kopieren.");
    }
  }
  target: Account | null = null;
  username = "";
  password = "";
  repeat = "";
  adminPassword = "";
  confirm = "";
  ngOnInit() {
    void this.refresh();
  }
  filtered() {
    return this.users().filter((u) =>
      u.username.toLocaleLowerCase().includes(this.query.toLocaleLowerCase()),
    );
  }
  mayInvite(u: Account) {
    return u.features.includes("invite");
  }
  open(action: Action, target: Account | null = null, chosen: OpenInvite | null = null) {
    this.close();
    this.chosen = chosen;
    this.action = action;
    this.target = target;
    this.error.set("");
    this.notice.set("");
    const dialog = this.dialog();
    if (dialog && !dialog.open) dialog.showModal();
    setTimeout(() =>
      document
        .querySelector<HTMLInputElement>("#account-editor input")
        ?.focus(),
    );
  }
  // The account form is a native modal dialog (Escape, focus return,
  // inert background); Escape and the backdrop wait while saving.
  dialog() {
    return document.getElementById("account-dialog") as HTMLDialogElement | null;
  }
  backdropClose(event: MouseEvent) {
    if (event.target === event.currentTarget && !this.busy()) this.close();
  }
  close() {
    const dialog = this.dialog();
    if (dialog?.open) dialog.close();
    // A form error belongs to the closed form, not to the page.
    if (this.action) this.error.set("");
    this.action = null;
    this.target = null;
    this.chosen = null;
    this.username = "";
    this.password = "";
    this.repeat = "";
    this.adminPassword = "";
    this.confirm = "";
    this.inviteLink.set("");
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
    if (result.users) {
      this.users.set(result.users);
      this.invites.set(result.invites);
    }
    void this.loadStats();
    this.ready.set(true);
    return result;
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
    if (
      (this.action === "create" || this.action === "password") &&
      this.password !== this.repeat
    ) {
      this.error.set("Die neuen Passwörter stimmen nicht überein.");
      return;
    }
    this.busy.set(true);
    this.error.set("");
    const action = this.action;
    if (action === "invite") {
      try {
        const result = await this.call("invite", {
          adminPassword: this.adminPassword,
        });
        this.inviteLink.set(location.origin + "/#invite/" + result.invite);
      } catch (e) {
        this.error.set((e as Error).message);
      } finally {
        this.adminPassword = "";
        this.busy.set(false);
      }
      return;
    }
    const data =
      action === "create"
        ? {
            username: this.username,
            password: this.password,
            adminPassword: this.adminPassword,
          }
        : action === "delete"
          ? {
              id: this.target!.id,
              confirm: this.confirm,
              adminPassword: this.adminPassword,
            }
          : action === "invite-revoke"
          ? { id: this.chosen!.id, adminPassword: this.adminPassword }
          : action === "feature"
          ? {
              id: this.target!.id,
              feature: "invite",
              on: !this.mayInvite(this.target!),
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
      const name = this.target?.username;
      await this.call(action, data);
      this.close();
      setTimeout(() => this.notice.set(""), 7000);
      this.notice.set(
        action === "create"
          ? "Konto angelegt. Zugangsdaten persönlich und sicher übergeben."
          : action === "delete"
            ? "Konto " + name + " mit allen Daten gelöscht."
            : action === "password"
            ? "Passwort geändert. Bisherige Sitzungen und Push-Anmeldungen wurden beendet."
            : action === "invite-revoke"
            ? "Einladung zurückgezogen. Der Link funktioniert nicht mehr."
            : action === "feature"
            ? "Freigabe für " + name + " geändert."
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
