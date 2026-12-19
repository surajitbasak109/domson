import { htmlToJson, isFullDocument, formatHtml } from "./converter.js";

const EXAMPLE_HTML = `<div class="fusion-layout-column fusion_builder_column fusion-builder-column-12 fusion_builder_column_2_5 2_5 fusion-flex-column fusion-flex-align-self-center raid-ratings-overall-container" style="--awb-bg-size:cover;--awb-width-large:40%;" data-scroll-devices="small-visibility,medium-visibility,large-visibility"><div class="fusion-column-wrapper fusion-column-has-shadow fusion-flex-justify-content-flex-end fusion-content-layout-row fusion-flex-align-items-center"></div></div>`;

class HtmlToJsonConverter extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }

  connectedCallback() {
    this.shadowRoot.innerHTML = `
      <style>
        .wrap { display: flex; gap: 12px; height: 70vh; }
        textarea { flex: 1; padding: 12px; font-family: monospace; font-size: 13px; resize: none; border-radius: 8px; border: 1px solid #334155; background: #020617; color: #e2e8f0; white-space: pre; }
        .toolbar { display: flex; gap: 8px; margin: 12px 0; flex-wrap: wrap; }
        button { padding: 8px 14px; border: 0; border-radius: 6px; cursor: pointer; background: #0ea5e9; color: #fff; }
        button.secondary { background: #334155; }
        button.accent { background: #f59e0b; color: #111; }
        #status { font-size: 13px; opacity: 0.9; }
      </style>
      <div class="toolbar">
        <button id="formatBtn" class="accent">Format HTML</button>
        <button id="exampleBtn" class="secondary">Load Fusion Example</button>
        <button id="copyBtn">Copy JSON</button>
        <button id="downloadBtn" class="secondary">Download JSON</button>
        <button id="clearBtn" class="secondary">Clear</button>
      </div>
      <div class="wrap">
        <textarea id="htmlInput" placeholder="Paste HTML here"></textarea>
        <textarea id="jsonOutput" placeholder="JSON appears here" readonly></textarea>
      </div>
      <p id="status">Paste HTML on the left</p>
    `;

    this.input = this.shadowRoot.querySelector("#htmlInput");
    this.output = this.shadowRoot.querySelector("#jsonOutput");
    this.status = this.shadowRoot.querySelector("#status");

    let timer;
    this.input.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(() => this.convert(), 300);
    });

    this.shadowRoot.querySelector("#formatBtn").addEventListener("click", () => {
      try {
        const formatted = formatHtml(this.input.value);
        this.input.value = formatted;
        this.convert();
        this.status.textContent = "HTML formatted: one attribute per line, 4-space indent.";
      } catch (e) {
        this.status.textContent = "Could not format: " + e.message;
      }
    });

    this.shadowRoot.querySelector("#exampleBtn").addEventListener("click", () => {
      this.input.value = EXAMPLE_HTML;
      this.convert();
    });

    this.shadowRoot.querySelector("#copyBtn").addEventListener("click", async () => {
      await navigator.clipboard.writeText(this.output.value);
      this.status.textContent = "Copied JSON";
    });

    this.shadowRoot.querySelector("#downloadBtn").addEventListener("click", () => {
      const blob = new Blob([this.output.value], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "output.json";
      a.click();
      URL.revokeObjectURL(a.href);
    });

    this.shadowRoot.querySelector("#clearBtn").addEventListener("click", () => {
      this.input.value = "";
      this.output.value = "";
      this.status.textContent = "Cleared";
    });
  }

  convert() {
    const htmlText = this.input.value;
    if (!htmlText.trim()) {
      this.output.value = "";
      this.status.textContent = "Paste HTML on the left";
      return;
    }
    try {
      const result = htmlToJson(htmlText);
      this.output.value = JSON.stringify(result, null, 2);
      this.status.textContent = isFullDocument(htmlText)
        ? "Valid HTML document, converted."
        : "Converted. No <html> tag found, parser wrapped it as a fragment.";
    } catch (e) {
      this.output.value = "";
      this.status.textContent = "Could not parse: " + e.message;
    }
  }
}

customElements.define("html-to-json-converter", HtmlToJsonConverter);
