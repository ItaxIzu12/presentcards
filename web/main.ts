// Sealday's root component: account state, API calls, navigation, messages
// and the card preview. Each screen is its own component in app/ and reaches
// this shared state through the APP token.
import { Component, computed, effect, forwardRef, signal } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { Admin } from "./admin";
import { Account } from "./app/account";
import { APP } from "./app/app-ref";
import { CardOptions } from "./app/card-options";
import { cardStatus } from "./app/card-status";
import { currentZone, inline, isActive, monthNames, whenLabel, zoneCity, type Dated } from "./app/dates";
import { designs, suggestion } from "./app/designs";
import { Editor } from "./app/editor";
import { Feedback, type Message } from "./app/feedback";
import { Greeting } from "./app/greeting";
import { Landing } from "./app/landing";
import { OccasionArea } from "./app/occasion-area";
import { newOccasion, OccasionEditor, type OccasionDraft } from "./app/occasion-editor";
import { Overview } from "./app/overview";
import { PeopleImport } from "./app/people-import";
import { ReminderSettings, Reminders } from "./app/reminders";
import { SignIn } from "./app/sign-in";
import { settled } from "./app/relations";
import { copySenders, finished } from "./app/signers";
import { Toast } from "./app/toast";
import { Traditions } from "./app/traditions";
import type { Card, Person, State } from "./app/types";
import { workerVersion } from "./app/worker-version";

/** Parts of the start page, by the ids of their headings' sections. The same list is in theme.js. */
const parts = ["#start", "#demo", "#ablauf", "#anlaesse", "#funktionen", "#fragen", "#konto"];
/** Every place a visitor without an account can go to without loading the page again. */
const door = new RegExp("^$|^(" + parts.join("|") + "|#anmelden|#einladung|#invite/.*)$");

const serverTrouble = "Sealday hat gerade ein Problem. Bitte später erneut versuchen.";

@Component({
  selector: "pc-root",
  imports: [Account, Admin, CardOptions, Editor, Feedback, Greeting, Landing, OccasionArea, OccasionEditor, Overview, PeopleImport, Reminders, SignIn, Toast, Traditions],
  templateUrl: "app.html",
  providers: [{ provide: APP, useExisting: forwardRef(() => App) }],
})
export class App {
  state = signal<State | null>(null);
  error = signal("");
  info = signal("");
  // Confirmations ("Erinnerungen aktiviert", "Änderungen gespeichert", …)
  // fade out after 4 s; errors stay until the next action. An optional
  // title leads the pop-up.
  infoTitle = signal("");
  private infoTimer?: ReturnType<typeof setTimeout>;
  zone = currentZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
  zones = [...new Set(Intl.supportedValuesOf("timeZone").map(currentZone))].sort();
  now = signal(Date.now());
  designs = designs;
  reminders = new ReminderSettings();
  // A single-use sign-up link: /#invite/<token>
  private inviteCode = signal(location.hash.startsWith("#invite/") ? location.hash.slice(8) : "");
  get invite() {
    return this.inviteCode();
  }
  set invite(code: string) {
    this.inviteCode.set(code);
  }

