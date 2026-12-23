// Turns collected elements into page classes for each tool.
const js = s => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`, dq = s => `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n')}"`;
const words = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/([a-z\d])([A-Z])/g, '$1 $2').split(/[^A-Za-z\d]+/).filter(Boolean);
const cap = w => w[0].toUpperCase() + w.slice(1).toLowerCase(), pascal = w => w.map(cap).join('');
export function names(items) {
  const used = new Map();
  return items.map(x => {
    let w = x.hint.map(words).find(a => a.length && /[A-Za-z]/.test(a.join(''))) || []; w = w.slice(0, 5); while (w.length && /^\d/.test(w[0])) w.push(w.shift()), /^\d/.test(w[0]) && w.every(k => /^\d/.test(k)) && (w = []);
    const kind = words(x.kind); if (w.length && w.slice(-kind.length).join('').toLowerCase() === kind.join('').toLowerCase()) w = w.slice(0, -kind.length);
    let n = pascal([...w, ...kind]); n = n[0].toLowerCase() + n.slice(1); const c = (used.get(n) || 0) + 1; used.set(n, c); let out = c > 1 ? n + c : n; while (c > 1 && used.has(out)) out += 'x'; used.set(out, used.get(out) || 1); return out;
  });
}
export function className(url) {
  let p = ''; try { const u = new URL(url); p = decodeURIComponent(u.pathname.replace(/\.\w+$/, '')) + (u.hash.startsWith('#/') ? u.hash.slice(1) : ''); } catch {}
  const w = words(p).filter(x => !/^index$/i.test(x)).slice(-4); const n = pascal(w) || 'Home'; return (/^\d/.test(n) ? 'Page' + n : n) + (/Page$/.test(n) ? '' : 'Page');
}
export const playwright = c => ({ testid: () => `getByTestId(${js(c.v)})`, role: () => `getByRole(${js(c.role)}, { name: ${js(c.v)}, exact: true })`, label: () => `getByLabel(${js(c.v)}, { exact: true })`, placeholder: () => `getByPlaceholder(${js(c.v)}, { exact: true })`, css: () => `locator(${js(c.v)})` })[c.k]();
const BYJ = { id: 'id', name: 'name', css: 'cssSelector', link: 'linkText', xpath: 'xpath' }, BYP = { id: 'ID', name: 'NAME', css: 'CSS_SELECTOR', link: 'LINK_TEXT', xpath: 'XPATH' };
const snake = n => n.replace(/([A-Z])/g, '_$1').replace(/([a-z])(\d)/g, '$1_$2').toUpperCase();
export const TOOLS = {
  playwright: { name: 'Playwright (TypeScript)', ext: 'ts', one: x => `page.${playwright(x.pw[0])}`, page: (c, u, L) => `import { type Locator, type Page } from '@playwright/test';\n\nexport class ${c} {\n  readonly page: Page;\n${L.map(([n]) => `  readonly ${n}: Locator;\n`).join('')}\n  constructor(page: Page) {\n    this.page = page;\n${L.map(([n, x]) => `    this.${n} = page.${playwright(x.pw[0])};\n`).join('')}  }\n${u && `\n  async goto() {\n    await this.page.goto(${js(u)});\n  }\n`}}\n` },
  java: { name: 'Selenium (Java)', ext: 'java', one: x => `By.${BYJ[x.sel.by]}(${dq(x.sel.v)})`, page: (c, u, L) => `import org.openqa.selenium.By;\nimport org.openqa.selenium.WebDriver;\n\npublic class ${c} {\n    private final WebDriver driver;\n\n${L.map(([n, x]) => `    public final By ${n} = ${TOOLS.java.one(x)};\n`).join('')}\n    public ${c}(WebDriver driver) {\n        this.driver = driver;\n    }\n${u && `\n    public void open() {\n        driver.get(${dq(u)});\n    }\n`}}\n` },
  python: { name: 'Selenium (Python)', ext: 'py', one: x => `(By.${BYP[x.sel.by]}, ${dq(x.sel.v)})`, page: (c, u, L) => `from selenium.webdriver.common.by import By\n\n\nclass ${c}:\n${u && `    URL = ${dq(u)}\n\n`}${L.map(([n, x]) => `    ${snake(n)} = ${TOOLS.python.one(x)}\n`).join('')}\n    def __init__(self, driver):\n        self.driver = driver\n${u && `\n    def open(self):\n        self.driver.get(self.URL)\n`}` },
  cypress: { name: 'Cypress', ext: 'js', one: x => x.cy.k === 'get' ? `cy.get(${js(x.cy.v)})` : `cy.contains(${js(x.cy.tag)}, ${js(x.cy.v)})`, page: (c, u, L) => `export class ${c} {\n${u && `  visit() {\n    cy.visit(${js(u)});\n  }\n\n`}${L.map(([n, x]) => `  get ${n}() {\n    return ${TOOLS.cypress.one(x)};\n  }\n`).join('\n')}}\n` },
  webdriverio: { name: 'WebdriverIO', ext: 'js', one: x => `$(${js(x.wd)})`, page: (c, u, L) => `class ${c} {\n${L.map(([n, x]) => `  get ${n}() {\n    return $(${js(x.wd)});\n  }\n`).join('\n')}${u && `\n  open() {\n    return browser.url(${js(u)});\n  }\n`}}\n\nexport default new ${c}();\n` },
};
export function generate(tool, page, style = 'class') {
  const t = TOOLS[tool], n = names(page.items), L = page.items.map((x, i) => [n[i], x]);
  if (style === 'list') { const mark = tool === 'python' ? '#' : '//'; return L.map(([k, x]) => `${mark} ${k}\n${t.one(x)}`).join('\n') + '\n'; }
  return t.page(page.cls || className(page.url || ''), page.url || '', L);
}
