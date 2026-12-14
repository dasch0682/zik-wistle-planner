/*
 * zik-wistle-planner: reference fixtures produced with WIDesigner.
 * Copyright (C) 2026 zik-wistle-planner contributors
 *
 * Added 2026-12-14. Branches of the predicted-tuning chain that the five base
 * cases do not reach. Each case is a documented modification of
 * SamplePVC-Whistle.xml (or SamplePVC-tuning.xml), written out as an XML file
 * next to the JSON result. The wiring (calculator, tuners, chains) is the one of
 * MakeFixtures, which reproduces StudyModel / WhistleStudyModel
 * (@author kort, @author Burton Patkau; Copyright (C) 2014 Edward Kort,
 * Antoine Lefebvre, Burton Patkau, GPL v3 or later; WWIDesigner commit 786ca5b).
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
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */
package zik.fixtures;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStreamWriter;
import java.io.StringWriter;
import java.io.Writer;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

import org.apache.commons.math3.complex.Complex;

import com.wwidesigner.geometry.BorePoint;
import com.wwidesigner.geometry.Hole;
import com.wwidesigner.geometry.Instrument;
import com.wwidesigner.geometry.bind.GeometryBindFactory;
import com.wwidesigner.geometry.calculation.DefaultHoleCalculator;
import com.wwidesigner.geometry.calculation.SimpleBoreSectionCalculator;
import com.wwidesigner.geometry.calculation.UnflangedEndCalculator;
import com.wwidesigner.modelling.WhistleCalculator;
import com.wwidesigner.note.Fingering;
import com.wwidesigner.note.Tuning;
import com.wwidesigner.note.bind.NoteBindFactory;
import com.wwidesigner.util.BindFactory;
import com.wwidesigner.util.Constants.LengthType;
import com.wwidesigner.util.PhysicalParameters;

import zik.fixtures.Json.Arr;
import zik.fixtures.Json.Obj;

/** Writes fixtures/java/branches/. */
final class BranchFixtures
{
	private static final String INSTRUMENT_INPUT = "SamplePVC-Whistle.xml";
	private static final String TUNING_INPUT = "SamplePVC-tuning.xml";

	/** A derived instrument and, optionally, a derived tuning. */
	private abstract static class BranchCase
	{
		final String id;
		final String[] javaBranches;
		final String[] modifications;

		BranchCase(String id, String[] javaBranches, String[] modifications)
		{
			this.id = id;
			this.javaBranches = javaBranches;
			this.modifications = modifications;
		}

		/** Modifies the instrument, still in the unit of the file (mm). */
		abstract void modify(Instrument instrument) throws Exception;

		/** Modifies the tuning; returns true if it did. */
		boolean modify(Tuning tuning)
		{
			return false;
		}
	}

	private final MakeFixtures main;
	private final File inputsDir;
	private final File outputDir;

	BranchFixtures(MakeFixtures main, File inputsDir, File outputDir)
	{
		this.main = main;
		this.inputsDir = inputsDir;
		this.outputDir = outputDir;
	}

