// Entry of the recipients' page (card.html). It is a bundle of its own, so
// recipients load nothing of the account side; build.mjs checks that.
import { bootstrapApplication } from "@angular/platform-browser";
import { PublicCard } from "./app/public-card";

bootstrapApplication(PublicCard);
