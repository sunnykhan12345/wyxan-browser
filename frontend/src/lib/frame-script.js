// The only script allowed to run inside a published page's frame.
//
// The frame is sandboxed with `allow-scripts` but WITHOUT `allow-same-origin`,
// so this code runs in an opaque origin: it cannot read the app's DOM,
// sessionStorage, cookies, or call the API. Its CSP is `script-src 'sha256-…'`
// with the hash below, so author-supplied <script> tags and on* handlers are
// blocked by the browser even if they ever got past the server sanitizer.
//
// It does three things, all by postMessage to the parent app:
//   1. turns clicks on small-web links into a `navigate` request (no reload),
//   2. reports the page's scroll position so Back can restore it,
//   3. accepts a `restore` message to scroll back to where the reader left.
//
// If you edit FRAME_SCRIPT, update FRAME_SCRIPT_HASH (`npm test` checks it).
export const FRAME_SCRIPT =
  '(function(){' +
  'var p=window.parent;' +
  'function send(m){p.postMessage(m,"*");}' +
  'document.addEventListener("click",function(e){' +
  'var a=e.target&&e.target.closest?e.target.closest("a[data-address]"):null;' +
  'if(!a)return;' +
  'e.preventDefault();' +
  'send({type:"wyxan:navigate",address:a.getAttribute("data-address")});' +
  '});' +
  'var t=0;' +
  'window.addEventListener("scroll",function(){' +
  'if(t)return;' +
  't=setTimeout(function(){t=0;send({type:"wyxan:scroll",y:window.scrollY});},120);' +
  '},{passive:true});' +
  'window.addEventListener("message",function(e){' +
  'if(e.source!==p||!e.data||e.data.type!=="wyxan:restore")return;' +
  'window.scrollTo(0,Number(e.data.y)||0);' +
  '});' +
  'send({type:"wyxan:ready"});' +
  '})();';

export const FRAME_SCRIPT_HASH = 'sha256-atkmFF37qLdK7OZCQJ8IITcns53+ujvfTHiEMztp37M=';
