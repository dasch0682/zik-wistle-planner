// Written for zik-wistle-planner. License: GPL-3.0-or-later.
// Created 2026-12-14. Shared helpers of the Instrument and Tuning readers and writers.
// They check the parts of the XSD that matter (required elements, element names,
// number ranges). They are not a full XSD validator: the order of the child
// elements is not enforced and the second declaration of an element is an error.

import { XmlError } from './XmlError.ts';
import { escapeXml, type XmlElement } from './XmlParser.ts';

const DOUBLE = /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/;

export function checkRoot(root: XmlElement, name: string, namespaceUri: string): void {
  if (root.name !== name) {
    throw new XmlError(`root element <${root.name}> found, <${name}> expected`);
  }
  if (root.namespaceUri !== namespaceUri) {
    throw new XmlError(`<${name}> must be in the namespace ${namespaceUri}`);
  }
}

/** Rejects text content and elements that the schema does not allow here. */
export function checkChildren(parent: XmlElement, path: string, allowed: readonly string[]): void {
  if (parent.text.trim() !== '') {
    throw new XmlError(`<${path}>: unexpected text '${parent.text.trim()}'`);
  }
  for (const child of parent.children) {
    if (!allowed.includes(child.name)) {
      throw new XmlError(`<${path}>: unexpected element <${child.name}>`);
    }
  }
}

/** The children with this name. */
export function all(parent: XmlElement, name: string): XmlElement[] {
  return parent.children.filter((c) => c.name === name);
}

/** The child with this name, null if absent. More than one is an error. */
export function optional(parent: XmlElement, path: string, name: string): XmlElement | null {
  const found = all(parent, name);
  if (found.length > 1) throw new XmlError(`<${path}>: element <${name}> appears ${found.length} times, 1 allowed`);
  return found[0] ?? null;
}

export function required(parent: XmlElement, path: string, name: string): XmlElement {
  const found = optional(parent, path, name);
  if (found === null) throw new XmlError(`<${path}>: required element <${name}> is missing`);
  return found;
}

/** xsd:string content, kept as is. */
export function stringOf(element: XmlElement, path: string): string {
  if (element.children.length > 0) throw new XmlError(`<${path}>: text expected, not elements`);
  return element.text;
}

export type Range = 'any' | 'zeroOrMore' | 'moreThanZero';

/** xsd:double content with the range of the Instrument.xsd simple types. */
export function doubleOf(element: XmlElement, path: string, range: Range = 'any'): number {
  const text = stringOf(element, path).trim();
  let value: number;
  if (DOUBLE.test(text)) value = Number(text);
  else if (text === 'INF') value = Infinity;
  else if (text === '-INF') value = -Infinity;
  else if (text === 'NaN') value = NaN;
  else throw new XmlError(`<${path}>: '${text}' is not a number`);
  if (range === 'zeroOrMore' && !(value >= 0)) throw new XmlError(`<${path}>: ${text} must be 0 or more`);
  if (range === 'moreThanZero' && !(value > 0)) throw new XmlError(`<${path}>: ${text} must be more than 0`);
  return value;
}

export function integerOf(element: XmlElement, path: string, nonNegative: boolean): number {
  const text = stringOf(element, path).trim();
  if (!/^[+-]?\d+$/.test(text)) throw new XmlError(`<${path}>: '${text}' is not an integer`);
  const value = Number(text);
  if (nonNegative && value < 0) throw new XmlError(`<${path}>: ${text} must be 0 or more`);
  return value;
}

export function booleanOf(element: XmlElement, path: string): boolean {
  const text = stringOf(element, path).trim();
  if (text === 'true' || text === '1') return true;
  if (text === 'false' || text === '0') return false;
  throw new XmlError(`<${path}>: '${text}' is not a boolean`);
}

/** Text of the double as Java Double.toString writes it for the usual range: 5.0, 0.415. */
export function formatDouble(value: number): string {
  if (Number.isNaN(value)) return 'NaN';
  if (value === Infinity) return 'INF';
  if (value === -Infinity) return '-INF';
  const text = String(value);
  return /^-?\d+$/.test(text) ? `${text}.0` : text;
}

/** Small indented XML writer. */
export class XmlOut {
  private lines: string[] = [];
  private depth = 0;

  constructor(private readonly indent = '    ') {}

  open(tag: string, attributes = ''): void {
    this.lines.push(`${this.indent.repeat(this.depth)}<${tag}${attributes}>`);
    this.depth++;
  }

  close(tag: string): void {
    this.depth--;
    this.lines.push(`${this.indent.repeat(this.depth)}</${tag}>`);
  }

  text(tag: string, value: string): void {
    this.lines.push(`${this.indent.repeat(this.depth)}<${tag}>${escapeXml(value)}</${tag}>`);
  }

  double(tag: string, value: number): void {
    this.text(tag, formatDouble(value));
  }

  optionalDouble(tag: string, value: number | null): void {
    if (value !== null) this.double(tag, value);
  }

  optionalText(tag: string, value: string | null): void {
    if (value !== null) this.text(tag, value);
  }

  toString(): string {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n${this.lines.join('\n')}\n`;
  }
}
