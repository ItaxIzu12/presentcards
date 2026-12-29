import { Component, inject, signal, type OnInit } from "@angular/core";
import { APP } from "./app-ref";
import { sentOn } from "./feedback";

type Invites = { most: number; left: number; invites: { id: number; created: string; expires: string; used: boolean }[] };

/** A few invitations to hand on. Only for accounts an administrator opened this for. */
@Component({ selector: "pc-own-invites", templateUrl: "own-invites.html" })
export class OwnInvites implements OnInit {
  app = inject(APP);
  on = sentOn;
  mine = signal<Invites | null>(null);
  busy = signal(false);
  error = signal("");
  /** Shown once: the server only keeps its digest. */
  link = signal("");

  ngOnInit() {
    void this.run("invites");
  }
  revoke(id: number) {
    if (confirm("Diese Einladung zurückziehen? Der Link funktioniert dann nicht mehr."))
      void this.run("invites/revoke", { id });
  }
  async run(op: string, data?: unknown) {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set("");
    try {
      const { invite, ...mine } = await this.app.api(op, data);
      this.mine.set(mine);
      this.link.set(invite ? location.origin + "/#invite/" + invite : "");
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.busy.set(false);
    }
  }
  async copy() {
    this.app.dismissToast();
    try {
      await navigator.clipboard.writeText(this.link());
      this.app.info.set("Einladungslink kopiert.");
    } catch {
      this.app.info.set("Bitte den Link markieren und kopieren.");
    }
  }
}
