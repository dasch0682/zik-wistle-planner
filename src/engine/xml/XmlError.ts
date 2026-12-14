// Written for zik-wistle-planner. License: GPL-3.0-or-later.
// Created 2026-12-14. Replaces the JAXB exceptions of WIDesigner
// (com/wwidesigner/util/BindFactory.java) with one error type.

/** Error raised on malformed XML or on XML that does not follow the schema. */
export class XmlError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'XmlError';
  }
}
