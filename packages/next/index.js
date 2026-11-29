import { createElement as h, Fragment } from 'react';

const DEFAULT_TOKEN = 'eyJ2IjoxLCJhdXRob3IiOiJBa2htYWQgRmFiaXlhbiBBLk0uTSIsInByb2plY3QiOiJkZWZhdWx0IiwiY2xpZW50IjoiYWtobWFkZmFiaXlhbi5jb20iLCJpc3N1ZWQiOiIyMDI2LTExLTI5In0.0Ddg5CfNhpSd0uBawYos9sC0ANcj4LvdobhHZAL6MrTKJFX3vSmVvJDwpLNKc8KrwpwlVUdF1QLidTGvjFP5DA';
const DEFAULT_AUTHOR = 'Akhmad Fabiyan A.M.M (akhmadfabiyan.com)';

/** Put <Watermark /> once in app/layout (App Router) or inside _document's <Head> (Pages Router). */
export function Watermark({ token = process.env.WATERMARK_TOKEN || DEFAULT_TOKEN, author = DEFAULT_AUTHOR, console = true, nonce }) {
  // Escape "<" so the author text can never close the script tag.
  const msg = JSON.stringify(`%cBuilt by ${author}`).replace(/</g, '\\u003c');
  return h(Fragment, null,
    h('meta', { name: 'dev-signature', content: token }),
    console && author && h('script', { nonce, dangerouslySetInnerHTML: { __html: `console.log(${msg},'font-weight:bold')` } }),
  );
}
