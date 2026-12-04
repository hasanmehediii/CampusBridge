# Diagrams

`architecture.svg` is compiled from `architecture.mmd` (Mermaid). After editing the source, regenerate it from the repository root:

```bash
npx -y @mermaid-js/mermaid-cli@11 -i docs/images/architecture.mmd -o docs/images/architecture.svg -b white
```

If Puppeteer cannot download Chrome, point it at an installed Chromium with `-p puppeteer.json`, where the file contains `{"executablePath": "<path to chrome>"}`.
