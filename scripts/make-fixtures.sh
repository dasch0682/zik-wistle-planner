#!/usr/bin/env bash
# zik-wistle-planner: produce reference fixtures with the WIDesigner Java code.
# Copyright (C) 2026 zik-wistle-planner contributors
# SPDX-License-Identifier: GPL-3.0-or-later
#
# Steps (all paths relative to the repository root):
#   1. compile WIDesigner from reference/WWIDesigner (if needed) into build/widesigner/classes;
#   2. copy the example XML files into fixtures/inputs/ with a source comment;
#   3. compile tools/java-fixtures into build/java-fixtures/classes;
#   4. run zik.fixtures.MakeFixtures, which writes fixtures/java/.
# Requires a Java 8 JDK (java, javac). No network access.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

EXPECTED_COMMIT="786ca5b35443cb3c1a14c6f4117b87345aa94d64"
WREPO="reference/WWIDesigner"
W="$WREPO/WWIDesigner"
LIB="$W/releases/2/lib-2.6"
WCLASSES="build/widesigner/classes"
STUBCLASSES="build/widesigner/stub-classes"
FCLASSES="build/java-fixtures/classes"
INPUTS="fixtures/inputs"
OUT="fixtures/java"

export LC_ALL=C
export TZ=UTC

die() { echo "make-fixtures: $*" >&2; exit 1; }

command -v javac >/dev/null || die "javac not found"
JVER="$(javac -version 2>&1)"
case "$JVER" in
  "javac 1.8."*) ;;
  *) die "Java 8 expected, found: $JVER" ;;
esac

[ -d "$W/src/main" ] || die "$W/src/main not found (clone WWIDesigner into reference/)"
COMMIT="$(git -C "$WREPO" rev-parse HEAD)"
[ "$COMMIT" = "$EXPECTED_COMMIT" ] || die "WWIDesigner commit is $COMMIT, expected $EXPECTED_COMMIT"

# Compile-time class path: every jar of lib-2.6 (JIDE jars are needed only to
# compile the plotting classes referenced by InstrumentTuner).
COMPILE_CP="$(ls "$LIB"/*.jar | sort | tr '\n' ':')"
# Run-time class path: no JIDE, no Batik, no jlfgr.
RUN_CP="$(ls "$LIB"/*.jar | sort | grep -v -e '/jide-' -e '/batik-' -e '/jlfgr-' | tr '\n' ':')"

# 1. WIDesigner --------------------------------------------------------------
STAMP="build/widesigner/stamp"
WANT_STAMP="$COMMIT $JVER $(sha256sum tools/java-fixtures/stubs/org/custommonkey/xmlunit/XMLConstants.java | cut -c1-16)"
if [ ! -f "$STAMP" ] || [ "$(cat "$STAMP")" != "$WANT_STAMP" ]; then
  echo "Compiling WIDesigner ($COMMIT)..."
  rm -rf build/widesigner
  mkdir -p "$WCLASSES" "$STUBCLASSES"
  # XMLUnit is not shipped in lib-2.6; BindFactory uses one constant from it.
  javac -source 1.8 -target 1.8 -encoding UTF-8 -d "$STUBCLASSES" \
    tools/java-fixtures/stubs/org/custommonkey/xmlunit/XMLConstants.java
  # Packages gui, view and wizard (Swing / JIDE interface) are left out.
  find "$W/src/main" -name '*.java' \
    ! -path '*/gui/*' ! -path '*/view/*' ! -path '*/wizard/*' | sort > build/widesigner/sources.txt
  javac -source 1.8 -target 1.8 -encoding UTF-8 -nowarn \
    -cp "$COMPILE_CP$STUBCLASSES" -d "$WCLASSES" @build/widesigner/sources.txt
  # Resources: XML schemas and Dozer configuration.
  (cd "$W/src/main" && find com -name '*.xsd' | sort) | while read -r f; do
    mkdir -p "$WCLASSES/$(dirname "$f")"
    cp "$W/src/main/$f" "$WCLASSES/$f"
  done
  cp "$W/src/main/dozerBeanMapping.xml" "$WCLASSES/"
  echo "$WANT_STAMP" > "$STAMP"
