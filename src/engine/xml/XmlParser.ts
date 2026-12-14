// Written for zik-wistle-planner. License: GPL-3.0-or-later.
// Created 2026-12-14. Minimal XML reader with no dependency, no DOM and no Node API,
// so the engine runs identically in the browser and in the tests (docs/portage.md).
// Supports what WIDesigner files use: prolog, comments, elements, attributes,
// namespaces, character data, CDATA, predefined and numeric entities.
// Not supported: DTD (a DOCTYPE is rejected), processing instructions other than the
// prolog (skipped).

import { XmlError } from './XmlError.ts';

export interface XmlElement {
  /** Local name, namespace prefix removed. */
  name: string;
  /** Resolved namespace URI, or null. */
  namespaceUri: string | null;
  /** Concatenated character data of the element itself (not of its children). */
  text: string;
  children: XmlElement[];
}

interface OpenElement {
  element: XmlElement;
  qname: string;
  scope: Map<string, string>;
}

const NAME_START = /[A-Za-z_:À-￿]/;
const NAME_CHAR = /[A-Za-z0-9_:.\-·À-￿]/;

/** Parses a document and returns its root element. */
export function parseXml(source: string): XmlElement {
  let pos = 0;
  const text = source.charCodeAt(0) === 0xfeff ? source.slice(1) : source;

  const fail = (message: string, at = pos): never => {
    let line = 1;
    let column = 1;
    for (let i = 0; i < at && i < text.length; i++) {
      if (text[i] === '\n') {
        line++;
        column = 1;
      } else {
        column++;
      }
    }
    throw new XmlError(`XML error at line ${line}, column ${column}: ${message}`);
  };

  const decode = (raw: string, at: number): string =>
    raw.replace(/&(#x[0-9A-Fa-f]+|#[0-9]+|[A-Za-z]+);/g, (whole, body: string) => {
      switch (body) {
        case 'lt':
          return '<';
        case 'gt':
          return '>';
        case 'amp':
          return '&';
        case 'quot':
          return '"';
        case 'apos':
          return "'";
      }
      if (body.startsWith('#')) {
        const code = body[1] === 'x' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
        if (code >= 0 && code <= 0x10ffff) return String.fromCodePoint(code);
      }
      return fail(`unknown entity ${whole}`, at);
    });

  const skipSpaces = (): void => {
    while (pos < text.length && /\s/.test(text[pos]!)) pos++;
  };

  const readName = (): string => {
    const start = pos;
    if (pos >= text.length || !NAME_START.test(text[pos]!)) fail('name expected');
    pos++;
    while (pos < text.length && NAME_CHAR.test(text[pos]!)) pos++;
    return text.slice(start, pos);
  };

  /** Skips comments, processing instructions and white space between nodes. */
  const skipMisc = (): void => {
    for (;;) {
      skipSpaces();
      if (text.startsWith('<!--', pos)) {
        const end = text.indexOf('-->', pos + 4);
        if (end < 0) fail('unterminated comment');
        pos = end + 3;
      } else if (text.startsWith('<?', pos)) {
        const end = text.indexOf('?>', pos + 2);
        if (end < 0) fail('unterminated processing instruction');
        pos = end + 2;
      } else {
        return;
      }
    }
  };

  const split = (qname: string): { prefix: string; local: string } => {
    const i = qname.indexOf(':');
    return i < 0 ? { prefix: '', local: qname } : { prefix: qname.slice(0, i), local: qname.slice(i + 1) };
  };

  const lookup = (scope: Map<string, string>, prefix: string): string | null => scope.get(prefix) ?? null;

  skipMisc();
  if (text.startsWith('<!DOCTYPE', pos)) fail('DOCTYPE is not supported');
  if (pos >= text.length) fail('no root element');

  let root: XmlElement | null = null;
  const stack: OpenElement[] = [];

  for (;;) {
    if (stack.length === 0) {
      skipMisc();
      if (pos >= text.length) break;
      if (root !== null) fail('content after the root element');
    }
    if (pos >= text.length) fail(`unexpected end of file, <${stack[stack.length - 1]!.qname}> is not closed`);

    if (text[pos] !== '<') {
      if (stack.length === 0) fail('text outside the root element');
      const end = text.indexOf('<', pos);
      const stop = end < 0 ? text.length : end;
      stack[stack.length - 1]!.element.text += decode(text.slice(pos, stop), pos);
      pos = stop;
      continue;
    }
    if (text.startsWith('<!--', pos) || text.startsWith('<?', pos)) {
      skipMisc();
      continue;
    }
    if (text.startsWith('<![CDATA[', pos)) {
      if (stack.length === 0) fail('CDATA outside the root element');
      const end = text.indexOf(']]>', pos + 9);
      if (end < 0) fail('unterminated CDATA');
      stack[stack.length - 1]!.element.text += text.slice(pos + 9, end);
      pos = end + 3;
      continue;
    }
    if (text.startsWith('</', pos)) {
      const at = pos;
      pos += 2;
      const qname = readName();
      skipSpaces();
      if (text[pos] !== '>') fail("'>' expected");
      pos++;
      const open = stack.pop();
      if (open === undefined) fail('closing tag without opening tag', at);
      else if (open.qname !== qname) fail(`</${qname}> does not match <${open.qname}>`, at);
      continue;
    }

    // Start tag.
    const at = pos;
    pos++;
    const qname = readName();
    const attributes: [string, string][] = [];
    let selfClosing = false;
    for (;;) {
      const before = pos;
      skipSpaces();
      if (text.startsWith('/>', pos)) {
        selfClosing = true;
        pos += 2;
        break;
      }
      if (text[pos] === '>') {
        pos++;
        break;
      }
      if (pos === before) fail('white space expected before attribute');
      const attName = readName();
      skipSpaces();
      if (text[pos] !== '=') fail("'=' expected");
      pos++;
      skipSpaces();
      const quote = text[pos];
      if (quote !== '"' && quote !== "'") fail('quoted attribute value expected');
      const end = text.indexOf(quote!, pos + 1);
      if (end < 0) fail('unterminated attribute value');
      attributes.push([attName, decode(text.slice(pos + 1, end), pos + 1)]);
      pos = end + 1;
    }

    const parentScope = stack.length > 0 ? stack[stack.length - 1]!.scope : new Map<string, string>();
    const scope = new Map(parentScope);
    for (const [name, value] of attributes) {
      if (name === 'xmlns') scope.set('', value);
      else if (name.startsWith('xmlns:')) scope.set(name.slice(6), value);
    }
    const { prefix, local } = split(qname);
    const namespaceUri = lookup(scope, prefix);
    if (prefix !== '' && namespaceUri === null) fail(`undeclared namespace prefix '${prefix}'`, at);
    const element: XmlElement = { name: local, namespaceUri, text: '', children: [] };
    if (stack.length > 0) stack[stack.length - 1]!.element.children.push(element);
    else root = element;
    if (!selfClosing) stack.push({ element, qname, scope });
  }

  if (root === null) fail('no root element');
  return root as XmlElement;
}

/** Escapes character data and attribute values. */
export function escapeXml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
