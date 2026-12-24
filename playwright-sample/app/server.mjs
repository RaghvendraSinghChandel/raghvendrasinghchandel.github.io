// A tiny shop to test. It is here so that the tests need no other website.
import http from 'node:http';

const products = [
  { name: 'Green tea', price: 120 },
  { name: 'Masala chai', price: 90 },
  { name: 'Lemon tea', price: 100 },
];

const page = body => `<!doctype html><html lang="en"><meta charset="utf-8"><title>Tea shop</title>${body}`;

const loginPage = error => page(`<h1>Sign in</h1>
<form method="post" action="/login">
  <label>Email <input name="email" type="email"></label>
  <label>Password <input name="password" type="password"></label>
  <button>Sign in</button>
</form>${error ? `<p role="alert">${error}</p>` : ''}`);

const shopPage = page(`<h1>Tea shop</h1><p>Cart: <b data-testid="cart-count">0</b></p>
<ul id="list"></ul><p role="alert" id="error"></p>
<script>
  const count = document.querySelector('b');
  fetch('/api/products').then(r => { if (!r.ok) throw 0; return r.json(); }).then(all => {
    for (const p of all) {
      const li = document.createElement('li'), add = document.createElement('button');
      add.textContent = 'Add to cart';
      add.onclick = () => count.textContent++;
      li.append(p.name + ', ₹' + p.price + ' ', add);
      list.append(li);
    }
  }).catch(() => { error.textContent = 'Could not load products'; });
</script>`);

http.createServer(async (req, res) => {
  const signedIn = /session=demo/.test(req.headers.cookie ?? '');
  const send = (status, body, headers = {}) => {
    res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', ...headers }).end(body);
  };
  if (req.url === '/login' && req.method === 'POST') {
    let text = '';
    for await (const part of req) text += part;
    const form = new URLSearchParams(text);
    if (form.get('email') === 'asha@example.com' && form.get('password') === 'demo-only') {
      return send(303, '', { Location: '/', 'Set-Cookie': 'session=demo; HttpOnly; Path=/' });
    }
    return send(401, loginPage('Wrong email or password'));
  }
  if (req.url === '/login') return send(200, loginPage());
  if (req.url === '/api/products') {
    return signedIn
      ? send(200, JSON.stringify(products), { 'Content-Type': 'application/json' })
      : send(401, '{}', { 'Content-Type': 'application/json' });
  }
  if (req.url === '/') return signedIn ? send(200, shopPage) : send(303, '', { Location: '/login' });
  send(404, page('<h1>Not found</h1>'));
}).listen(Number(process.argv[2] ?? 4173), '127.0.0.1');
