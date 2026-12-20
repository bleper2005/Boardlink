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
