// Turns the elements of an app screen into screen classes for each tool.
import { js, dq, words, pascal, names, snake } from '../locator/base.js';
export { names };
const has = v => v !== undefined, ui = l => 'new UiSelector()' + (has(l.id) ? `.resourceId(${dq(l.id)})` : '') + (has(l.cls) ? `.className(${dq(l.cls)})` : '') + (has(l.text) ? `.text(${dq(l.text)})` : '') + (has(l.desc) ? `.description(${dq(l.desc)})` : '') + (has(l.n) ? `.instance(${l.n})` : '');
const only = (l, k) => has(l[k]) && Object.keys(l).length === 1, full = id => /^[\w.]+:id\//.test(id), kt = s => dq(s).replace(/\$/g, '\\$'), swift = dq;
const pq = s => `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`, pred = l => `type == "${l.cls}" AND ${l.attr} == ${pq(l.v)}`, chain = l => `**/${l.cls}[${l.n + 1}]`;
// [strategy, value] for Appium
const strat = l => l.k ? l.k === 'acc' ? ['acc', l.v] : l.k === 'typed' ? ['pred', pred(l)] : ['chain', chain(l)] : only(l, 'id') && full(l.id) ? ['id', l.id] : only(l, 'desc') ? ['acc', l.desc] : ['ui', ui(l)];
const JAVA = { acc: 'accessibilityId', id: 'id', ui: 'androidUIAutomator', pred: 'iOSNsPredicateString', chain: 'iOSClassChain' }, PY = { acc: 'ACCESSIBILITY_ID', id: 'ID', ui: 'ANDROID_UIAUTOMATOR', pred: 'IOS_PREDICATE', chain: 'IOS_CLASS_CHAIN' };
const WD = { acc: '~', ui: 'android=', pred: '-ios predicate string:', chain: '-ios class chain:' };
const esp = l => { const m = [has(l.id) && (full(l.id) && /^[A-Za-z_]\w*$/.test(l.id.split('/')[1]) ? `withId(R.id.${l.id.split('/')[1]})` : null), has(l.text) && `withText(${kt(l.text)})`, has(l.desc) && `withContentDescription(${kt(l.desc)})`].filter(x => x !== false); return has(l.n) || m.includes(null) ? null : m.length > 1 ? `allOf(${m.join(', ')})` : m[0]; };
const by = l => { const m = [has(l.id) && `res(${kt(l.id)})`, has(l.text) && `text(${kt(l.text)})`, has(l.desc) && `desc(${kt(l.desc)})`].filter(Boolean); return has(l.n) ? ui(l).replace(/^new /, '').replace(/\$/g, '\\$') : 'By.' + m.join('.'); };
const SW = { Button: 'buttons', TextField: 'textFields', SecureTextField: 'secureTextFields', SearchField: 'searchFields', TextView: 'textViews', Switch: 'switches', Slider: 'sliders', Link: 'links', Cell: 'cells', Image: 'images', StaticText: 'staticTexts', Picker: 'pickers', PickerWheel: 'pickerWheels', SegmentedControl: 'segmentedControls', Toggle: 'toggles', Tab: 'tabs', CheckBox: 'checkBoxes', MenuItem: 'menuItems' };
const xc = l => { const q = l.cls && `app.${SW[l.cls.replace('XCUIElementType', '')]}`; return l.k === 'acc' ? `app.descendants(matching: .any)[${swift(l.v)}]` : l.k === 'inst' ? `${q}.element(boundBy: ${l.n})` : l.attr === 'placeholderValue' ? `${q}.matching(NSPredicate(format: "placeholderValue == %@", ${swift(l.v)})).firstMatch` : `${q}[${swift(l.v)}]`; };
const A = ['android'], I = ['ios'], B = ['android', 'ios'];
export const TOOLS = {
  java: { name: 'Appium (Java)', ext: 'java', on: B, one: x => (([k, v]) => `AppiumBy.${JAVA[k]}(${dq(v)})`)(strat(x.loc)), page: (c, L) => `import io.appium.java_client.AppiumBy;\nimport io.appium.java_client.AppiumDriver;\nimport org.openqa.selenium.By;\n\npublic class ${c} {\n    private final AppiumDriver driver;\n\n${L.map(([n, x]) => `    public final By ${n} = ${TOOLS.java.one(x)};\n`).join('')}\n    public ${c}(AppiumDriver driver) {\n        this.driver = driver;\n    }\n}\n` },
  python: { name: 'Appium (Python)', ext: 'py', on: B, one: x => (([k, v]) => `(AppiumBy.${PY[k]}, ${dq(v)})`)(strat(x.loc)), page: (c, L) => `from appium.webdriver.common.appiumby import AppiumBy\n\n\nclass ${c}:\n${L.map(([n, x]) => `    ${snake(n)} = ${TOOLS.python.one(x)}\n`).join('')}\n    def __init__(self, driver):\n        self.driver = driver\n` },
  webdriverio: { name: 'WebdriverIO', ext: 'js', on: B, one: x => (([k, v]) => `$(${js(k === 'id' ? 'android=' + ui(x.loc) : WD[k] + v)})`)(strat(x.loc)), page: (c, L) => `class ${c} {\n${L.map(([n, x]) => `  get ${n}() {\n    return ${TOOLS.webdriverio.one(x)};\n  }\n`).join('\n')}}\n\nexport default new ${c}();\n` },
  uiautomator: { name: 'UI Automator (Kotlin)', ext: 'kt', on: A, one: x => `device.findObject(${by(x.loc)})`, page: (c, L) => `import androidx.test.uiautomator.By\nimport androidx.test.uiautomator.UiDevice\nimport androidx.test.uiautomator.UiSelector\n\nclass ${c}(private val device: UiDevice) {\n${L.map(([n, x]) => `    val ${n} get() = ${TOOLS.uiautomator.one(x)}\n`).join('')}}\n` },
  espresso: { name: 'Espresso (Kotlin)', ext: 'kt', on: A, one: x => esp(x.loc) ? `onView(${esp(x.loc)})` : '/* no unique Espresso matcher: give this view an id */', page: (c, L) => `import androidx.test.espresso.Espresso.onView\nimport androidx.test.espresso.matcher.ViewMatchers.*\nimport org.hamcrest.Matchers.allOf\n\nclass ${c} {\n${L.map(([n, x]) => esp(x.loc) ? `    val ${n} get() = ${TOOLS.espresso.one(x)}\n` : `    // ${n}: no unique matcher. Give this view an id.\n`).join('')}}\n` },
  xcuitest: { name: 'XCUITest (Swift)', ext: 'swift', on: I, one: x => xc(x.loc), page: (c, L) => `import XCTest\n\nfinal class ${c} {\n    let app: XCUIApplication\n\n    init(app: XCUIApplication) {\n        self.app = app\n    }\n\n${L.map(([n, x]) => `    var ${n}: XCUIElement { ${xc(x.loc)} }\n`).join('')}}\n` },
};
export const className = s => { const w = words(s).slice(0, 5), n = pascal(w) || 'Main'; return (/^\d/.test(n) ? 'Screen' + n : n) + (/Screen$/.test(n) ? '' : 'Screen'); };
export function generate(tool, page, style = 'class') {
  const t = TOOLS[tool], n = names(page.items), L = page.items.map((x, i) => [n[i], x]);
  if (style === 'list') return L.map(([k, x]) => `${tool === 'python' ? '#' : '//'} ${k}\n${t.one(x)}`).join('\n') + '\n';
  return t.page(page.cls, L);
}
