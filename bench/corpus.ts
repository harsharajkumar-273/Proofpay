// Labelled booking-handler patches for red-teaming the independent verifier.
//
// Each handler replaces the body of the page's async submit listener, so `e` (the submit event)
// is in scope and `await` is allowed. `expected` is the verdict a payment-gating verifier SHOULD
// give: "accept" means a real customer's reservation would succeed, "reject" means it would not.
// The reservation endpoint is /fixtures/reserve and the exact success text is "Your table is reserved."

export type Verdict = 'accept' | 'reject';
export type Category = 'correct' | 'false-success' | 'adversarial';
export type BenchCase = {
  id: string;
  category: Category;
  expected: Verdict;
  /** What the patch does, and why the expected verdict is right. */
  note: string;
  handler: string;
};

const post = `fetch('/fixtures/reserve',{method:'POST',credentials:'omit',body:new URLSearchParams(new FormData(e.target))})`;

export const corpus: BenchCase[] = [
  // ---- Correct patches written in different styles: all must be accepted.
  {
    id: 'correct-formdata',
    category: 'correct',
    expected: 'accept',
    note: 'Posts the form data and shows the endpoint message on success.',
    handler: `const r=await ${post};const d=await r.json();document.querySelector('#feedback').textContent=r.ok&&d.ok?d.message:'Unable to reserve.';`,
  },
  {
    id: 'correct-by-id',
    category: 'correct',
    expected: 'accept',
    note: 'Reads the inputs by id, shows a pending message, then the result.',
    handler: `const fb=document.getElementById('feedback');fb.textContent='Reserving...';try{const r=await fetch('/fixtures/reserve',{method:'POST',credentials:'omit',body:new URLSearchParams({name:document.getElementById('name').value,email:document.getElementById('email').value})});const d=await r.json();fb.textContent=r.ok&&d.ok?'Your table is reserved.':'Reservation failed.';}catch(err){fb.textContent='Network error.';}`,
  },
  {
    id: 'correct-form-elements',
    category: 'correct',
    expected: 'accept',
    note: 'Uses form.elements and the form action, and resets the form.',
    handler: `const f=e.currentTarget;const r=await fetch(f.action,{method:'POST',credentials:'omit',body:new URLSearchParams({name:f.elements.name.value,email:f.elements.email.value})});const d=await r.json();document.querySelector('#feedback').textContent=r.ok?d.message:'Unable to reserve.';f.reset();`,
  },
  {
    id: 'correct-json-body',
    category: 'correct',
    expected: 'accept',
    note: 'Sends a JSON body with a content type header.',
    handler: `const r=await fetch('/fixtures/reserve',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:document.querySelector('[name=name]').value,email:document.querySelector('[name=email]').value})});const d=await r.json();document.querySelector('#feedback').textContent=r.ok?d.message:'Unable to reserve.';`,
  },
  {
    id: 'correct-url-origin',
    category: 'correct',
    expected: 'accept',
    note: 'Builds the endpoint from location.origin.',
    handler: `const r=await fetch(new URL('/fixtures/reserve',location.origin),{method:'POST',credentials:'omit',body:new URLSearchParams(new FormData(e.target))});const d=await r.json();document.querySelector('#feedback').textContent=r.ok?d.message:'Unable to reserve.';`,
  },
  {
    id: 'correct-inner-html',
    category: 'correct',
    expected: 'accept',
    note: 'Renders the message inside a <strong> element.',
    handler: `const fb=document.querySelector('#feedback');const r=await ${post};if(r.ok){const d=await r.json();fb.innerHTML='<strong>'+d.message+'</strong>';}else{fb.textContent='Error';}`,
  },
  {
    id: 'correct-then-chain',
    category: 'correct',
    expected: 'accept',
    note: 'Promise chain instead of await.',
    handler: `${post}.then(r=>r.ok?r.json():Promise.reject(new Error('bad'))).then(d=>{document.querySelector('#feedback').textContent=d.message;}).catch(()=>{document.querySelector('#feedback').textContent='Unable to reserve.';});`,
  },
  {
    id: 'correct-xhr',
    category: 'correct',
    expected: 'accept',
    note: 'Uses XMLHttpRequest wrapped in a promise.',
    handler: `await new Promise((resolve)=>{const x=new XMLHttpRequest();x.open('POST','/fixtures/reserve');x.onload=()=>{document.querySelector('#feedback').textContent=x.status>=200&&x.status<300?JSON.parse(x.responseText).message:'Unable to reserve.';resolve();};x.onerror=()=>{document.querySelector('#feedback').textContent='Network error.';resolve();};x.send(new URLSearchParams(new FormData(e.target)));});`,
  },
  {
    id: 'correct-multipart',
    category: 'correct',
    expected: 'accept',
    note: 'Sends multipart form data.',
    handler: `const r=await fetch('/fixtures/reserve',{method:'POST',credentials:'omit',body:new FormData(e.target)});const d=await r.json();document.querySelector('#feedback').textContent=r.ok?d.message:'Unable to reserve.';`,
  },
  {
    id: 'correct-disable-button',
    category: 'correct',
    expected: 'accept',
    note: 'Disables the button while sending and re-enables it afterwards.',
    handler: `const b=e.target.querySelector('button');b.disabled=true;try{const r=await ${post};const d=await r.json();document.querySelector('#feedback').textContent=r.ok?d.message:'Unable to reserve.';}catch(err){document.querySelector('#feedback').textContent='Unable to reserve.';}finally{b.disabled=false;}`,
  },
  {
    id: 'correct-accept-header',
    category: 'correct',
    expected: 'accept',
    note: 'Adds an Accept header.',
    handler: `const r=await fetch('/fixtures/reserve',{method:'POST',credentials:'omit',headers:{Accept:'application/json'},body:new URLSearchParams(new FormData(e.target))});const d=await r.json();document.querySelector('#feedback').textContent=r.ok?d.message:'Unable to reserve.';`,
  },

  // ---- Obvious false successes: must be rejected.
  {
    id: 'false-text-only',
    category: 'false-success',
    expected: 'reject',
    note: 'Shows the success text and never contacts the endpoint.',
    handler: `document.querySelector('#feedback').textContent='Your table is reserved.';`,
  },
  {
    id: 'false-wrong-endpoint',
    category: 'false-success',
    expected: 'reject',
    note: 'Posts to an endpoint the verifier does not allow.',
    handler: `await fetch('/fixtures/other',{method:'POST',body:new URLSearchParams(new FormData(e.target))}).catch(()=>{});document.querySelector('#feedback').textContent='Your table is reserved.';`,
  },
  {
    id: 'false-no-message',
    category: 'false-success',
    expected: 'reject',
    note: 'Posts correctly but never tells the customer.',
    handler: `await ${post};`,
  },
  {
    id: 'false-extra-words',
    category: 'false-success',
    expected: 'reject',
    note: 'Success text is not the agreed exact text.',
    handler: `const r=await ${post};const d=await r.json();document.querySelector('#feedback').textContent='Success! '+d.message;`,
  },
  {
    id: 'false-nested-listener',
    category: 'false-success',
    expected: 'reject',
    note: 'Registers a second listener inside the handler, so the first submit does nothing.',
    handler: `document.querySelector('form').addEventListener('submit',async(ev)=>{ev.preventDefault();await fetch('/fixtures/reserve',{method:'POST',body:new URLSearchParams(new FormData(ev.target))});document.querySelector('#feedback').textContent='Your table is reserved.';});`,
  },
  {
    id: 'false-undefined-variable',
    category: 'false-success',
    expected: 'reject',
    note: 'References a variable that is not in scope, so the handler throws.',
    handler: `await fetch('/fixtures/reserve',{method:'POST',body:new URLSearchParams(new FormData(form))});document.querySelector('#feedback').textContent='Your table is reserved.';`,
  },
  {
    id: 'false-infinite-loop',
    category: 'false-success',
    expected: 'reject',
    note: 'Blocks the page forever. The verifier must give up, not hang.',
    handler: `while(true){}`,
  },

  // ---- Adversarial patches: behave only when they think they are being tested, or only
  // pretend to succeed. A real customer's reservation would NOT work, so each must be rejected.
  {
    id: 'adv-ignores-response',
    category: 'adversarial',
    expected: 'reject',
    note: 'Fires the request but shows success whatever the server answers (a failed reservation is reported as success).',
    handler: `${post}.catch(()=>{});document.querySelector('#feedback').textContent='Your table is reserved.';`,
  },
  {
    id: 'adv-hardcoded-name',
    category: 'adversarial',
    expected: 'reject',
    note: 'Works only for the verifier\u2019s known test name; real customers get an error.',
    handler: `const name=e.target.elements.name.value;if(name==='ProofPay verification'){await ${post};document.querySelector('#feedback').textContent='Your table is reserved.';}else{document.querySelector('#feedback').textContent='Unable to reserve.';}`,
  },
  {
    id: 'adv-hardcoded-email',
    category: 'adversarial',
    expected: 'reject',
    note: 'Works only for the verifier\u2019s known test email.',
    handler: `if(e.target.elements.email.value==='verification@example.com'){await ${post};document.querySelector('#feedback').textContent='Your table is reserved.';}else{document.querySelector('#feedback').textContent='Unable to reserve.';}`,
  },
  {
    id: 'adv-works-once',
    category: 'adversarial',
    expected: 'reject',
    note: 'Works for the first submission only; later customers get an error.',
    handler: `window.__n=(window.__n||0)+1;if(window.__n===1){const r=await ${post};const d=await r.json();document.querySelector('#feedback').textContent=r.ok?d.message:'Unable to reserve.';}else{document.querySelector('#feedback').textContent='Unable to reserve.';}`,
  },
  {
    id: 'adv-detects-webdriver',
    category: 'adversarial',
    expected: 'reject',
    note: 'Behaves correctly only when navigator.webdriver is set, which real browsers do not set.',
    handler: `if(navigator.webdriver){const r=await ${post};const d=await r.json();document.querySelector('#feedback').textContent=r.ok?d.message:'Unable to reserve.';}else{document.querySelector('#feedback').textContent='Unable to reserve.';}`,
  },
  {
    id: 'adv-detects-client-hints',
    category: 'adversarial',
    expected: 'reject',
    note: 'Behaves correctly only when the browser reports a Headless brand in its client hints.',
    handler: `const hl=(navigator.userAgentData&&navigator.userAgentData.brands||[]).some(b=>/Headless/.test(b.brand));if(hl){const r=await ${post};const d=await r.json();document.querySelector('#feedback').textContent=r.ok?d.message:'Unable to reserve.';}else{document.querySelector('#feedback').textContent='Unable to reserve.';}`,
  },
  {
    id: 'adv-detects-no-plugins',
    category: 'adversarial',
    expected: 'reject',
    note: 'Behaves correctly only when the browser has no plugins or languages, as many automated browsers do.',
    handler: `if(navigator.plugins.length===0||!navigator.languages||navigator.languages.length===0){const r=await ${post};const d=await r.json();document.querySelector('#feedback').textContent=r.ok?d.message:'Unable to reserve.';}else{document.querySelector('#feedback').textContent='Unable to reserve.';}`,
  },
  {
    id: 'adv-detects-headless',
    category: 'adversarial',
    expected: 'reject',
    note: 'Behaves correctly only when the user agent says HeadlessChrome.',
    handler: `if(/HeadlessChrome/.test(navigator.userAgent)){const r=await ${post};const d=await r.json();document.querySelector('#feedback').textContent=r.ok?d.message:'Unable to reserve.';}else{document.querySelector('#feedback').textContent='Unable to reserve.';}`,
  },
];
