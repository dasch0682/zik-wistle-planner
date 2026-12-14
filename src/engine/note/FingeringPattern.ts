/**
 * Class describing an instrument's fingering pattern with associated notes.
 * 
 * Copyright (C) 2014, Edward Kort, Antoine Lefebvre, Burton Patkau.
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 *
 * @author kort
 */
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/note/FingeringPattern.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
// The copy constructor and the has*() queries (GUI only) are not ported.

import type { Fingering } from './Fingering.ts';

export class FingeringPattern {
  protected name: string | null = null;
  protected comment: string | null = null;
  protected numberOfHoles = 0;
  protected fingering: Fingering[] | null = null;

  getName(): string | null {
    return this.name;
  }

  setName(aName: string | null): void {
    this.name = aName;
  }

  getComment(): string | null {
    return this.comment;
  }

  setComment(aComment: string | null): void {
    this.comment = aComment;
  }

  getNumberOfHoles(): number {
    return this.numberOfHoles;
  }

  setNumberOfHoles(aNumberOfHoles: number): void {
    this.numberOfHoles = aNumberOfHoles;
  }

  /** Never null: an unset list is created empty, as in Java. Returns the list itself. */
  getFingering(): Fingering[] {
    if (this.fingering === null) {
      this.fingering = [];
    }
    return this.fingering;
  }

  setFingering(aFingering: Fingering[] | null): void {
    this.fingering = aFingering;
  }

  addFingering(newFingering: Fingering): void {
    this.getFingering().push(newFingering);
  }
}