	// SamplePVC-Whistle.xml, in mm: bore points -5.4, 19.6, 267.5; mouthpiece
	// position 0.0; holes T1 117.0, T2 139.5, T3 158.5, B1 186.5, B2 203.0, B3 227.5.
	private static List<BranchCase> cases()
	{
		List<BranchCase> list = new ArrayList<BranchCase>();

		list.add(new BranchCase("no-headspace",
				new String[] {
						"geometry/calculation/SimpleFippleMouthpieceCalculator.java l. 63-64 and 85-86: headspace.size() > 0 false",
						"geometry/Instrument.java l. 486-517 (processMouthpiece), 529-540 (processPosition), 566-577 (addSection): mouthpiece at the lowest bore point leaves no bore section to its left; the left bore point is joined to a new point at the same position, a zero-length section that addSection stretches to Tube.MINIMUM_CONE_LENGTH" },
				new String[] { "Bore point at -5.4 mm moved to 0.0 mm (diameter 10.0 mm unchanged); mouthpiece position stays 0.0 mm." })
		{
			void modify(Instrument instrument)
			{
				BorePoint first = lowest(instrument);
				first.setBorePosition(0.0);
			}
		});

		list.add(new BranchCase("mouthpiece-offset",
				new String[] {
						"geometry/Instrument.java l. 486-517 (processMouthpiece) and 529-540 (processPosition): mouthpiece position other than 0 splits the bore at that position, the bore diameter at the mouthpiece is interpolated, the part to its left becomes the headspace",
						"geometry/Mouthpiece.java l. 931-935 (getBorePosition) and 365-373 (convertDimensions): position converted with the other lengths" },
				new String[] { "Mouthpiece position set to 10.0 mm (was 0.0 mm). Bore points unchanged (-5.4, 19.6, 267.5 mm); the headspace becomes the bore from -5.4 to 10.0 mm, a cone." })
		{
			void modify(Instrument instrument)
			{
				instrument.getMouthpiece().setPosition(10.0);
			}
		});

		list.add(new BranchCase("hole-on-bore-point",
				new String[] {
						"geometry/Instrument.java l. 529-551 (processPosition): rightPosition > thisPosition false, so no new bore point is created; hole bore diameter interpolated at the end of the section",
						"geometry/Instrument.java l. 405-417 (makeSections via headList, strictly before the hole) with a bore point at the hole position" },
				new String[] { "Bore point (158.5 mm, 12.1 mm) added, at the position of hole T3. The bore tapers from 11.9 mm at 19.6 mm to 12.1 mm at 158.5 mm, then to 11.9 mm at 267.5 mm." })
		{
			void modify(Instrument instrument)
			{
				instrument.getBorePoint().add(new BorePoint(158.5, 12.1));
			}
		});

		list.add(new BranchCase("holes-same-position",
				new String[] {
						"geometry/Instrument.java l. 529-551 (processPosition): thisPosition == leftPosition branch (hole bore diameter = left diameter) and zero-length section stretched to Tube.MINIMUM_CONE_LENGTH by addSection l. 566-577",
						"util/SortedPositionList.java l. 100-118 (PositionComparator, 1 for equal positions): order of holes with equal positions" },
				new String[] { "Hole T2 moved from 139.5 mm to 117.0 mm, the position of hole T1 (diameters stay 5.55 mm and 5.9 mm). T1 stays first in the file." })
		{
			void modify(Instrument instrument)
			{
				instrument.getHole().get(1).setBorePosition(117.0);
			}
		});

		list.add(new BranchCase("bore-step",
				new String[] {
						"geometry/Instrument.java l. 566-577 (addSection): length == 0 gives length = Tube.MINIMUM_CONE_LENGTH and moves the right bore point by that length",
						"util/SortedPositionList.java l. 100-118: order of bore points with equal positions" },
				new String[] { "Bore points (175.0 mm, 11.9 mm) then (175.0 mm, 12.6 mm) added: a step of 0.7 mm between holes T3 (158.5 mm) and B1 (186.5 mm). The last point (267.5 mm, 11.9 mm) is unchanged." })
		{
			void modify(Instrument instrument)
			{
				instrument.getBorePoint().add(new BorePoint(175.0, 11.9));
				instrument.getBorePoint().add(new BorePoint(175.0, 12.6));
			}
		});

		list.add(new BranchCase("open-end-false",
				new String[] {
						"modelling/DefaultInstrumentCalculator.java l. 84-88: fingering.getOpenEnd() != null && !openEnd, isOpenEnd = false",
						"geometry/calculation/UnflangedEndCalculator.java l. 26-29: closed end, StateVector.ClosedEnd()",
						"modelling/InstrumentTuner.java l. 265 and LinearVInstrumentTuner.java l. 209: openEnd copied to the fingerings of the predicted tuning" },
				new String[] { "Instrument unchanged. Tuning derived from SamplePVC-tuning.xml: openEnd false on fingerings 0 (D) and 3 (G), openEnd true (explicit) on fingering 1 (E), no openEnd elsewhere." })
		{
			void modify(Instrument instrument)
			{
			}

			@Override
			boolean modify(Tuning tuning)
			{
				List<Fingering> f = tuning.getFingering();
				f.get(0).setOpenEnd(Boolean.FALSE);
				f.get(1).setOpenEnd(Boolean.TRUE);
				f.get(3).setOpenEnd(Boolean.FALSE);
				return true;
			}
		});

		for (final LengthType unit : new LengthType[] { LengthType.CM, LengthType.IN, LengthType.FT })
		{
			final String name = unit.name().toLowerCase();
			list.add(new BranchCase("unit-" + name,
					new String[] {
							"util/Constants.java l. 33-100 (LengthType.getMultiplierToMetres / FromMetres): " + unit
									+ " multiplier",
							"geometry/Instrument.java l. 239-253 (convertToMetres), 260-272 (convertToLengthType), 280-292, 294-322 (convertDimensions)",
							"geometry/Mouthpiece.java l. 365-398: convertDimensions of position, fipple and gain factor" },
					new String[] { "Instrument converted by Instrument.convertToLengthType(" + unit
							+ ") (mm to metres to " + unit + ") and written with <lengthType>" + name
							+ "</lengthType>. Same instrument as SamplePVC-Whistle.xml up to rounding. The tuning is SamplePVC-tuning.xml." })
			{
				void modify(Instrument instrument)
				{
					instrument.convertToLengthType(unit);
				}
			});
		}
		return list;
	}

