import { Component, effect, inject, signal, untracked } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { APP } from "./app-ref";
import { choiceText, differs } from "./reminder-choice";
import { inline, zoneCity } from "./dates";
import { longDay, noticeOf } from "./notice";
import { kindOf } from "./occasion-cards";
import { draftOf } from "./occasion-editor";
import { addressed, occasionTitle, type Addressed } from "./occasion-names";
import type { NextReminder, Person, TodayReminder } from "./types";
import { workerVersion } from "./worker-version";

/** A birthday, or an occasion with its recipient. */
type Found = Pick<Person, "name" | "zone" | "start" | "expires"> & Partial<Pick<Addressed, "occasion">>;

/**
 * What this device should be reminded about. Lives on the root component so
 * unsaved choices survive a switch to another tab.
 */
export class ReminderSettings {
  hour = Number(localStorage.getItem("hour") ?? 8);
  mode = localStorage.getItem("mode") || "smart";
  showName = false;
  // What this device last saved, to show unsaved changes.
  savedHour = this.hour;
  savedMode = this.mode;
  savedShowName = false;
  reminderDirty() {
    return (
      this.hour !== this.savedHour ||
      this.mode !== this.savedMode ||
      this.showName !== this.savedShowName
    );
  }
  /** Whether the next reminder would come at another time once this is saved. */
  timeDirty() {
    return this.hour !== this.savedHour || this.mode !== this.savedMode;
  }
  discard() {
    this.hour = this.savedHour;
    this.mode = this.savedMode;
    this.showName = this.savedShowName;
  }
}

/** The reminders tab: status, next reminder, settings and what the notification will say. */
@Component({
  selector: "pc-reminders",
  imports: [FormsModule],
  templateUrl: "reminders.html",
})
export class Reminders {
  app = inject(APP);
  r = this.app.reminders;
  zoneCity = zoneCity;
  hours = Array.from({ length: 24 }, (_, i) => i);
  hourChips = [7, 8, 9, 12, 18, 20];
  reminderModes = [
    {
      id: "smart",
      title: "Meine Uhrzeit, dazu 8 Uhr bei der Person",
      text: "Lebt jemand in einer anderen Zeitzone und ist es dort später 8 Uhr, erinnert dich Sealday dann noch einmal.",
    },
    {
      id: "local",
      title: "Meine Ortszeit",
      text: "Eine Erinnerung, wenn es bei dir so spät ist.",
    },
    {
      id: "recipient",
      title: "Ortszeit der Person",
      text: "Eine Erinnerung, wenn es bei der Person so spät ist. Bei dir kann das nachts sein.",
    },
  ];
  // Reminder status on this device, read from the browser.
  pushState = signal<
    "checking" | "on" | "off" | "denied" | "unsupported" | "error"
  >("checking");
  pushBusy = signal(false);
  pushTestFeedback = signal("");
  // Today's reminders on this device, as the server last reported them.
  today = signal<TodayReminder[]>([]);
  next = signal<NextReminder | null>(null);
  missed = signal<{ person: number | null; occasion?: number; holiday?: string; date: string }[]>([]);
  // False while this device's service worker would call occasions birthdays.
  occasionsReady = signal(true);
  // The same for reminders ahead of a birthday.
  earlyReady = signal(true);
  leadReady = signal(true);
  senderDown = signal(false);
  checkedAt = signal("");
  rescheduleFeedback = signal("");