  // Visitors without an account. The parts of the start page and the forms are
  // reached by hash, so its links are plain ones and the back button works.
  private hash = signal(location.hash);
  /** Someone has signed in on this device before: straight to the form. The same rule is in theme.js. */
  private known = signal(!!(localStorage.getItem("known") || localStorage.getItem("push")));
  visit = computed(() => {
    const hash = this.hash();
    if (hash.startsWith("#invite/") || hash === "#einladung") return "join";
    return parts.includes(hash) || (!hash && !this.known()) ? "site" : "login";
  });
  /** The start page does not wait for the server. */
  atDoor = computed(() => !this.state()?.user && this.visit() === "site");
  /** The card from the demo, only kept until the page is left. */
  tried: Card | null = null;
  go(hash: string) {
    history.replaceState(null, "", "/" + hash);
    this.hash.set(hash);
  }
  private arrive() {
    const target = this.hash() && document.getElementById(this.hash().slice(1));
    if (target) {
      target.scrollIntoView();
      target.querySelector<HTMLElement>(":is(h1, h2)[tabindex]")?.focus({ preventScroll: true });
    } else {
      window.scrollTo(0, 0);
      // On a slow device someone may already be typing in the form.
      if (!document.getElementById("content")?.contains(document.activeElement)) this.focusContent();
    }
  }
  /** A new account starts with the card from the demo, if there is one. */
  welcome() {
    const card = this.tried;
    this.tried = null;
    if (!card) return false;
    const { name, theme, language = "de", headline = "", message, senders = [] } = card;
    const text = { theme, language, headline, message, closing: "", senders };
    if (card.kind) this.occasionDraft.set({ ...newOccasion(card.kind, null, this.zone), recipient: name, ...text });
    else {
      this.create();
      this.edit = { ...this.edit!, name, ...text, rotation: "fixed" };
    }
    return true;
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
    addEventListener("beforeunload", (e) => {
      if (this.unsaved()) e.preventDefault();
    });
    addEventListener("hashchange", () => {
      if (this.state()?.user || !door.test(location.hash)) return location.reload();
      if (location.hash.startsWith("#invite/")) this.invite = location.hash.slice(8);
      this.error.set("");
      this.hash.set(location.hash);
      if (!this.state()) this.loadState();
      setTimeout(() => this.arrive());
    });
    // The parts written in index.html belong to the start page only.
    // Signed in they leave the document, not only the screen.
    const title = document.title;
    const below = document.querySelector(".page.below")!;
    effect(() => {
      const site = this.atDoor();
      if (site) document.querySelector("pc-root")!.after(below);
      else below.remove();
      document.documentElement.classList.toggle("pc-app", !site);
      this.paintBar();
      document.title = site ? title : title.split(" · ")[0]!;
    });
    effect(() => {
      if (!this.state()?.user) return;
      localStorage.setItem("known", "1");
      this.known.set(true);
      if (door.test(location.hash) && !location.hash.startsWith("#invite/")) this.go("");
    });
    if (parts.includes(location.hash)) setTimeout(() => this.arrive());
    addEventListener("pageshow", (e) => {
      if (e.persisted) location.reload();
    });
    this.loadState().then(() => this.sync());
    // A new service worker has taken over: tell the server what it understands.
    navigator.serviceWorker?.addEventListener("controllerchange", () => this.sync());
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

  // Theme and focus
  dark =
    localStorage.getItem("pc-mode") === "dark" ||
    (!localStorage.getItem("pc-mode") &&
      matchMedia("(prefers-color-scheme: dark)").matches);
  toggle() {
    this.dark = !this.dark;
    localStorage.setItem("pc-mode", this.dark ? "dark" : "light");
    document.documentElement.classList.toggle("pc-dark", this.dark);
    this.paintBar();
  }
  /** The browser's own bar continues the top of the page. The same colours are in theme.js. */
  private paintBar() {
    // Neutral until the server has said whether someone is signed in.
    const [light, dark] = this.atDoor() || (this.state() && !this.state()!.user) ? ["#f2c9c3", "#4a1f2c"] : ["#f5f5f3", "#17171b"];
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", this.dark ? dark! : light!);
  }
  /** Offer to report only what the user cannot solve. */
  canReport = computed(() => !!this.state()?.user && this.error() === serverTrouble && this.feedback() === null);
  focusContent() {
    document.getElementById("content")?.focus();
  }

  // Messages
  toastLife() {
    // Long confirmations get a little more reading time.
    return this.info().length > 100 ? 7000 : 4000;
  }
  /** The form for a message to the operator: null while closed, else what went wrong or "". */
  feedback = signal<string | null>(null);
  /** What this account has sent, null until it was asked for. */
  messages = signal<Message[] | null>(null);
  /** The request the server could not answer, "save (500)". No content, no address. */
  trouble = signal("");
  dismissToast() {
    this.info.set("");
    this.error.set("");
  }

  /**
   * Whether to point at the reminders: this account gets none on this device,
   * and nobody has said that it should stay that way.
   */
  silent() {
    return localStorage.getItem("push") !== this.state()?.user && !localStorage.getItem("no-push");
  }
  staySilent() {
    localStorage.setItem("no-push", "1");
  }

  // Navigation. View state lives here so it survives the editor and
  // switching between overview and calendar.
  // 3 is the account administration, 4 the own account, 6 the choice of holidays.
  places = [
    { tab: 0, title: "Übersicht", icon: "home" },
    { tab: 1, title: "Kalender", icon: "calendar" },
    { tab: 5, title: "Anlässe", icon: "calendar-heart" },
    { tab: 2, title: "Erinnerungen", icon: "bell" },
  ];
  tab = /^#occasions?(\/|$)/.test(location.hash) ? 5 : 0;
  query = "";
  pageSize = 8;
  shown = 8;
  /** Only show people of this group, "" for everyone. */
  group = "";
  calYear = new Date().getFullYear();
  calMonth = new Date().getMonth();
  edit: Person | null = null;
  // The occasions area has routes of its own: /#occasions, and for a notification
  // /#occasion/<id>, which opens the card, or /#occasions/<holiday>.
  occasionDraft = signal<OccasionDraft | null>(null);
  occasionWanted = signal(/^#occasion\/\d+$/.test(location.hash) ? Number(location.hash.slice(10)) : 0);
  /** The holiday whose reminder was tapped: /#occasions/christmas shows all of its cards. */
  holidayWanted = signal(/^#occasions\/([a-z-]{1,16})$/.exec(location.hash)?.[1] ?? "");
  showOccasion(id: number) {
    this.switchTab(5);
    this.occasionWanted.set(id);
  }
  switchTab(i: number) {
    this.tab = i;
    history.replaceState(null, "", i === 5 ? "/#occasions" : "/");
    this.info.set("");
    this.error.set("");
    this.resetShown();
    this.query = "";
    this.group = "";
    this.closePreview();
    window.scrollTo(0, 0);
  }
  resetShown() {
    this.shown = this.pageSize;
  }
  back() {
    if (this.edit) this.settle();
    this.edit = null;
    window.scrollTo(0, 0);
  }

  // Importing covers the screen like an editor and leads back to where it began.
  importing = signal(false);
  openImport() {
    if (!this.leaving()) return;
    this.edit = null;
    this.dismissToast();
    this.importing.set(true);
    window.scrollTo(0, 0);
  }
  leaveImport(tab = this.tab) {
    this.importing.set(false);
    this.switchTab(tab);
    this.settle();
  }

  // Occasions opened from a person lead back to that person.
  private from = 0;
  cameBack = false;
  openOccasion(p: Person, draft: OccasionDraft) {
    if (!this.leaving()) return;
    this.from = p.id!;
    this.edit = null;
    this.occasionDraft.set(draft);
    window.scrollTo(0, 0);
  }
  leaveOccasion() {
    this.occasionDraft.set(null);
    const person = this.state()?.people.find((p) => p.id === this.from);
    this.from = 0;
    if (person) {
      this.cameBack = true;
      this.change(person);
    } else {
      this.settle();
      window.scrollTo(0, 0);
    }
  }

  /** Set by the open editor: whether it holds something that is not saved. */
  unsaved = () => false;
  /** Everything that leaves an editor asks here first. iPhones never fire "beforeunload". */
  leaving() {
    if (this.unsaved() && !confirm("Änderungen verwerfen?")) return false;
    this.unsaved = () => false;
    return true;
  }
  logout() {
    if (!this.leaving()) return;
    this.importing.set(false);
    this.request("logout", {});
  }

  /** An editor has closed, and with it the focused element: go on at the content. */
  settle() {
    setTimeout(() => document.getElementById("content")?.focus({ preventScroll: true }));
  }

  // People, as every screen shows them
  active(p: Dated) {
    return isActive(p, this.now());
  }
  when(p: Dated) {
    return whenLabel(p, this.now());
  }
  /** "15. März, in 6 Tagen" */
  birthday(p: Person) {
    return p.day + ". " + monthNames[p.month - 1] + ", " + inline(this.when(p));
  }
  status(p: Dated) {
    return cardStatus(p, this.now(), this.zone);
  }
  city(p: Pick<Person, "zone">) {
    return zoneCity(p.zone);
  }
  time(p: Pick<Person, "zone">) {
    return new Date(this.now()).toLocaleString("de-DE", {
      timeZone: p.zone,
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  create() {
    // On a phone a message covers the top of the form.
    this.dismissToast();
    window.scrollTo(0, 0);
    this.edit = {
      name: "",
      // Nothing preset: a date nobody chose must not be saved.
      day: 0,
      month: 0,
      zone: this.zone,
      theme: suggestion(this.state()?.people ?? []),
      rotation: "luxury2",
      early: 0,
      remind: "usual",
      relation: "",
      relationLabel: "",
      language: "de",
      formal: false,
      plural: false,
      we: false,
      message: "",
      senders: [],
    };
  }
  change(p: Person) {
    window.scrollTo(0, 0);
    this.edit = { rotation: "fixed", ...p, senders: copySenders(p.senders) };
  }
  async saveGreeting(p: Person) {
    const first = !p.id && !this.state()?.people.length;
    const saved = await this.request("save", {
      ...p,
      ...settled(p),
      occasions: undefined, // saved on their own
      headline: p.headline?.trim() || "",
      message: p.message.trim(),
      senders: finished(p.senders),
      signature: undefined, // follows from the senders
    });
    if (saved && !p.id) {
      if (first) this.infoTitle.set("Deine erste Karte");
      this.info.set(p.name.trim() + " ist eingetragen." + (first ? " " + this.firstCard() : ""));
    }
  }
  /** What happens next, once: later everyone knows. */
  private firstCard() {
    const [p] = this.state()!.people;
    if (!p) return "";
    return this.active(p)
      ? "Die Karte lässt sich heute schon teilen."
      : `Am ${p.day}. ${monthNames[p.month - 1]} liegt hier die Karte zum Teilen bereit.`;
  }
  remove(p: Person) {
    if (confirm(p.name + (p.occasions?.length ? " mit Karte und allen Anlässen löschen?" : " mit Karte löschen?") + " Das lässt sich nicht rückgängig machen."))
      this.request("delete", { id: p.id });
  }
  renew(p: Person) {
    if (confirm("Link erneuern? Der bisherige Kartenlink funktioniert danach nicht mehr."))
      this.request("revoke", { id: p.id });
  }
  /** Birthdays are counted by design, occasions are not part of the statistics. */
  async share(p: { link?: string; theme: string; id?: number }, counted = true) {
    const url =
      (this.state()?.publicCardOrigin || location.origin) + "/#c/" + p.link;
    let kind = "copied";
    try {
      if (typeof navigator.share === "function") {
        try {
          await navigator.share({ url });
          kind = "shared";
        } catch (e) {
          // Closing the menu is a decision; anything else still gets the link.
          if ((e as Error).name === "AbortError") return this.info.set("Nicht geteilt.");
        }
      }
      if (kind === "copied") {
        await navigator.clipboard.writeText(url);
        this.info.set("Link kopiert.");
      }
    } catch {
      this.error.set("Der Link ließ sich nicht kopieren. Markiere ihn hier und kopiere ihn selbst: " + url);
      return;
    }
    // Counting is optional and must never turn a successful share into an error.
    if (counted)
      void this.api("share-count", { theme: p.theme, kind, id: p.id }).then(() => this.noteShared(p.id)).catch(() => {});
  }
  /** The server keeps the year; this saves the page from asking for everything again. */
  private noteShared(id?: number) {
    this.state.update((s) => s && {
      ...s,
      people: s.people.map((p) =>
        p.id === id && p.occurrenceYear && !p.shared?.includes(p.occurrenceYear)
          ? { ...p, shared: [...(p.shared ?? []), p.occurrenceYear] }
          : p,
      ),
    });
  }

  // Card preview opens in a native modal dialog (Escape, focus return and
  // the inert background come from the browser).
  focus = signal<number>(location.hash.startsWith("#person/") ? Number(location.hash.split("/")[1]) : 0);
  previewOpen = signal(false);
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

  // Server
  // One state request at a time: start-up and a visibility change at the
  // same moment used to fetch /api/state twice.
  private stateLoad?: Promise<boolean>;
  loadState() {
    return (this.stateLoad ??= this.request("state").finally(
      () => (this.stateLoad = undefined),
    ));
  }
  private stateTag = "";
  async api(op: string, data?: unknown) {
    const tag = op === "state" ? this.stateTag : "";
    const res = await fetch("/api/" + op, {
      method: data ? "POST" : "GET",
      headers: {
        "Content-Type": "application/json",
        "X-CSRFToken": this.state()?.csrf || "",
        ...(tag ? { "If-None-Match": tag } : {}),
      },
      body: JSON.stringify(data),
      cache: "no-store",
    }).catch(() => {
      throw Error("Keine Verbindung zu Sealday. Bitte später erneut versuchen.");
    });
    if (op === "state" && res.status === 304 && tag) return null;
    if (res.status >= 500) {
      this.trouble.set(`${op} (${res.status})`);
      throw Error(serverTrouble);
    }
    // These explain their refusals, everything else stays general.
    const explained = op.startsWith("account/")
      ? [400, 403]
      : op.startsWith("occasions/")
        ? [400, 409]
        : op === "save"
          ? [409]
          : op === "people/import" || op.startsWith("feedback/") || op.startsWith("invites/")
            ? [400, 403, 404, 409]
            : [];
    const reason =
      !res.ok && explained.includes(res.status)
        ? (await res.json().catch(() => ({}))).error
        : "";
    if (!res.ok)
      throw Error(
        reason ? reason : res.status === 409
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
      if (op === "login") await this.sync();
      if (op === "logout") location.replace("/");
      if (op === "revoke") this.info.set("Der alte Link ist ungültig.");
      return true;
    } catch (e) {
      // Visitors asked for nothing, and the start page works without the server.
      if (op !== "state" || !this.atDoor()) this.error.set((e as Error).message);
      return false;
    }
  }
  /** The account is gone on the server: forget it on this device as well. */
  async accountDeleted() {
    for (const key of ["push", "no-push", "hour", "mode", "style", "known"]) localStorage.removeItem(key);
    this.known.set(false);
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      await (await reg?.pushManager?.getSubscription())?.unsubscribe();
    } catch {
      // Without a server entry the subscription stays silent anyway.
    }
    this.reminders = new ReminderSettings();
    this.tab = 0;
    this.stateTag = "";
    if (!(await this.request("state")) || this.state()?.user)
      return location.replace("/");
    this.infoTitle.set("Konto gelöscht");
    this.info.set("Dein Konto und alle Daten darin sind gelöscht.");
  }
  private pushHint = false;
  async sync() {
    this.zone = currentZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
    if (!this.state()?.user || !("serviceWorker" in navigator)) return;
    const reg = await navigator.serviceWorker
      .register("/sw.js")
      .catch(() => undefined);
    if (!reg?.pushManager) return;
    const sub = await reg.pushManager.getSubscription();
    const synced =
      !sub ||
      (await this.request("sync", {
        endpoint: sub.endpoint,
        zone: this.zone,
        ...(await workerVersion()),
      }));
    // The browser or the push service can end a subscription on its own.
    // Without this hint the device would just stay silent. Once per start:
    // sync also runs whenever the app comes back to the foreground.
    if (
      synced &&
      !this.pushHint &&
      localStorage.getItem("push") === this.state()?.user &&
      !(sub && this.state()?.pushActive)
    ) {
      this.pushHint = true;
      this.error.set(
        "Erinnerungen sind auf diesem Gerät nicht mehr aktiv. Schalte sie unter „Erinnerungen“ wieder ein.",
      );
    }
  }
}
// theme.js is already on its way to card.html with a card link.
if (!location.hash.startsWith("#c/")) bootstrapApplication(App);
