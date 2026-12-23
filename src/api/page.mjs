export const EXAMPLE = `curl -X POST 'https://jsonplaceholder.typicode.com/posts' \\
  -H 'Content-Type: application/json' \\
  -d '{"title": "Hello", "tags": ["a", "b"], "user": {"id": 7}}'`;
export const BROKEN = `crul -X PSOT 'https://jsonplaceholder.typicode.com/posts'
  --heder 'Content-Type application/json' \\
  -d '{"title": "Hello", "tags": ["a", "b",], user: {"id": 7}'`;
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
export const API = {
  path: '/api-executor/', name: 'API executor', title: 'API executor: run a curl command online, fix its errors, view JSON as a tree',
  desc: 'Paste a curl command. See exactly where the syntax is wrong, fix it in one click, run it, and read the response as a tree or as JSON.',
  main: `<h1>API executor</h1><p class="lead">Paste a curl command. See where it is wrong, fix it in one click, run it, and read the response as a tree or as JSON.</p>
<form id="tool" novalidate><label>curl command<textarea id="curl" class="code" rows="8" spellcheck="false" autocapitalize="none" autocorrect="off">${esc(EXAMPLE)}</textarea></label>
<div class="bar"><button id="send">Run</button><button type="button" id="fix" class="alt" hidden>Fix all errors</button><button type="button" id="undo" class="alt" hidden>Undo fix</button><button type="button" id="broken" class="alt" data-text="${esc(BROKEN)}">Try one with errors</button></div>
<p id="state" class="note" role="status"></p><ul id="issues"></ul></form>
<section id="response" hidden tabindex="-1"><h2>Response</h2><p id="summary"></p><p id="jsonbad" class="note"></p>
<div class="bar" role="group" aria-label="View"><button type="button" class="alt" data-view="tree">Tree</button><button type="button" class="alt" data-view="json">JSON</button><button type="button" class="alt" data-view="raw">Raw</button><button type="button" class="alt" data-view="headers">Headers</button></div>
<div id="treebar" class="bar"><button type="button" class="alt" id="open">Open all</button><button type="button" class="alt" id="close">Close all</button><span id="path" class="note" role="status">Select a name to copy its path.</span></div>
<div id="view"></div><div class="bar"><button type="button" class="alt" id="copy">Copy</button><button type="button" class="alt" id="save">Download</button></div></section>
<section id="blocked" hidden tabindex="-1"><h2>The browser got no response</h2><p id="why"></p><h3>Run it through your own computer</h3><p>A small helper program sends the request for this page, so the browser’s rule doesn’t apply. It needs <a href="https://nodejs.org">Node.js</a> 18 or later, and Chrome, Edge or Firefox.</p><ol><li><a href="/api-executor/api-helper.mjs" download>Download api-helper.mjs</a>. It is short, so you can read it first.</li><li>In a terminal, go to the folder where you saved it and run <code>node api-helper.mjs</code></li><li>Press Run here again. If the browser asks to connect to apps on this device, allow it.</li></ol><h3>Or paste the response</h3><p>Run the command in your own terminal, then paste what it prints here.</p></section>
<details id="paste"><summary>View a response you already have</summary><label>Response<textarea id="given" class="code" spellcheck="false"></textarea></label><button type="button" id="view-given" class="alt">Show it</button></details>
<h2>Which APIs work directly</h2><p>A web page can only read a response if the API allows it, with headers known as CORS. Many public APIs do. Many company APIs don’t, even though the same command works in a terminal. For those, use the helper described on this page when a request is blocked. It listens only on your own computer and only accepts requests from this site. Press Ctrl+C to stop it when you finish.</p>
<h2>What it checks</h2><p>Quotes that never close, curly quotes and long dashes from documents, missing backslashes at line ends, misspelt options and methods, headers without a colon, addresses that need quotes, and mistakes in a JSON body such as extra commas or missing brackets. A fix is a best guess, so read the command again before you run it, above all if it changes or deletes data.</p>
<h2>Tokens and passwords</h2><p>The request goes from your browser, or from the helper, straight to the API. This site doesn’t receive or store it. Still, prefer a test token to a live one on any web page.</p>
<h2>What it can’t do</h2><p>It doesn’t upload files, use client certificates or go through a proxy. Without the helper, the browser also refuses to send a few headers, such as Cookie and User-Agent, and always follows redirects.</p>`,
};