	private static BorePoint lowest(Instrument instrument)
	{
		BorePoint low = null;
		for (BorePoint p : instrument.getBorePoint())
		{
			if (low == null || p.getBorePosition() < low.getBorePosition())
			{
				low = p;
			}
		}
		return low;
	}

	void run(List<String> written, Arr indexEntries) throws Exception
	{
		String instrumentXml = BindFactory.readFile(new File(inputsDir, INSTRUMENT_INPUT));
		String tuningXml = BindFactory.readFile(new File(inputsDir, TUNING_INPUT));
		for (BranchCase c : cases())
		{
			Instrument instrument = MakeFixtures.loadInstrument(instrumentXml);
			c.modify(instrument);
			String derivedInstrument = withComment(marshal(instrument), "fixtures/inputs/" + INSTRUMENT_INPUT,
					c);
			String instrumentName = "branches/" + c.id + "-instrument.xml";
			writeText(instrumentName, derivedInstrument);
			written.add(instrumentName);

			Tuning tuning = MakeFixtures.loadTuning(tuningXml);
			String usedTuningXml = tuningXml;
			String tuningFile = "fixtures/inputs/" + TUNING_INPUT;
			if (c.modify(tuning))
			{
				usedTuningXml = withComment(marshal(tuning), "fixtures/inputs/" + TUNING_INPUT, c);
				String tuningName = "branches/" + c.id + "-tuning.xml";
				writeText(tuningName, usedTuningXml);
				written.add(tuningName);
				tuningFile = "fixtures/java/" + tuningName;
			}

			String name = "branches/" + c.id + ".json";
			Json.write(new File(outputDir, name), fixture(c, derivedInstrument, usedTuningXml,
					"fixtures/java/" + instrumentName, tuningFile));
			written.add(name);
			indexEntries.add(Json.obj().with("id", c.id)
					.with("instrument", "fixtures/java/" + instrumentName)
					.with("tuning", tuningFile).with("fixture", "fixtures/java/" + name));
		}
	}

