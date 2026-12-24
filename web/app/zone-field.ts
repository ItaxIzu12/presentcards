import { Component, Input, inject } from "@angular/core";
import { ControlContainer, FormsModule, NgForm } from "@angular/forms";
import { APP } from "./app-ref";
import { zoneCity, zoneRegion } from "./dates";

/** The time zone of a person, or of a recipient without one. Changes "zone" of p in place. */
@Component({
  selector: "pc-zone-field",
  imports: [FormsModule],
  templateUrl: "zone-field.html",
  // The field counts for the form around it, so an empty one cannot be saved.
  viewProviders: [{ provide: ControlContainer, useExisting: NgForm }],
})
export class ZoneField {
  app = inject(APP);
  @Input({ required: true }) p!: { zone: string };
  @Input() label = "Zeitzone";
  zoneCity = zoneCity;
  zoneRegion = zoneRegion;

  // Time zone combobox: type to filter, or open the full list with the arrow.
  zoneOpen = false;
  zoneQuery: string | null = null;
  zoneActive = 0;
  zoneMatches() {
    const q = (this.zoneQuery ?? "").trim().toLowerCase().replaceAll(" ", "_");
    const zones = this.app.zones;
    return q ? zones.filter((z) => z.toLowerCase().includes(q)) : zones;
  }
  showActiveZone() {
    setTimeout(() =>
      document
        .getElementById("zone-opt-" + this.zoneActive)
        ?.scrollIntoView({ block: "nearest" }),
    );
  }
  toggleZones() {
    if (this.zoneOpen) {
      this.zoneOpen = false;
      return;
    }
    this.zoneQuery = null;
    this.zoneActive = Math.max(0, this.app.zones.indexOf(this.p.zone));
    this.zoneOpen = true;
    document.getElementById("zone-input")?.focus();
    setTimeout(() =>
      document
        .getElementById("zone-opt-" + this.zoneActive)
        ?.scrollIntoView({ block: "center" }),
    );
  }
  pickZone(zone: string) {
    this.p.zone = zone;
    this.zoneQuery = null;
    this.zoneOpen = false;
  }
  zoneKey(event: KeyboardEvent) {
    const list = this.zoneMatches();
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!this.zoneOpen) return this.toggleZones();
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
      this.pickZone(list[this.zoneActive]);
    } else if (event.key === "Escape" && this.zoneOpen) {
      event.preventDefault();
      this.zoneOpen = false;
    }
  }
}
