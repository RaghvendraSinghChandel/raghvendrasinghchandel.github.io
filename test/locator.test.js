import test from 'node:test'; import assert from 'node:assert/strict'; import { names, className, TOOLS, generate } from '../src/locator/code.js';
const it = o => ({ kind: 'Button', hint: ['Save'], pw: [{ k: 'role', role: 'button', v: "Don't \\ save" }], sel: { by: 'xpath', v: '//button[normalize-space(.)="A"]' }, cy: { k: 'contains', tag: 'button', v: "Don't" }, wd: 'button=Save', ...o });
test('names are valid and unique', () => {
  const n = names([it(), it(), it({ hint: ['Save button'] }), it({ hint: ['सेव'] }), it({ hint: ['123'] }), it({ hint: ['2 items'] }), it({ hint: ['Save 2'] }), it({ hint: ['class'], kind: 'Link' }), it({ hint: ['José’s “cart”'] })]);
  assert.equal(new Set(n).size, n.length, n.join()); for (const x of n) assert.match(x, /^[a-z][A-Za-z\d]*$/); assert.equal(n[0], 'saveButton');
});
test('class names', () => { for (const [u, c] of [['https://x.com/', 'HomePage'], ['https://x.com/users/edit.html?a=1', 'UsersEditPage'], ['https://x.com/404', 'Page404Page'], ['https://x.com/#/my-cart', 'MyCartPage'], ['', 'HomePage']]) assert.equal(className(u), c); });
test('quotes are escaped', () => {
  assert.equal(TOOLS.playwright.one(it()), "page.getByRole('button', { name: 'Don\\'t \\\\ save', exact: true })"); assert.equal(TOOLS.java.one(it()), 'By.xpath("//button[normalize-space(.)=\\"A\\"]")');
  assert.equal(TOOLS.python.one(it()), '(By.XPATH, "//button[normalize-space(.)=\\"A\\"]")'); assert.equal(TOOLS.cypress.one(it()), "cy.contains('button', 'Don\\'t')"); assert.equal(TOOLS.webdriverio.one(it()), "$('button=Save')");
});
test('javascript output parses', async () => { for (const t of ['cypress', 'webdriverio']) for (const url of ['https://x.com/a', '']) { const s = generate(t, { url, items: [it(), it({ hint: ['Next'] })] }).replace(/^export default .*$/m, '').replace(/^export /gm, ''); new Function(s); } });
