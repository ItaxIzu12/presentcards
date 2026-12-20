import { Admin } from "./admin";
import { occasions } from "./wishes";
import { NgTemplateOutlet } from "@angular/common";
import { Component, Input, effect, signal } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { FormsModule } from "@angular/forms";
type Rotation = "fixed" | "luxury" | "all" | "luxury2" | "all2";
type Person = {
  rotation?: Rotation;
  occurrenceYear?: number;
  id?: number;
  name: string;
  day: number;
  month: number;
  zone: string;
  theme: string;
  headline?: string;
  message: string;
  start?: string;
  expires?: string;
  link?: string;
};
type State = {
  csrf: string;
  user: string;
  isAdmin: boolean;
  canViewStats: boolean;
  key: string;
  people: Person[];
  publicCardOrigin?: string;
};
@Component({ selector: "pc-motif", templateUrl: "motif.html" })
class Motif {
  @Input({ required: true }) theme = "";
}
@Component({ selector: "pc-card-symbol", templateUrl: "card-symbol.html" })
class CardSymbol {
  @Input({ required: true }) kind = "birthday";
}
@Component({
  selector: "pc-root",
  imports: [FormsModule, NgTemplateOutlet, Motif, CardSymbol, Admin],
  templateUrl: "app.html",
})
class App {
  state = signal<State | null>(null);
  card = signal<Person | null>(null);
  error = signal("");
  info = signal("");
  publicView =
    document.documentElement.dataset["publicCard"] === "true" ||
    location.hash.startsWith("#c/");
  zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  zones = Intl.supportedValuesOf("timeZone");
  tabs = ["Übersicht", "Kalender", "Erinnerungen"];
  tab = 0;
  hours = Array.from({ length: 24 }, (_, i) => i);
  hourChips = [7, 8, 9, 12, 18, 20];
  renew(p: Person) {
    if (confirm("Bisherigen Link ungültig machen?"))
      this.request("revoke", { id: p.id });
  }
  query = "";
  dark =
    localStorage.getItem("pc-mode") === "dark" ||
    (!localStorage.getItem("pc-mode") &&
      matchMedia("(prefers-color-scheme: dark)").matches);
  toggle() {
    this.dark = !this.dark;
    localStorage.setItem("pc-mode", this.dark ? "dark" : "light");
    document.documentElement.classList.toggle("pc-dark", this.dark);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", this.dark ? "#17171b" : "#f5f5f3");
  }
  focusContent() {
    document.getElementById("content")?.focus();
  }
  initials(name: string) {
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => Array.from(part)[0] || "")
      .join("")
      .toLocaleUpperCase("de-DE");
  }
  birthdaysToday() {
    return (
      this.state()?.people.filter((person) => this.active(person)).length || 0
    );
  }
  today() {
    return new Date(this.now()).toLocaleDateString("de-DE", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
  }
  city(p: Person) {
    return this.zoneCity(p.zone);
  }
  zoneCity(zone: string) {
    return zone.split("/").pop()!.replaceAll("_", " ");
  }
  zoneRegion(zone: string) {
    return zone.split("/").slice(0, -1).join(" / ").replaceAll("_", " ");
  }
  // Time zone combobox: type to filter, or open the full list with the arrow.
  zoneOpen = false;
  zoneQuery: string | null = null;
  zoneActive = 0;
  zoneMatches() {
    const q = (this.zoneQuery ?? "").trim().toLowerCase().replaceAll(" ", "_");
    return q
      ? this.zones.filter((z) => z.toLowerCase().includes(q))
      : this.zones;
  }
  showActiveZone() {
    setTimeout(() =>
      document
        .getElementById("zone-opt-" + this.zoneActive)
        ?.scrollIntoView({ block: "nearest" }),
    );
  }
  toggleZones(p: Person) {
    if (this.zoneOpen) {
      this.zoneOpen = false;
      return;
    }
    this.zoneQuery = null;
    this.zoneActive = Math.max(0, this.zones.indexOf(p.zone));
    this.zoneOpen = true;
    document.getElementById("zone-input")?.focus();
    setTimeout(() =>
      document
        .getElementById("zone-opt-" + this.zoneActive)
        ?.scrollIntoView({ block: "center" }),
    );
  }
  pickZone(p: Person, zone: string) {
    p.zone = zone;
    this.zoneQuery = null;
    this.zoneOpen = false;
  }
  zoneKey(event: KeyboardEvent, p: Person) {
    const list = this.zoneMatches();
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!this.zoneOpen) return this.toggleZones(p);
      const step = event.key === "ArrowDown" ? 1 : -1;
      this.zoneActive = Math.min(
        list.length - 1,
        Math.max(0, this.zoneActive + step),
      );
      this.showActiveZone();
    } else if (
      event.key === "Enter" &&
      this.zoneOpen &&
      list[this.zoneActive]
    ) {
      event.preventDefault();
      this.pickZone(p, list[this.zoneActive]);
    } else if (event.key === "Escape" && this.zoneOpen) {
      event.preventDefault();
      this.zoneOpen = false;
    }
  }
  month(p: Person) {
    return new Date(2000, p.month - 1, 1)
      .toLocaleDateString("de-DE", { month: "short" })
      .replace(".", "");
  }
  when(p: Person) {
    if (this.active(p)) return "Heute";
    const day = (t: number) => {
      const a = new Date(t).toLocaleDateString("sv-SE", { timeZone: p.zone });
      return Date.parse(a);
    };
    const n = Math.round(
      (day(Date.parse(p.start!)) - day(this.now())) / 86400000,
    );
    return n === 1 ? "Morgen" : "In " + n + " Tagen";
  }
  switchTab(i: number) {
    this.tab = i;
    this.info.set("");
    this.error.set("");
    this.resetShown();
    if (i === 2) this.checkPush();
    this.query = "";
    this.closePreview();
    window.scrollTo(0, 0);
  }
  // Card preview opens in a native modal dialog (Escape, focus return and
  // the inert background come from the browser).
  previewPerson() {
    return this.state()?.people.find((p) => p.id === this.focus()) ?? null;
  }
  previewDialog() {
    return document.getElementById(
      "preview-dialog",
    ) as HTMLDialogElement | null;
  }
  preview(p: Person) {
    this.focus.set(p.id!);
    this.previewOpen.set(true);
    const dialog = this.previewDialog();
    if (dialog && !dialog.open) dialog.showModal();
  }
  closePreview() {
    const dialog = this.previewDialog();
    if (dialog?.open) dialog.close();
    this.focus.set(0);
    this.previewOpen.set(false);
  }
  backdropClose(event: MouseEvent) {
    if (event.target === event.currentTarget) this.closePreview();
  }
  editFromPreview(p: Person) {
    this.closePreview();
    this.change(p);
  }
  back() {
    this.zoneOpen = false;
    this.datePicker = false;
    this.previous = null;
    this.occasion = 0;
    this.tone = 0;
    this.choice = 0;
    this.edit = null;
    window.scrollTo(0, 0);
  }

  username = "";
  password = "";
  repeat = "";
  // A single-use sign-up link: /#invite/<token>
  invite = location.hash.startsWith("#invite/") ? location.hash.slice(8) : "";
  registering = signal(false);
  async register() {
    if (this.registering()) return;
    this.error.set("");
    if (this.password !== this.repeat) {
      this.error.set("Die Passwörter stimmen nicht überein.");
      return;
    }
    this.registering.set(true);
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": this.state()?.csrf || "",
        },
        body: JSON.stringify({
          invite: this.invite,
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
      this.invite = "";
      history.replaceState(null, "", "/");
      this.password = "";
      this.repeat = "";
      this.state.set(body);
      this.infoTitle.set("Willkommen bei Sealday");
      this.info.set(
        "Dein Konto ist angelegt. Trag als Erstes die Geburtstage ein, an die du erinnert werden möchtest.",
      );
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.registering.set(false);
    }
  }
  leaveInvite() {
    this.invite = "";
    this.error.set("");
    history.replaceState(null, "", "/");
  }
  // Recipients can say they would like to use Sealday too; counted once per card.
  interested = signal(false);
  showInterest() {
    this.interested.set(true);
    void this.api("card-interest", { link: location.hash.slice(3) }).catch(
      () => {},
    );
  }
  hour = Number(localStorage.getItem("hour") ?? 8);
  mode = localStorage.getItem("mode") || "smart";
  edit: Person | null = null;
  occasions = occasions;
  occasion = 0;
  get wishes() {
    return occasions[this.occasion].groups;
  }
  selectOccasion(i: number) {
    this.occasion = i;
    this.tone = 0;
    this.choice = 0;
  }
  async copyWish() {
    try {
      await navigator.clipboard.writeText(
        this.example.headline + "\n\n" + this.example.message,
      );
      this.info.set("Text kopiert.");
    } catch {
      this.error.set("Bitte markiere den Text und kopiere ihn manuell.");
    }
  }
  tone = 0;
  choice = 0;
  previous: { headline: string; message: string } | null = null;
  get example() {
    return this.wishes[this.tone].texts[this.choice];
  }
  applyWish(p: Person) {
    this.previous = { headline: p.headline ?? "", message: p.message };
    Object.assign(p, this.example);
  }
  undoWish(p: Person) {
    if (this.previous) Object.assign(p, this.previous);
    this.previous = null;
  }
  saveGreeting(p: Person) {
    return this.request("save", {
      ...p,
      headline: p.headline?.trim() || "",
      message: p.message.trim(),
    });
  }

  phase = signal<"closed" | "opening" | "open">("closed");
  // Confetti for the opened card: fixed pseudo-random spread so every
  // visit looks the same and nothing depends on Math.random.
  confetti = Array.from({ length: 36 }, (_, i) => ({
    x: ((i * 37 + 11) % 100) + "%",
    delay: (((i * 7) % 12) * 0.12).toFixed(2) + "s",
    duration: (4.2 + ((i * 13) % 10) * 0.22).toFixed(2) + "s",
    turn: ((i * 53) % 360) + "deg",
    sway: ((i * 29) % 40) - 20 + "vw",
    kind: ["strip", "dot", "square"][i % 3] + " tone" + (i % 4),
  }));
  openCard() {
    if (this.phase() !== "closed") return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches)
      return this.revealCard();
    this.phase.set("opening");
    // Matches the end of the envelope sequence in style.css (3.9s).
    setTimeout(() => this.revealCard(), 3900);
  }
  revealCard() {
    this.phase.set("open");
    window.scrollTo(0, 0);
    setTimeout(() =>
      document
        .querySelector<HTMLElement>(".guest .greeting")
        ?.focus({ preventScroll: true }),
    );
  }
  focus = signal<number>(Number(location.hash.split("/")[1]));
  now = signal(Date.now());
  // Confirmations ("Erinnerungen aktiviert", "Änderungen gespeichert", …)
  // fade out after 4 s; errors stay until the next action.
  private infoTimer?: ReturnType<typeof setTimeout>;
  // Every message shows as a pop-up; an optional title leads it.
  infoTitle = signal("");
  previewOpen = signal(false);
  toastLife() {
    // Long confirmations get a little more reading time.
    return this.info().length > 100 ? 7000 : 4000;
  }
  dismissToast() {
    this.info.set("");
    this.error.set("");
  }
  constructor() {
    effect(() => {
      const text = this.info();
      clearTimeout(this.infoTimer);
      if (!text) this.infoTitle.set("");
      if (text)
        this.infoTimer = setTimeout(() => {
          if (this.info() === text) this.info.set("");
        }, this.toastLife());
    });
    addEventListener("hashchange", () => location.reload());
    addEventListener("pageshow", (e) => {
      if (e.persisted) location.reload();
    });
    if (this.publicView) {
      if (location.hash.startsWith("#c/")) this.loadCard();
      else
        this.error.set(
          "Öffne bitte den vollständigen Grußkartenlink, den du erhalten hast.",
        );
      return;
    }
    this.loadState().then(() => this.sync());
    setInterval(() => {
      this.now.set(Date.now());
      if (this.state()?.user && document.visibilityState === "visible")
        this.loadState();
    }, 60000);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) {
        this.now.set(Date.now());
        this.loadState().then(() => this.sync());
      }
    });
  }
  // One state request at a time: start-up and a visibility change at the
  // same moment used to fetch /api/state twice.
  private stateLoad?: Promise<boolean>;
  loadState() {
    return (this.stateLoad ??= this.request("state").finally(
      () => (this.stateLoad = undefined),
    ));
  }
  csrf = "";
  async loadCard() {
    try {
      this.csrf = (await this.api("csrf")).csrf;
      const p = await this.api("card", { link: location.hash.slice(3) });
      this.card.set(p);
      const expire = () => {
        if (Date.now() >= Date.parse(p.expires)) {
          this.card.set(null);
          this.error.set("Diese Karte ist abgelaufen.");
        }
      };
      setTimeout(expire, Math.max(0, Date.parse(p.expires) - Date.now() + 100));
      document.addEventListener("visibilitychange", expire);
    } catch {
      this.error.set("Diese Karte ist gerade nicht verfügbar.");
    }
  }
  private stateTag = "";
  async api(op: string, data?: unknown) {
    const tag = op === "state" ? this.stateTag : "";
    const res = await fetch("/api/" + op, {
      method: data ? "POST" : "GET",
      headers: {
        "Content-Type": "application/json",
        "X-CSRFToken": this.state()?.csrf || this.csrf,
        ...(tag ? { "If-None-Match": tag } : {}),
      },
      body: JSON.stringify(data),
      cache: "no-store",
    });
    if (op === "state" && res.status === 304 && tag) return null;
    if (!res.ok)
      throw Error(
        res.status === 409
          ? "Der Geburtstag ist inzwischen vorbei. Bitte zurückgehen und die Person erneut öffnen."
          : res.status === 429
            ? "Bitte " + res.headers.get("Retry-After") + " Sekunden warten."
            : res.status === 401
              ? "Anmeldung prüfen."
              : "Anfrage fehlgeschlagen. Bitte Eingaben und Verbindung prüfen.",
      );
    const result = await res.json();
    if (op === "state") this.stateTag = res.headers.get("ETag") || "";
    return result;
  }
  async request(op: string, data?: unknown) {
    this.error.set("");
    this.info.set("");
    try {
      const response = await this.api(op, data);
      if (op === "state" && response === null) return true;
      if (op !== "state") this.stateTag = "";
      if (["save", "delete", "logout"].includes(op)) this.back();
      if (op === "delete") this.closePreview();
      this.state.set(response);
      if (
        this.focus() &&
        (op === "login" || op === "state") &&
        location.hash.startsWith("#person/")
      ) {
        setTimeout(() => {
          const person = this.previewPerson();
          if (person) this.preview(person);
        }, 50);
        if (response.user) history.replaceState(null, "", "/");
      }
      if (op === "save") this.info.set("Änderungen gespeichert.");
      if (op === "login") {
        this.password = "";
        await this.sync();
      }
      if (op === "logout") location.replace("/");
      if (op === "device") {
        const rule =
          this.mode === "smart"
            ? " Lebt sie in einer anderen Zeitzone, kommt zusätzlich eine um 8 Uhr bei ihr."
            : this.mode === "recipient"
              ? " Es gilt die Uhrzeit am Ort der Person."
              : " Es gilt deine Uhrzeit.";
        const next = this.nextReminder();
        this.infoTitle.set(
          this.pushState() === "on"
            ? "Erinnerung gespeichert"
            : "Erinnerungen aktiviert",
        );
        this.info.set(
          "Am Geburtstag einer Person bekommst du um " +
            this.hour +
            ":00 Uhr eine Push-Nachricht auf diesem Gerät." +
            rule +
            (next ? " Als Nächstes: " + next.name + ", " + next.text + "." : ""),
        );
      }
      if (op === "disable") {
        this.infoTitle.set("Erinnerungen deaktiviert");
        this.info.set("Dieses Gerät bekommt keine Geburtstags-Erinnerungen mehr.");
      }
      if (op === "revoke") this.info.set("Der alte Link ist ungültig.");
      return true;
    } catch (e) {
      this.error.set((e as Error).message);
      return false;
    }
  }
  async sync() {
    this.zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!this.state()?.user || !("serviceWorker" in navigator)) return;
    const reg = await navigator.serviceWorker
      .register("/sw.js")
      .catch(() => undefined);
    const sub = await reg?.pushManager?.getSubscription();
    if (sub)
      await this.request("sync", { endpoint: sub.endpoint, zone: this.zone });
  }
  // Reminder status on this device, read from the browser.
  pushState = signal<
    "checking" | "on" | "off" | "denied" | "unsupported" | "error"
  >("checking");
  reminderModes = [
    {
      id: "smart",
      title: "Meine Zeit plus Ortszeit",
      text: "Lebt die Person in einer anderen Zeitzone, kommt eine zweite Erinnerung um 8 Uhr bei ihr, wenn das mehr als eine Stunde später ist.",
    },
    {
      id: "local",
      title: "Meine Ortszeit",
      text: "Eine Erinnerung zur gewählten Uhrzeit in deiner Zeitzone.",
    },
    {
      id: "recipient",
      title: "Ortszeit der Person",
      text: "Eine Erinnerung zur gewählten Uhrzeit am Ort des Geburtstagskindes.",
    },
  ];
  pushBusy = signal(false);
  // What this device last saved, to show unsaved changes.
  savedHour = Number(localStorage.getItem("hour") ?? 8);
  savedMode = localStorage.getItem("mode") || "smart";
  showName = false;
  savedShowName = false;
  reminderDirty() {
    return this.hour !== this.savedHour || this.mode !== this.savedMode || this.showName !== this.savedShowName;
  }
  modeTitle(id: string) {
    return this.reminderModes.find((m) => m.id === id)?.title ?? "";
  }
  async checkPush() {
    if (
      !("Notification" in window) ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window)
    )
      return this.pushState.set("unsupported");
    if (Notification.permission === "denied")
      return this.pushState.set("denied");
    this.pushState.set("checking");
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (!sub) return this.pushState.set("off");
      const status = await this.api("push-status", { endpoint: sub.endpoint });
      if (status.active) {
        const dirty = this.reminderDirty();
        this.savedHour = status.hour;
        if (this.showName === this.savedShowName) this.showName = status.showName === true;
        this.savedShowName = status.showName === true;
        this.savedMode = status.mode;
        if (!dirty) {
          this.hour = status.hour;
          this.mode = status.mode;
        }
      }
      this.pushState.set(status.active ? "on" : "off");
    } catch {
      this.pushState.set("error");
    }
  }
  pushTestFeedback = signal("");
  async testPush() {
    if (!this.state()?.isAdmin || this.pushBusy() || this.pushState() !== "on") return;
    this.pushBusy.set(true);
    this.error.set("");
    this.info.set("");
    this.pushTestFeedback.set("");
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      await reg?.update();
      const sub = await reg?.pushManager.getSubscription();
      if (!sub) throw Error("Erinnerungen bitte erneut aktivieren.");
      const response = await fetch("/api/push-test", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": this.state()!.csrf,
        },
        body: JSON.stringify({ endpoint: sub.endpoint }),
      });
      const result = await response.json();
      if (!response.ok)
        throw Error(
          response.status === 429
            ? "Bitte " +
                (response.headers.get("Retry-After") || "60") +
                " Sekunden warten."
            : result.error || "Test konnte nicht versendet werden.",
        );
      this.pushTestFeedback.set(
        "Test an den Push-Dienst übergeben. Prüfe die Mitteilungen dieses Geräts. Das bestätigt noch nicht den Empfang.",
      );
    } catch (e) {
      this.pushTestFeedback.set((e as Error).message);
    } finally {
      await this.checkPush();
      this.pushBusy.set(false);
    }
  }

  nextReminder() {
    // The first birthday whose reminder time (start day at the chosen
    // hour) is still ahead.
    const at = (p: Person) => {
      const d = new Date(Date.parse(p.start!));
      d.setHours(this.hour, 0, 0, 0);
      return d.getTime();
    };
    const next = (this.state()?.people ?? [])
      .filter((p) => p.start && at(p) > Date.now())
      .sort((a, b) => at(a) - at(b))[0];
    if (!next) return null;
    const date = new Date(Date.parse(next.start!)).toLocaleDateString("de-DE", {
      weekday: "short",
      day: "numeric",
      month: "long",
      timeZone: next.zone,
    });
    const where =
      this.mode === "recipient" && next.zone !== this.zone
        ? " in " + this.city(next)
        : "";
    return {
      name: next.name,
      text: date + " um " + this.hour + ":00 Uhr" + where,
      when: this.when(next),
    };
  }
  async push(enable: boolean) {
    if (this.pushBusy()) return;
    this.pushBusy.set(true);
    try {
      if (enable && (await Notification.requestPermission()) !== "granted")
        throw Error();
      if (!(await navigator.serviceWorker.getRegistration())) throw Error();
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!enable) {
        this.pushBusy.set(true);
        if (sub && (await this.request("disable", { endpoint: sub.endpoint })))
          await sub.unsubscribe();
        await this.checkPush();
        this.pushBusy.set(false);
        return;
      }
      sub ??= await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: this.state()!.key,
      });
      if (
        await this.request("device", {
          ...sub.toJSON(),
          zone: this.zone,
          hour: this.hour,
          mode: this.mode,
          showName: this.showName,
        })
      ) {
        localStorage.setItem("hour", String(this.hour));
        localStorage.setItem("mode", this.mode);
        this.savedHour = this.hour;
        this.savedMode = this.mode;
        this.savedShowName = this.showName;
      }
    } catch {
      this.pushBusy.set(false);
      await this.checkPush();
      this.error.set(
        "Push nicht verfügbar. App installieren und Benachrichtigungen erlauben.",
      );
      return;
    }
    await this.checkPush();
    this.pushBusy.set(false);
  }
  // Calendar month view. Birthdays repeat yearly; 29 February falls on
  // the 28th in other years, as the reminders and card links do.
  calYear = new Date().getFullYear();
  calMonth = new Date().getMonth();
  weekdays = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
  monthNames = Array.from({ length: 12 }, (_, i) =>
    new Date(2000, i, 1).toLocaleDateString("de-DE", { month: "long" }),
  );
  shortMonths = Array.from({ length: 12 }, (_, i) =>
    new Date(2000, i, 1)
      .toLocaleDateString("de-DE", { month: "short" })
      .replace(".", ""),
  );
  calendarTitle() {
    return this.monthNames[this.calMonth] + " " + this.calYear;
  }
  shiftMonth(step: number) {
    this.resetShown();
    const d = new Date(this.calYear, this.calMonth + step, 1);
    this.calYear = d.getFullYear();
    this.calMonth = d.getMonth();
  }
  thisMonth() {
    this.resetShown();
    const d = new Date(this.now());
    this.calYear = d.getFullYear();
    this.calMonth = d.getMonth();
  }
  isThisMonth() {
    const d = new Date(this.now());
    return d.getFullYear() === this.calYear && d.getMonth() === this.calMonth;
  }
  calendarCells() {
    const y = this.calYear;
    const m = this.calMonth;
    const length = new Date(y, m + 1, 0).getDate();
    const leap = new Date(y, 1, 29).getMonth() === 1;
    const now = new Date(this.now());
    const people = this.state()?.people ?? [];
    const cells: { day: number; today: boolean; people: Person[] }[] = [];
    for (let day = 1; day <= length; day++) {
      cells.push({
        day,
        today:
          now.getFullYear() === y &&
          now.getMonth() === m &&
          now.getDate() === day,
        people: people.filter(
          (p) =>
            p.month === m + 1 &&
            (p.day === day || (!leap && m === 1 && p.day === 29 && day === 28)),
        ),
      });
    }
    return { offset: (new Date(y, m, 1).getDay() + 6) % 7, cells };
  }
  dayLabel(day: number, people: Person[]) {
    return (
      day +
      ". " +
      this.monthNames[this.calMonth] +
      ": " +
      people.map((p) => p.name).join(", ")
    );
  }
  // Lists show 8 people at a time; "Weitere anzeigen" adds the next 8.
  pageSize = 8;
  shown = 8;
  resetShown() {
    this.shown = this.pageSize;
  }
  showMore(rows: Person[]) {
    const first = rows[this.shown];
    this.shown += this.pageSize;
    // Keyboard and screen reader users continue at the first new row.
    if (first)
      setTimeout(() =>
        document
          .querySelector<HTMLElement>("#p" + first.id + " button")
          ?.focus(),
      );
  }
  jumpTo(p: Person) {
    const index = this.list().findIndex((q) => q.id === p.id);
    if (index >= this.shown)
      this.shown = Math.ceil((index + 1) / this.pageSize) * this.pageSize;
    setTimeout(() => this.scrollToRow(p));
  }
  scrollToRow(p: Person) {
    document
      .getElementById("p" + p.id)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  // Day and month picker in the editor; typing in the fields still works.
  datePicker = false;
  daysIn(month: number) {
    return Array.from(
      { length: new Date(2000, month || 1, 0).getDate() },
      (_, i) => i + 1,
    );
  }
  pickMonth(p: Person, month: number) {
    p.month = month;
    p.day = Math.min(p.day || 1, this.daysIn(month).length);
  }
  pickDay(p: Person, day: number) {
    p.day = day;
    this.datePicker = false;
  }
  list() {
    const people = this.state()!.people.filter((p) =>
      p.name
        .toLocaleLowerCase()
        .includes(this.query.toLocaleLowerCase().trim()),
    );
    return this.tab
      ? people
          .filter((p) => this.query.trim() || p.month === this.calMonth + 1)
          .sort((a, b) => a.month - b.month || a.day - b.day)
      : people.sort((a, b) => Date.parse(a.start!) - Date.parse(b.start!));
  }
  time(p: Person) {
    return new Date(this.now()).toLocaleString("de-DE", {
      timeZone: p.zone,
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  active(p: Person) {
    return (
      Date.parse(p.start!) <= this.now() && this.now() < Date.parse(p.expires!)
    );
  }
  validDate(p: Person) {
    return (
      p.day > 0 &&
      Number.isInteger(p.day) &&
      Number.isInteger(p.month) &&
      p.month >= 1 &&
      p.month <= 12 &&
      p.day <= new Date(2000, p.month, 0).getDate()
    );
  }
  otherScript(name: string) {
    return /[^\u0000-\u024f]/u.test(name);
  }
  // Yearly cycles, same order as api/cards/calendar.py. The first edition
  // ("luxury", "all") stays unchanged for people who already use it; new
  // cards use the second edition with Bordeaux, Champagner and Marmor.
  cycles: Record<string, string[]> = {
    luxury: ["onyx", "pearl", "jade", "deco"],
    all: ["onyx", "rose", "alpine", "pearl", "night", "sage", "deco", "sea", "jade"],
    luxury2: ["onyx", "bordeaux", "pearl", "champagne", "jade", "marble", "deco"],
    all2: [
      "onyx",
      "rose",
      "alpine",
      "pearl",
      "night",
      "sage",
      "deco",
      "sea",
      "jade",
      "bordeaux",
      "champagne",
      "marble",
    ],
  };
  cycleOf(p: Person) {
    return this.cycles[p.rotation ?? ""] ?? this.cycles["all2"];
  }
  designs = [
    { id: "onyx", title: "Onyx" },
    { id: "bordeaux", title: "Bordeaux" },
    { id: "champagne", title: "Champagner" },
    { id: "marble", title: "Marmor" },
    { id: "pearl", title: "Perlmutt" },
    { id: "jade", title: "Jade" },
    { id: "rose", title: "Blütenpost" },
    { id: "night", title: "Mondnacht" },
    { id: "sage", title: "Salbeigarten" },
    { id: "alpine", title: "Alpenglühen" },
    { id: "sea", title: "Meeresbrise" },
    { id: "deco", title: "Art déco" },
  ];
  celebration(theme: string) {
    if (["rose", "sage", "jade", "marble"].includes(theme)) return "flowers";
    if (["pearl", "night", "sea", "bordeaux"].includes(theme)) return "hearts";
    return "birthday";
  }
  celebrationLabel(theme: string) {
    return {
      flowers: "Blüten",
      hearts: "Herzen",
      birthday: "Geburtstagslichter",
    }[this.celebration(theme)];
  }
  designName(id: string) {
    return this.designs.find((d) => d.id === id)?.title;
  }
  choices(p: Person) {
    if (p.rotation === "fixed") return this.designs;
    const cycle = this.cycleOf(p);
    return this.designs.filter((d) => cycle.includes(d.id));
  }
  upcoming(p: Person) {
    const cycle = this.cycleOf(p);
    const start = cycle.indexOf(p.theme);
    return [0, 1, 2].map((n) => cycle[(start + n) % cycle.length]);
  }
  rotate(p: Person, mode: Rotation) {
    p.rotation = mode;
    if (mode !== "fixed" && !this.cycleOf(p).includes(p.theme))
      p.theme = "onyx";
  }
  suggestion() {
    const people = this.state()?.people ?? [];
    const count = (id: string) => people.filter((p) => p.theme === id).length;
    return this.designs
      .filter((d) => this.cycles["luxury2"].includes(d.id))
      .sort((a, b) => count(a.id) - count(b.id))[0].id;
  }
  create() {
    this.selectOccasion(0);
    window.scrollTo(0, 0);
    this.edit = {
      name: "",
      day: 1,
      month: 1,
      zone: this.zone,
      theme: this.suggestion(),
      rotation: "luxury2",
      message: "",
    };
  }
  change(p: Person) {
    this.selectOccasion(0);
    window.scrollTo(0, 0);
    this.edit = { rotation: "fixed", ...p };
  }
  remove(p: Person) {
    if (confirm("Person und Karte löschen?"))
      this.request("delete", { id: p.id });
  }
  async share(p: Person) {
    const url =
      (this.state()?.publicCardOrigin || location.origin) + "/#c/" + p.link;
    try {
      const nativeShare = typeof navigator.share === "function";
      if (nativeShare) await navigator.share({ url });
      else {
        await navigator.clipboard.writeText(url);
        this.info.set("Link kopiert.");
      }
      // Counting is optional and must never turn a successful share into an error.
      void this.api("share-count", {
        theme: p.theme, kind: nativeShare ? "shared" : "copied", id: p.id,
      }).catch(() => {});
    } catch {
      this.info.set("Nicht geteilt.");
    }
  }
}
bootstrapApplication(App);
