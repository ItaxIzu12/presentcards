import { InjectionToken } from "@angular/core";
import type { App } from "../main";

/**
 * The root component owns the shared state (account, people, messages,
 * navigation). Section components reach it through this token, so they
 * need no import of main.ts at runtime.
 */
export const APP = new InjectionToken<App>("App");