fi

# 2. Inputs ------------------------------------------------------------------
# destination name | path in the WWIDesigner repository
INPUT_LIST="
SamplePVC-Whistle.xml|WWIDesigner/releases/2/WhistleStudy/instruments/SamplePVC-Whistle.xml
SamplePVC-tuning.xml|WWIDesigner/releases/2/WhistleStudy/tunings/SamplePVC-tuning.xml
FeadogMk1.xml|WWIDesigner/releases/2/WhistleStudy/instruments/FeadogMk1.xml
FeadogMk1-tuning.xml|WWIDesigner/releases/2/WhistleStudy/tunings/FeadogMk1-tuning.xml
Optimized-D-Whistle.xml|WWIDesigner/src/test/com/wwidesigner/optimization/example/Optimized-D-Whistle.xml
Optimized-D-tuning.xml|WWIDesigner/src/test/com/wwidesigner/optimization/example/Optimized-D-tuning.xml
D4-Just.xml|WWIDesigner/releases/2/WhistleStudy/tunings/D4-Just.xml
D5-Just.xml|WWIDesigner/releases/2/WhistleStudy/tunings/D5-Just.xml
A4-Just-Tuning.xml|WWIDesigner/src/test/com/wwidesigner/optimization/example/A4-Just-Tuning.xml
DefaultHoleConstraints.xml|WWIDesigner/releases/2/constraints/WhistleStudyModel/HoleObjectiveFunction/DefaultHoleConstraints.xml
WindowHeightDefaultConstraints.xml|WWIDesigner/releases/2/constraints/WhistleStudyModel/WindowHeightObjectiveFunction/WindowHeightDefaultConstraints.xml
BetaDefaultConstraints.xml|WWIDesigner/releases/2/constraints/WhistleStudyModel/BetaObjectiveFunction/BetaDefaultConstraints.xml
"
mkdir -p "$INPUTS"
echo "$INPUT_LIST" | while IFS='|' read -r dest src; do
  [ -n "$dest" ] || continue
  [ -f "$WREPO/$src" ] || die "missing $WREPO/$src"
  comment="<!-- Source: WWIDesigner (https://github.com/edwardkort/WWIDesigner), commit $COMMIT, file $src. License: GNU GPL version 3 or later (license of the WWIDesigner repository, WWIDesigner/License-gpl-3.0.txt). Copied unchanged except for this comment. -->"
  # Keep the line ending of the original file (D4-Just.xml uses CRLF).
  if head -n 1 "$WREPO/$src" | grep -q $'\r$'; then cr=$'\r'; else cr=''; fi
  { head -n 1 "$WREPO/$src"; printf '%s%s\n' "$comment" "$cr"; tail -n +2 "$WREPO/$src"; } > "$INPUTS/$dest.tmp"
  mv "$INPUTS/$dest.tmp" "$INPUTS/$dest"
done

# 3. Fixture program ---------------------------------------------------------
rm -rf "$FCLASSES"
mkdir -p "$FCLASSES"
find tools/java-fixtures/src -name '*.java' | sort > build/java-fixtures/sources.txt
javac -source 1.8 -target 1.8 -encoding UTF-8 -Xlint:all -Xlint:-path \
  -cp "$WCLASSES:$RUN_CP" -d "$FCLASSES" @build/java-fixtures/sources.txt

# 4. Run ---------------------------------------------------------------------
rm -rf "$OUT"
mkdir -p "$OUT"
# WIDesigner prints optimization progress (including elapsed times) on
# standard output: keep it in a log, outside fixtures/.
LOG="build/java-fixtures/run.log"
echo "Running (log: $LOG)..."
java -Dfile.encoding=UTF-8 -Duser.language=en -Duser.country=US \
  -cp "$FCLASSES:$WCLASSES:$RUN_CP" zik.fixtures.MakeFixtures "$INPUTS" "$OUT" "$COMMIT" > "$LOG"

echo "Fixtures written to $OUT:"
(cd "$OUT" && find . -type f | sort)