	private Obj fixture(BranchCase c, String instrumentXml, String tuningXml,
			String instrumentFile, String tuningFile) throws Exception
	{
		PhysicalParameters params = MakeFixtures.BLOWN.create();
		WhistleCalculator calculator = MakeFixtures.readyCalculator(instrumentXml, params);
		Instrument instrument = calculator.getInstrument();
		Tuning tuning = MakeFixtures.loadTuning(tuningXml);
		List<Fingering> fingerings = tuning.getFingering();

		// Impedance per fingering, as MakeFixtures.bricksFixture.
		Arr impedance = Json.arr();
		for (int i = 0; i < fingerings.size(); i++)
		{
			Fingering f = fingerings.get(i);
			List<Double> freqs = new ArrayList<Double>();
			if (f.getNote() != null && f.getNote().getFrequency() != null)
			{
				freqs.add(f.getNote().getFrequency());
			}
			for (double z : MakeFixtures.Z_FREQUENCIES)
			{
				freqs.add(z);
			}
			Arr points = Json.arr();
			for (double freq : freqs)
			{
				Complex z = calculator.calcZ(freq, f);
				points.add(Json.obj().with("f", freq).with("Z", Json.complex(z))
						.with("gain", calculator.calcGain(freq, z))
						.with("reflectance", Json.complex(calculator.calcReflectionCoefficient(freq, f))));
			}
			impedance.add(Json.obj().with("index", i).with("name", MakeFixtures.noteName(f))
					.with("points", points));
		}

		// Step-by-step chain for the fingering 0 and the most open one.
		int openIndex = 0;
		int maxOpen = -1;
		for (int i = 0; i < fingerings.size(); i++)
		{
			int n = 0;
			for (Boolean b : fingerings.get(i).getOpenHole())
			{
				if (Boolean.TRUE.equals(b))
				{
					n++;
				}
			}
			if (n > maxOpen)
			{
				maxOpen = n;
				openIndex = i;
			}
		}
		UnflangedEndCalculator termCalc = new UnflangedEndCalculator();
		DefaultHoleCalculator holeCalc = new DefaultHoleCalculator();
		SimpleBoreSectionCalculator boreCalc = new SimpleBoreSectionCalculator();
		MakeFixtures.FippleProbe fipple = new MakeFixtures.FippleProbe();
		Arr chains = Json.arr();
		for (int idx : new int[] { 0, openIndex })
		{
			for (double freq : MakeFixtures.BRICK_FREQUENCIES)
			{
				chains.add(main.chain(calculator, instrument, fingerings.get(idx), idx, freq, params,
						termCalc, holeCalc, boreCalc, fipple));
			}
		}

		Arr targets = Json.arr();
		for (int i = 0; i < fingerings.size(); i++)
		{
			targets.add(MakeFixtures.fingeringJson(i, fingerings.get(i)));
		}
		int n = fingerings.size();
		Obj tuned = Json.obj()
				.with("linearV5", main.tunerResults(Integer.valueOf(MakeFixtures.DEFAULT_BLOWING_LEVEL),
						MakeFixtures.BLOWN, instrumentXml, tuningXml, new Double[n]))
				.with("simple", main.tunerResults(null, MakeFixtures.BLOWN, instrumentXml, tuningXml,
						new Double[n]));

		return Json.obj().with("header", main.header(MakeFixtures.BLOWN))
				.with("case", Json.obj().with("id", c.id)
						.with("base", "fixtures/inputs/" + INSTRUMENT_INPUT + " and fixtures/inputs/" + TUNING_INPUT)
						.with("modifications", strings(c.modifications))
						.with("javaBranches", strings(c.javaBranches)))
				.with("instrument", instrumentFile)
				.with("tuning", tuningFile)
				.with("description", "Branch case. Blown air set. geometry = instrument after conversion to metres and updateComponents; impedance, chains = as bricks/<case>.json; linearV5 and simple = as tuning/<case>.json (blown air, blowing level 5).")
				.with("fingerings", targets)
				.with("geometry", MakeFixtures.geometry(instrument))
				.with("impedance", impedance)
				.with("chains", chains)
				.with("results", tuned);
	}

	private static Arr strings(String[] values)
	{
		Arr a = Json.arr();
		for (String v : Arrays.asList(values))
		{
			a.add(v);
		}
		return a;
	}

	private static String marshal(Instrument i) throws Exception
	{
		StringWriter w = new StringWriter();
		GeometryBindFactory.getInstance().marshalToXml(i, w);
		return w.toString();
	}

	private static String marshal(Tuning t) throws Exception
	{
		StringWriter w = new StringWriter();
		NoteBindFactory.getInstance().marshalToXml(t, w);
		return w.toString();
	}

	private static String withComment(String xml, String origin, BranchCase c)
	{
		StringBuilder text = new StringBuilder();
		text.append("<!-- Generated by tools/java-fixtures (zik.fixtures.BranchFixtures, 2026-12-14) from ")
				.append(origin).append(" (WWIDesigner commit 786ca5b, GPL v3 or later). Case ")
				.append(c.id).append(". Modification: ");
		for (String m : c.modifications)
		{
			text.append(m).append(' ');
		}
		text.append("-->");
		int eol = xml.indexOf('\n');
		return xml.substring(0, eol + 1) + text + "\n" + xml.substring(eol + 1);
	}

	private void writeText(String name, String content) throws Exception
	{
		File file = new File(outputDir, name);
		file.getParentFile().mkdirs();
		try (Writer out = new OutputStreamWriter(new FileOutputStream(file), StandardCharsets.UTF_8))
		{
			out.write(content);
		}
	}
}
