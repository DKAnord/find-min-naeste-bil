.PHONY: check html-check typecheck test validate-data build

TSC := ./node_modules/.bin/tsc
VITEST := ./node_modules/.bin/vitest
VITE_NODE := ./node_modules/.bin/vite-node

check: html-check typecheck test

html-check:
	@node -e 'const fs=require("node:fs"); const html=fs.readFileSync("index.html","utf8"); if(!html.includes("<meta name=\"theme-color\"")) throw new Error("Missing theme-color meta"); if(!html.includes("viewport-fit=cover")) throw new Error("Missing viewport-fit=cover"); if(/<(?:script|link)[^>]+(?:src|href)=["\x27]https?:\/\//i.test(html)) throw new Error("External CDN tag in index.html"); const m=JSON.parse(fs.readFileSync("public/manifest.webmanifest","utf8")); if(!Array.isArray(m.icons)||m.icons.some((i)=>i.purpose==="any maskable")) throw new Error("manifest.webmanifest combined any maskable icon purpose"); for(const f of ["public/favicon.svg","public/icon.svg"]) if(!fs.existsSync(f)) throw new Error("Missing "+f);'

typecheck:
	$(TSC) --noEmit

test:
	$(VITEST) run

validate-data:
	$(VITE_NODE) --script scripts/validate-catalog.ts

build:
	npm run build
