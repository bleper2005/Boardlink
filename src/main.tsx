import { render } from "preact";
import { initLink } from "./core/link";
import { applyTheme } from "./core/store";
import "./modes/analysis";
import { initLichess } from "./modes/lichessPlay";
import { App } from "./ui/App";
import "./app.css";

applyTheme();
render(<App />, document.getElementById("app")!);
void initLink();
void initLichess();

// A handle for the automated interface test (tools/uitest.mjs) and for debugging.
import { link } from "./core/link";
import { game } from "./core/session";
import { startComputerGame } from "./modes/local";
(window as any).boardlink = { game, link, startComputerGame };