  constructor() {
    void this.checkPush();
    // What is planned changes while this page is open: a reminder goes out, a
    // birthday is added on another device, the time zone changes. So it is
    // read again with the state, every minute and on coming back to the app.
    effect(() => {
      this.app.now();
      this.app.state();
      untracked(() => void this.follow());
    });
  }
  private following = false;
  private async follow() {
    if (this.pushState() !== "on" || this.pushBusy() || this.following || document.hidden) return;
    this.following = true;
    await this.checkPush(true);
    this.following = false;
  }
  modeTitle(id: string) {
    return this.reminderModes.find((m) => m.id === id)?.title ?? "";
  }
  /** "quiet" keeps the page as it is if there is no answer, or if someone is saving. */
  async checkPush(quiet = false) {
    if (
      !("Notification" in window) ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window)
    )
      return this.pushState.set("unsupported");
    if (Notification.permission === "denied")
      return this.pushState.set("denied");
    // Checking again leaves the page as it is until there is an answer.
    if (this.pushState() !== "on") this.pushState.set("checking");
    const r = this.r;
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (!sub) return this.pushState.set("off");
      const status = await this.app.api("push-status", {
        endpoint: sub.endpoint,
      });
      if (quiet && this.pushBusy()) return;
      this.apply(status);
      if (status.active) {
        localStorage.setItem("push", this.app.state()?.user ?? "");
        const dirty = r.reminderDirty();
        r.savedHour = status.hour;
        if (r.showName === r.savedShowName)
          r.showName = status.showName === true;
        r.savedShowName = status.showName === true;
        r.savedMode = status.mode;
        if (!dirty) {
          r.hour = status.hour;
          r.mode = status.mode;
        }
      }
      this.pushState.set(status.active ? "on" : "off");
    } catch {
      if (!quiet) this.pushState.set("error");
    }
  }
  async testPush() {
    const app = this.app;
    if (!app.state()?.isAdmin || this.pushBusy() || this.pushState() !== "on")
      return;
    this.pushBusy.set(true);
    app.error.set("");
    app.info.set("");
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
          "X-CSRFToken": app.state()!.csrf,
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
  /** Plan today's reminders on this device again, at the chosen time or now. */
  async reschedule() {
    if (this.pushBusy() || this.pushState() !== "on") return;
    this.pushBusy.set(true);
    this.rescheduleFeedback.set("");
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (!sub) throw Error("Erinnerungen bitte erneut aktivieren.");
      const status = await this.app.api("push-reschedule", {
        endpoint: sub.endpoint,
      });
      this.apply(status);
      const next = (status.today as TodayReminder[]).find(
        (n) => n.status === "scheduled",
      );
      this.rescheduleFeedback.set(
        status.planned && next
          ? Date.parse(next.dueAt) > Date.parse(status.now) + 60000
            ? "Neu geplant für " + this.clock(next.dueAt) + " Uhr."
            : "Neu geplant. Die Erinnerung geht in der nächsten Minute raus."
          : "Es gibt nichts neu zu planen. Offene Erinnerungen behalten ihre Uhrzeit.",
      );
    } catch (e) {
      this.rescheduleFeedback.set(
        (e as Error).message ||
          "Neu planen hat nicht geklappt. Bitte Verbindung prüfen.",
      );
    } finally {
      this.pushBusy.set(false);
    }
  }
  canReschedule() {
    return this.today().some((n) =>
      ["delivered", "failed", "passed"].includes(n.status),
    );
  }
  private find(n: { person: number | null; occasion?: number }): Found | undefined {
    const state = this.app.state();
    // An occasion this page has not loaded yet must not pass for a birthday.
    return n.occasion
      ? addressed(state).find((c) => c.occasion.id === n.occasion)
      : state?.people.find((p) => p.id === n.person);
  }
  /** "Lena", "Lena, Hochzeitstag" for an occasion, "Weihnachten" for all cards of a holiday. */
  name(n: { person: number | null; occasion?: number; holiday?: string }) {
    const found = this.find(n);
    if (n.holiday && found?.occasion) return occasionTitle(found.occasion);
    if (!found) return n.occasion ? "Anlass" : "";
    return found.name + (found.occasion ? ", " + occasionTitle(found.occasion) : "");
  }
  hasOccasions() {
    return !!addressed(this.app.state()).length;
  }
  hasEarly() {
    return !!this.app.state()?.people.some((p) => p.early);
  }
  hasLead() {
    return addressed(this.app.state()).some((c) => c.occasion.early);
  }
  /** Everything reminded of in another way than set on this page, to find it again. */
  exceptions() {
    const state = this.app.state();
    return [
      ...(state?.people ?? []).filter(differs).map((p) => ({
        key: "p" + p.id, name: p.name, text: choiceText(p, "am Geburtstag"), open: () => this.app.change(p),
      })),
      ...addressed(state)
        .filter((c) => !c.occasion.past && differs(c.occasion))
        .map((c) => ({
          key: "o" + c.occasion.id,
          name: c.name + ", " + occasionTitle(c.occasion),
          text: choiceText(c.occasion, "am Tag selbst"),
          open: () => {
            this.app.occasionDraft.set(draftOf(c));
            window.scrollTo(0, 0);
          },
        })),
    ];
  }
  clock(iso: string | null) {
    return iso
      ? new Date(iso).toLocaleTimeString("de-DE", {
          hour: "2-digit",
          minute: "2-digit",
        })
      : "";
  }
  /** What happened to one reminder. "Übergeben" never claims it was seen. */
  statusText(n: TodayReminder) {
    const at = this.clock;
    switch (n.status) {
      case "planned":
        return "Geplant für " + at(n.dueAt) + " Uhr";
      case "scheduled":
        return "Neu geplant für " + at(n.dueAt) + " Uhr";
      case "due":
        return this.senderDown()
          ? "Fällig. Der Versand steht gerade still und wird nachgeholt, solange " +
              (n.occasion ? "der Tag läuft" : "die Karte gilt")
          : "Fällig, geht in der nächsten Minute raus";
      case "sending":
        return "Wird gerade versendet";
      case "retry":
        return "Neuer Versuch um " + at(n.retryAt) + " Uhr";
      case "delivered":
        return "Um " + at(n.deliveredAt) + " Uhr an den Push-Dienst übergeben";
      case "failed":
        return "Versand fehlgeschlagen";
      case "expired":
        return n.occasion
          ? "Nicht mehr gesendet, der Tag ist vorbei"
          : "Nicht mehr gesendet, die Karte ist abgelaufen";
      case "passed":
        return "Nicht gesendet. Zu deiner Uhrzeit waren Erinnerungen hier noch nicht an";
      case "skipped":
        return "Zweite Erinnerung entfällt, ihre Stunde ist vorbei";
    }
  }
  /** One plain sentence on why a reminder is late or failed, if it is. */
  statusDetail(n: TodayReminder) {
    const parts: string[] = [];
    if (n.receivedAt)
      parts.push("Das Gerät hat sie um " + this.clock(n.receivedAt) + " Uhr empfangen.");
    if (n.status === "delivered" && n.attempts > 1)
      parts.push("Erst beim " + n.attempts + ". Versuch angenommen.");
    if (["retry", "failed"].includes(n.status) && n.error) {
      const code = Number(n.error);
      parts.push(
        n.error === "network"
          ? "Der Push-Dienst war nicht erreichbar."
          : n.error === "config"
            ? "Die Push-Einstellungen des Servers sind unvollständig."
            : code === 429
              ? "Der Push-Dienst hat um eine Pause gebeten."
              : code >= 500
                ? "Der Push-Dienst hatte eine Störung."
                : code
                  ? "Der Push-Dienst hat die Nachricht abgelehnt. Erinnerungen hier deaktivieren und wieder aktivieren."
                  : "",
      );
    }
    return parts.filter(Boolean).join(" ");
  }
  kindLabel(n: TodayReminder) {
    return n.kind === "recipient" && this.r.savedMode === "smart"
      ? " · Ortszeit der Person"
      : "";
  }
  /**
   * The reminder this device gets next, as the server plans it with the saved
   * settings. When it comes is one thing, what the notification says another:
   * that is notice().
   */
  nextReminder() {
    const app = this.app;
    const next = this.next();
    const found = next && this.find(next);
    if (!found) return null;
    const at = new Date(next.at);
    const there = next.kind === "recipient" && found.zone !== app.zone;
    return {
      name: this.name(next),
      about: this.about(next, found),
      date: this.moment(at, there ? found.zone : app.zone),
      here: this.moment(at, app.zone),
      place: there
        ? "Ortszeit in " + app.city(found) + ". Bei dir ist es dann " + this.moment(at, app.zone) + "."
        : "Deine Ortszeit",
    };
  }
  /** "Freitag, 25. Dezember, 07:00 Uhr", with the year if it is another one. */
  private moment(at: Date, timeZone: string) {
    const year = (d: Date) => d.toLocaleDateString("de-DE", { timeZone, year: "numeric" });
    const day = at.toLocaleDateString("de-DE", {
      weekday: "long",
      day: "numeric",
      month: "long",
      ...(year(at) === year(new Date(this.app.now())) ? {} : { year: "numeric" }),
      timeZone,
    });
    return day + ", " + at.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone }) + " Uhr";
  }
  /** "Lena hat morgen Geburtstag.", "In 2 Tagen ist Weihnachten." */
  private about(next: NextReminder, found: Found) {
    const { name, zone, occasion } = found;
    if (next.date && occasion) return noticeOf({ name, occasion, date: next.date }).body;
    if (next.date) return name + " hat am " + longDay(next.date) + " Geburtstag.";
    const day = { ...found, ...occasion, zone };
    // Once today's reminder is out, the next one is about another year.
    const when = Date.parse(next.at) < Date.parse(day.expires!) ? this.app.when(day) : "";
    if (!occasion) return name + " hat " + (when ? inline(when) + " " : "") + "Geburtstag.";
    const title = occasionTitle(occasion);
    if (occasion.label) return title + (when ? ", " + inline(when) : "") + ". Karte für " + name + ".";
    const holiday = kindOf(occasion.kind).short ?? title;
    return (when ? when + " ist " + holiday : holiday) + ". " + (next.cards! > 1 ? next.cards + " Karten" : "Karte für " + name) + ".";
  }
  /**
   * What the notification says. Follows the choice about names at once, and
   * shows an example while nothing is planned.
   */
  notice() {
    const next = this.next();
    const found = next ? this.find(next) : undefined;
    const someone = found ?? this.app.state()?.people[0] ?? { name: "Lena" };
    return noticeOf({
      name: this.r.showName ? someone.name : "",
      occasion: found?.occasion,
      date: found && next?.date,
      cards: found && next?.cards,
    });
  }
  /** What this device was never reminded of last week, e.g. after an outage. */
  missedText() {
    return this.missed()
      .map((n) => this.name(n) + " (" + longDay(n.date) + ")")
      .join(", ");
  }
  private apply(status: any) {
    this.today.set(status.today ?? []);
    this.next.set(status.next ?? null);
    this.missed.set(status.missed ?? []);
    this.occasionsReady.set(status.occasionsReady !== false);
    this.earlyReady.set(status.earlyReady !== false);
    this.leadReady.set(status.leadReady !== false);
    this.senderDown.set(status.senderDown === true);
    this.checkedAt.set(this.clock(status.now));
  }
  async push(enable: boolean) {
    const app = this.app;
    const r = this.r;
    if (this.pushBusy()) return;
    this.pushBusy.set(true);
    try {
      if (enable && (await Notification.requestPermission()) !== "granted")
        throw Error();
      if (!(await navigator.serviceWorker.getRegistration())) throw Error();
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!enable) {
        if (sub && (await app.request("disable", { endpoint: sub.endpoint }))) {
          await sub.unsubscribe();
          localStorage.removeItem("push");
          app.infoTitle.set("Erinnerungen deaktiviert");
          app.info.set(
            "Dieses Gerät bekommt keine Erinnerungen mehr.",
          );
        }
        await this.checkPush();
        this.pushBusy.set(false);
        return;
      }
      if (sub && this.pushState() === "off") {
        // The server does not know it for this account: it is from someone who
        // signed in here before, or it has ended. A new one is this account's
        // own, and the previous account no longer reaches this device.
        await sub.unsubscribe();
        sub = null;
      }
      sub ??= await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: app.state()!.key,
      });
      if (
        await app.request("device", {
          ...sub.toJSON(),
          zone: app.zone,
          hour: r.hour,
          mode: r.mode,
          showName: r.showName,
          ...(await workerVersion()),
        })
      ) {
        localStorage.setItem("hour", String(r.hour));
        localStorage.setItem("mode", r.mode);
        r.savedHour = r.hour;
        r.savedMode = r.mode;
        r.savedShowName = r.showName;
        const wasOn = this.pushState() === "on";
        await this.checkPush();
        this.confirmSaved(wasOn);
      }
    } catch {
      this.pushBusy.set(false);
      await this.checkPush();
      app.error.set(
        "Push nicht verfügbar. App installieren und Benachrichtigungen erlauben.",
      );
      return;
    }
    await this.checkPush();
    this.pushBusy.set(false);
  }
  private confirmSaved(wasOn: boolean) {
    const app = this.app;
    const r = this.r;
    const rule =
      r.mode === "smart"
        ? " Lebt die Person in einer anderen Zeitzone, kommt zusätzlich eine um 8 Uhr bei ihr."
        : r.mode === "recipient"
          ? " Es gilt die Uhrzeit am Ort der Person."
          : " Es gilt deine Uhrzeit.";
    const next = this.nextReminder();
    app.infoTitle.set(
      wasOn
        ? "Erinnerung gespeichert"
        : "Erinnerungen aktiviert",
    );
    app.info.set(
      "An Geburtstagen und Anlässen bekommst du um " +
        r.hour +
        ":00 Uhr eine Push-Nachricht auf diesem Gerät." +
        rule +
        (next ? " Als Nächstes: " + next.name + ", " + next.date + "." : ""),
    );
  }
}
