/*
 * zik-wistle-planner: reference fixtures produced with WIDesigner.
 * Copyright (C) 2026 zik-wistle-planner contributors
 *
 * Parts of this file reproduce the wiring of WIDesigner classes:
 * - StudyModel.initializeTuner, getInstrument, getTuning
 *   (WWIDesigner/src/main/com/wwidesigner/gui/StudyModel.java,
 *   l. 807-817, 1054-1065, 1089-1097, @author kort);
 * - WhistleStudyModel constructor, setLocalCategories, getCalculator,
 *   getInstrumentTuner and the calculator / evaluator set-up of
 *   getObjectiveFunction
 *   (WWIDesigner/src/main/com/wwidesigner/gui/WhistleStudyModel.java,
 *   l. 135-151, 250-266, 290-304, 320-360, @author Burton Patkau);
 * - InstrumentTuner.showTuning (l. 40-49 of
 *   WWIDesigner/src/main/com/wwidesigner/modelling/InstrumentTuner.java);
 * - DefaultInstrumentCalculator.calcInputStateVector
 *   (WWIDesigner/src/main/com/wwidesigner/modelling/DefaultInstrumentCalculator.java,
 *   l. 75-113), re-implemented step by step to expose each transfer matrix.
 * Those files are Copyright (C) 2014, Edward Kort, Antoine Lefebvre,
 * Burton Patkau, GPL v3 or later; WWIDesigner commit 786ca5b.
 * Adapted, 2026-12-13. Modified 2026-12-14: calls BobyqaFixtures and BranchFixtures.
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
import java.io.StringReader;
import java.lang.reflect.Field;
import java.lang.reflect.Modifier;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;

import javax.xml.XMLConstants;
import javax.xml.transform.stream.StreamSource;
import javax.xml.validation.Schema;
import javax.xml.validation.SchemaFactory;

import org.apache.commons.math3.analysis.solvers.BrentSolver;
import org.apache.commons.math3.complex.Complex;

import com.wwidesigner.geometry.BoreSection;
import com.wwidesigner.geometry.ComponentInterface;
import com.wwidesigner.geometry.Hole;
import com.wwidesigner.geometry.Instrument;
import com.wwidesigner.geometry.Mouthpiece;
import com.wwidesigner.geometry.Termination;
import com.wwidesigner.geometry.bind.GeometryBindFactory;
import com.wwidesigner.geometry.calculation.DefaultHoleCalculator;
import com.wwidesigner.geometry.calculation.SimpleBoreSectionCalculator;
import com.wwidesigner.geometry.calculation.SimpleFippleMouthpieceCalculator;
import com.wwidesigner.geometry.calculation.Tube;
import com.wwidesigner.geometry.calculation.UnflangedEndCalculator;
import com.wwidesigner.math.StateVector;
import com.wwidesigner.math.TransferMatrix;
import com.wwidesigner.modelling.CentDeviationEvaluator;
import com.wwidesigner.modelling.EvaluatorInterface;
import com.wwidesigner.modelling.FmaxEvaluator;
import com.wwidesigner.modelling.FminEvaluator;
import com.wwidesigner.modelling.FminmaxEvaluator;
import com.wwidesigner.modelling.InstrumentTuner;
import com.wwidesigner.modelling.LinearVInstrumentTuner;
import com.wwidesigner.modelling.SimpleInstrumentTuner;
import com.wwidesigner.modelling.WhistleCalculator;
import com.wwidesigner.note.Fingering;
import com.wwidesigner.note.Note;
import com.wwidesigner.note.Tuning;
import com.wwidesigner.note.bind.NoteBindFactory;
import com.wwidesigner.util.BindFactory;
import com.wwidesigner.util.PhysicalParameters;
import com.wwidesigner.util.Constants.TemperatureType;

import zik.fixtures.Json.Arr;
import zik.fixtures.Json.Obj;

/**
 * Writes JSON reference data computed by the WIDesigner Java code, without
 * the graphical interface. Usage:
 * MakeFixtures &lt;inputs dir&gt; &lt;output dir&gt; &lt;WIDesigner commit&gt;
 */
public final class MakeFixtures
{
	static final String REPOSITORY = "https://github.com/edwardkort/WWIDesigner";

	/** Air sets. */
	static final class Air
	{
		final String id;
		final String description;
		final double temperature;
		final double pressure;
		final double humidity;
		final double xCO2;

		Air(String id, String description, double t, double p, double h,
				double co2)
		{
			this.id = id;
			this.description = description;
			this.temperature = t;
			this.pressure = p;
			this.humidity = h;
			this.xCO2 = co2;
		}

		PhysicalParameters create()
		{
			// Same constructor as WhistleStudyModel.setLocalCategories, l. 150-151.
			return new PhysicalParameters(temperature, TemperatureType.C,
					pressure, humidity, xCO2);
		}

		Obj toJson()
		{
			return Json.obj().with("id", id).with("description", description)
					.with("temperature", temperature).with("pressure", pressure)
					.with("relativeHumidity", humidity).with("xCO2", xCO2);
		}
	}

	static final Air BLOWN = new Air("blown",
			"WhistleStudyModel constructor values (WhistleStudyModel.java l. 150-151) and Java tests",
			27.0, 98.4, 100.0, 0.04);
	static final Air AMBIENT = new Air("ambient",
			"OptimizationPreferences defaults applied by the GUI (OptimizationPreferences.java l. 56-59)",
			20.0, 101.325, 45.0, 0.000390);
	static final Air[] AIRS = { BLOWN, AMBIENT };

	static final int[] BLOWING_LEVELS = { 0, 5, 10 };
	static final int DEFAULT_BLOWING_LEVEL = 5;

	/** Fixed frequencies for impedance fixtures, Hz. */
	static final double[] Z_FREQUENCIES = { 250.0, 500.0, 750.0, 1000.0,
			1500.0, 2000.0, 3000.0 };
	/** Frequencies for component transfer matrices, Hz. */
	static final double[] BRICK_FREQUENCIES = { 500.0, 1000.0, 2000.0 };

	/** Instrument / tuning pairs. */
	static final class Case
	{
		final String id;
		final String instrumentFile;
		final String tuningFile;
		final String note;

		Case(String id, String instrumentFile, String tuningFile, String note)
		{
			this.id = id;
			this.instrumentFile = instrumentFile;
			this.tuningFile = tuningFile;
			this.note = note;
		}
	}

	static final Case[] CASES = {
			new Case("samplepvc", "SamplePVC-Whistle.xml", "SamplePVC-tuning.xml",
					"Sample PVC high D whistle with its tuning (measured fmin/fmax)."),
			new Case("feadog", "FeadogMk1.xml", "FeadogMk1-tuning.xml",
					"Feadog Mk1 high D whistle with its tuning (measured fmin/fmax)."),
			new Case("optimized-d", "Optimized-D-Whistle.xml", "Optimized-D-tuning.xml",
					"Pair used by WhistleOptimizationTest; some notes have fmin/fmax."),
			new Case("samplepvc-d5just", "SamplePVC-Whistle.xml", "D5-Just.xml",
					"Sample PVC whistle against the D5 just-intonation tuning (no fmin/fmax)."),
			new Case("samplepvc-d4just", "SamplePVC-Whistle.xml", "D4-Just.xml",
					"Edge case: high D whistle against low D (D4) targets, one octave below its range."), };

	private File inputsDir;
	private File outputDir;
	private String commit;

	public static void main(String[] args) throws Exception
	{
		if (args.length != 3)
		{
			System.err.println("Usage: MakeFixtures <inputs dir> <output dir> <WIDesigner commit>");
			System.exit(2);
		}
		MakeFixtures m = new MakeFixtures();
		m.inputsDir = new File(args[0]);
		m.outputDir = new File(args[1]);
		m.commit = args[2];
		m.run();
	}

	void run() throws Exception
	{
		List<String> written = new ArrayList<String>();

		Json.write(new File(outputDir, "physical-parameters.json"), physicalParameters());
		written.add("physical-parameters.json");
		Json.write(new File(outputDir, "bricks/tube.json"), tube());
		written.add("bricks/tube.json");

		Arr cases = Json.arr();
		for (Case c : CASES)
		{
			String instrumentXml = BindFactory.readFile(new File(inputsDir, c.instrumentFile));
			String tuningXml = BindFactory.readFile(new File(inputsDir, c.tuningFile));
			Obj inputs = checkInputs(c, instrumentXml, tuningXml);

			String tuningName = "tuning/" + c.id + ".json";
			Json.write(new File(outputDir, tuningName),
					tuningFixture(c, inputs, instrumentXml, tuningXml));
			written.add(tuningName);

			String bricksName = "bricks/" + c.id + ".json";
			Json.write(new File(outputDir, bricksName),
					bricksFixture(c, inputs, instrumentXml, tuningXml));
			written.add(bricksName);

			cases.add(Json.obj().with("id", c.id).with("note", c.note)
					.with("instrument", "fixtures/inputs/" + c.instrumentFile)
					.with("tuning", "fixtures/inputs/" + c.tuningFile)
					.with("tuningFixture", "fixtures/java/" + tuningName)
					.with("bricksFixture", "fixtures/java/" + bricksName));
		}

		Arr optimizationEntries = Json.arr();
		new OptimizationFixtures(this, inputsDir, outputDir).run(written, optimizationEntries);

		// BOBYQA of commons-math3 on test functions (added 2026-12-14).
		new BobyqaFixtures(this, outputDir).run(written);

		// Branches of the predicted-tuning chain not reached by the cases above
		// (added 2026-12-14).
		Arr branchEntries = Json.arr();
		new BranchFixtures(this, inputsDir, outputDir).run(written, branchEntries);

		Arr files = Json.arr();
		for (String w : written)
		{
			files.add("fixtures/java/" + w);
		}
		Json.write(new File(outputDir, "index.json"), Json.obj()
				.with("header", header(AIRS)).with("cases", cases)
				.with("optimizationAndCalibration", optimizationEntries)
				.with("branches", branchEntries)
				.with("files", files));
	}

	// ------------------------------------------------------------------
	// Header and units

	Obj header(Air... airs)
	{
		Obj java = Json.obj()
				.with("version", System.getProperty("java.version"))
				.with("vmName", System.getProperty("java.vm.name"))
				.with("vmVersion", System.getProperty("java.vm.version"));
		Obj wid = Json.obj().with("repository", REPOSITORY)
				.with("commit", commit)
				.with("build", "javac 8 from WWIDesigner/src/main, packages gui, view and wizard excluded; XMLUnit constant stubbed at compile time (tools/java-fixtures/stubs)");
		BrentSolver solver = new BrentSolver();
		Obj brent = Json.obj()
				.with("source", "new BrentSolver() as in PlayingRange l. 269 (commons-math3 defaults)")
				.with("absoluteAccuracy", solver.getAbsoluteAccuracy())
				.with("relativeAccuracy", solver.getRelativeAccuracy())
				.with("functionValueAccuracy", solver.getFunctionValueAccuracy());
		Arr air = Json.arr();
		for (Air a : airs)
		{
			air.add(a.toJson());
		}
		return Json.obj()
				.with("generator", "tools/java-fixtures (zik.fixtures.MakeFixtures), scripts/make-fixtures.sh")
				.with("license", "GPL-3.0-or-later")
				.with("java", java)
				.with("widesigner", wid)
				.with("commonsMath3Version", Complex.class.getPackage().getImplementationVersion())
				.with("brentSolverDefaults", brent)
				.with("air", air)
				.with("units", units());
	}

	static Obj units()
	{
		return Json.obj()
				.with("temperature", "degree Celsius")
				.with("pressure", "kPa")
				.with("relativeHumidity", "percent of saturation")
				.with("xCO2", "mol/mol")
				.with("xv", "mol/mol (molar fraction of water vapour)")
				.with("speedOfSound", "m/s")
				.with("rho", "kg/m^3")
				.with("eta", "kg/(m.s)")
				.with("specificHeat", "J/(kg.K)")
				.with("gamma", "dimensionless")
				.with("kappa", "W/(m.K)")
				.with("prandtl", "dimensionless")
				.with("alphaConstant", "m^0.5 (sqrt(eta/(2 rho c)) * (1 + (gamma-1)/sqrt(Pr)), PhysicalParameters l. 201-202)")
				.with("epsilonConstant", "m.s^-0.5 (sqrt(eta/rho)/(2 sqrt(pi)) * (1 + (gamma-1)/sqrt(Pr)), PhysicalParameters l. 198-200)")
				.with("waveNumber1", "rad/m per Hz (2 pi / c)")
				.with("frequency, frequencyMin, frequencyMax, f, fLow, fHigh", "Hz")
				.with("waveNumber", "rad/m")
				.with("cents", "cents (1200 per octave), Note.cents(target, predicted)")
				.with("errorVector", "cents (evaluator output; 1200 or 400 are evaluator fallback values)")
				.with("length, position, diameter, radius, height, borePosition, boreDiameter, airstreamLength, window*, windway*", "m (instrument converted to metres by Instrument.convertToMetres)")
				.with("Z, windowZ, Z0", "kg/(m^4.s) (acoustic impedance, complex {re, im})")
				.with("gain", "dimensionless (loop gain, DefaultInstrumentCalculator.calcGain)")
				.with("gainFactor", "as stored in Mouthpiece.getGainFactor")
				.with("reflectance", "dimensionless (complex)")
				.with("transferMatrix", "[[pp, pu], [up, uu]] complex; pp, uu dimensionless, pu kg/(m^4.s), up m^4.s/kg")
				.with("stateVector", "{p, u} complex, as stored (arbitrary scale); Z = p/u")
				.with("slope", "m/s per Hz (LinearVInstrumentTuner velocity line)")
				.with("intercept", "m/s")
				.with("velocity", "m/s");
	}

	// ------------------------------------------------------------------
	// Inputs

	Obj checkInputs(Case c, String instrumentXml, String tuningXml) throws Exception
	{
		return Json.obj()
				.with("instrument", inputInfo(c.instrumentFile, instrumentXml,
						"com/wwidesigner/geometry/bind/Instrument.xsd"))
				.with("tuning", inputInfo(c.tuningFile, tuningXml,
						"com/wwidesigner/note/bind/Tuning.xsd"));
	}

	Obj inputInfo(String file, String xml, String xsd) throws Exception
	{
		// BindFactory.getSchema() silently returns null when the schema is not
		// found (BindFactory l. 174-186), which disables validation. Validate
		// explicitly against the same resource to be sure.
		SchemaFactory sf = SchemaFactory.newInstance(XMLConstants.W3C_XML_SCHEMA_NS_URI);
		Schema schema = sf.newSchema(BindFactory.getFileFromName(xsd));
		schema.newValidator().validate(new StreamSource(new StringReader(xml)));
		return Json.obj().with("file", "fixtures/inputs/" + file)
				.with("hasSourceComment", xml.contains("<!-- Source: WWIDesigner"))
				.with("validatedAgainst", xsd);
	}

	static Instrument loadInstrument(String xml) throws Exception
	{
		// StudyModel.getInstrument, l. 1054-1065.
		Instrument instrument = (Instrument) GeometryBindFactory.getInstance()
				.unmarshalXml(xml, true);
		instrument.checkValidity();
		instrument.updateComponents();
		return instrument;
	}

	static Tuning loadTuning(String xml) throws Exception
	{
		// StudyModel.getTuning, l. 1089-1097.
		Tuning tuning = (Tuning) NoteBindFactory.getInstance().unmarshalXml(xml, true);
		tuning.checkValidity();
		return tuning;
	}

	static WhistleCalculator newCalculator(PhysicalParameters params)
	{
		// WhistleStudyModel.getCalculator, l. 250-257.
		WhistleCalculator calculator = new WhistleCalculator();
		calculator.setPhysicalParameters(params);
		return calculator;
	}

	static InstrumentTuner newTuner(Integer blowingLevel, PhysicalParameters params)
	{
		// WhistleStudyModel.getInstrumentTuner, l. 259-265 (LinearV);
		// SimpleInstrumentTuner when blowingLevel is null.
		InstrumentTuner tuner = blowingLevel == null ? new SimpleInstrumentTuner()
				: new LinearVInstrumentTuner(blowingLevel);
		tuner.setParams(params);
		return tuner;
	}

	/** Calculator ready for evaluation, as in WhistleStudyModel.getObjectiveFunction l. 290-304. */
	static WhistleCalculator readyCalculator(String instrumentXml, PhysicalParameters params)
			throws Exception
	{
		Instrument instrument = loadInstrument(instrumentXml);
		WhistleCalculator calculator = newCalculator(params);
		if (!calculator.isCompatible(instrument))
		{
			throw new IllegalStateException("Instrument not compatible with WhistleCalculator");
		}
		calculator.setInstrument(instrument);
		return calculator;
	}

	// ------------------------------------------------------------------
	// Physical parameters

	Obj physicalParameters() throws Exception
	{
		Arr sets = Json.arr();
		double[] radii = { 0.005, 0.00595, 0.006, 0.011 };
		double[] freqs = { 293.66, 587.33, 1000.0, 2349.32 };
		for (Air a : AIRS)
		{
			PhysicalParameters p = a.create();
			Obj getters = Json.obj()
					.with("temperature", p.getTemperature())
					.with("pressure", p.getPressure())
					.with("xCO2", p.get_xCO2())
					.with("xv", p.get_xv())
					.with("speedOfSound", p.getSpeedOfSound())
					.with("rho", p.getRho())
					.with("eta", p.getEta())
					.with("specificHeat", p.getSpecificHeat())
					.with("gamma", p.getGamma())
					.with("kappa", p.getKappa())
					.with("alphaConstant", p.getAlphaConstant());
			Arr samples = Json.arr();
			for (double f : freqs)
			{
				for (double r : radii)
				{
					double k = p.calcWaveNumber(f);
					samples.add(Json.obj().with("f", f).with("radius", r)
							.with("waveNumber", k)
							.with("frequencyFromWaveNumber", p.calcFrequency(k))
							.with("Z0", p.calcZ0(r))
							.with("epsilon", p.getEpsilon(k, r))
							.with("epsilonFromF", p.getEpsilonFromF(f, r))
							.with("complexWaveNumber", Json.complex(p.getComplexWaveNumber(k, r))));
				}
			}
			sets.add(Json.obj().with("air", a.toJson()).with("getters", getters)
					.with("privateFields", privateDoubleFields(p, PhysicalParameters.class))
					.with("samples", samples));
		}
		return Json.obj().with("header", header(AIRS))
				.with("description", "PhysicalParameters for each air set: public getters, all private double fields (read by reflection, sorted by name, Java field names) and derived values at sample frequencies and radii.")
				.with("sets", sets);
	}

	static Obj privateDoubleFields(Object o, Class<?> cls) throws Exception
	{
		List<Field> fields = new ArrayList<Field>();
		for (Field f : cls.getDeclaredFields())
		{
			if (f.getType() == double.class && !Modifier.isStatic(f.getModifiers()))
			{
				fields.add(f);
			}
		}
		Collections.sort(fields, new Comparator<Field>()
		{
			@Override
			public int compare(Field a, Field b)
			{
				return a.getName().compareTo(b.getName());
			}
		});
		Obj out = Json.obj();
		for (Field f : fields)
		{
			f.setAccessible(true);
			out.put(f.getName(), f.getDouble(o));
		}
		return out;
	}

	// ------------------------------------------------------------------
	// Tube

	Obj tube()
	{
		PhysicalParameters p = BLOWN.create();
		double[] freqs = { 587.33, 1500.0 };
		double[][] cones = { { 0.05, 0.00595, 0.00595 }, { 0.025, 0.005, 0.00595 },
				{ 0.025, 0.00595, 0.005 }, { 0.1, 0.006, 0.0060000001 },
				{ 0.2475, 0.00595, 0.00595 } };
		double[] radii = { 0.00595, 0.006 };
		Arr loads = Json.arr();
		Arr matrices = Json.arr();
		for (double f : freqs)
		{
			double k = p.calcWaveNumber(f);
			for (double r : radii)
			{
				loads.add(Json.obj().with("f", f).with("radius", r)
						.with("calcZload", Json.complex(Tube.calcZload(f, r, p)))
						.with("calcR", Tube.calcR(f, r, p))
						.with("calcZflanged", Json.complex(Tube.calcZflanged(f, r, p))));
			}
			for (double[] c : cones)
			{
				matrices.add(Json.obj().with("f", f).with("waveNumber", k)
						.with("length", c[0]).with("sourceRadius", c[1])
						.with("loadRadius", c[2])
						.with("calcConeMatrix", tm(Tube.calcConeMatrix(k, c[0], c[1], c[2], p))));
			}
			matrices.add(Json.obj().with("f", f).with("waveNumber", k)
					.with("length", 0.05).with("radius", 0.00595)
					.with("calcCylinderMatrix", tm(Tube.calcCylinderMatrix(k, 0.05, 0.00595, p))));
		}
		return Json.obj().with("header", header(BLOWN))
				.with("description", "Static functions of geometry/calculation/Tube with the blown air set.")
				.with("loads", loads).with("matrices", matrices);
	}

	// ------------------------------------------------------------------
	// Tuning fixtures

	Obj tuningFixture(Case c, Obj inputs, String instrumentXml, String tuningXml)
			throws Exception
	{
		Tuning tuning = loadTuning(tuningXml);
		Instrument instrument = loadInstrument(instrumentXml);
		List<Fingering> fingerings = tuning.getFingering();

		Arr targets = Json.arr();
		for (int i = 0; i < fingerings.size(); i++)
		{
			targets.add(fingeringJson(i, fingerings.get(i)));
		}

		Obj results = Json.obj();
		Double[][] defaultPredictions = new Double[AIRS.length][];
		for (int a = 0; a < AIRS.length; a++)
		{
			Air air = AIRS[a];
			Obj perAir = Json.obj();
			Obj linearV = Json.obj();
			for (int level : BLOWING_LEVELS)
			{
				Double[] fnom = new Double[fingerings.size()];
				linearV.put(Integer.toString(level),
						tunerResults(level, air, instrumentXml, tuningXml, fnom));
				if (level == DEFAULT_BLOWING_LEVEL)
				{
					defaultPredictions[a] = fnom;
				}
			}
			perAir.put("linearV", linearV);
			perAir.put("simple", tunerResults(null, air, instrumentXml, tuningXml,
					new Double[fingerings.size()]));
			perAir.put("evaluators", evaluators(air, instrumentXml, tuningXml));
			results.put(air.id, perAir);
		}

		Arr comparison = Json.arr();
		for (int i = 0; i < fingerings.size(); i++)
		{
			Double b = defaultPredictions[0][i];
			Double m = defaultPredictions[1][i];
			comparison.add(Json.obj().with("index", i)
					.with("name", noteName(fingerings.get(i)))
					.with("blownFrequency", b).with("ambientFrequency", m)
					.with("centsAmbientMinusBlown", (b == null || m == null) ? null
							: (Object) Note.cents(b, m)));
		}

		return Json.obj().with("header", header(AIRS))
				.with("case", Json.obj().with("id", c.id).with("note", c.note))
				.with("inputs", inputs)
				.with("description", "Predicted tuning. linearV = LinearVInstrumentTuner(blowingLevel) wired as StudyModel.initializeTuner, predictions from getPredictedTuning (as showTuning); simple = SimpleInstrumentTuner with the same wiring. evaluators = error vectors, calculator and tuner wired as WhistleStudyModel.getObjectiveFunction.")
				.with("instrumentName", instrument.getName())
				.with("tuningName", tuning.getName())
				.with("fingerings", targets)
				.with("results", results)
				.with("airComparison", Json.obj()
						.with("description", "LinearVInstrumentTuner, blowing level 5: Note.cents(blown, ambient) per fingering.")
						.with("fingerings", comparison));
	}

	static String noteName(Fingering f)
	{
		return f.getNote() == null ? null : f.getNote().getName();
	}

	static Obj fingeringJson(int index, Fingering f)
	{
		Arr open = Json.arr();
		for (Boolean b : f.getOpenHole())
		{
			open.add(b);
		}
		Note n = f.getNote();
		return Json.obj().with("index", index).with("name", noteName(f))
				.with("openHole", open).with("openEnd", f.getOpenEnd())
				.with("optimizationWeight", f.getOptimizationWeight())
				.with("frequency", n == null ? null : n.getFrequency())
				.with("frequencyMin", n == null ? null : n.getFrequencyMin())
				.with("frequencyMax", n == null ? null : n.getFrequencyMax());
	}

	Obj tunerResults(Integer blowingLevel, Air air, String instrumentXml,
			String tuningXml, Double[] fnomOut) throws Exception
	{
		// StudyModel.initializeTuner, l. 807-817.
		PhysicalParameters params = air.create();
		InstrumentTuner tuner = newTuner(blowingLevel, params);
		Instrument instrument = loadInstrument(instrumentXml);
		WhistleCalculator calculator = newCalculator(params);
		if (!calculator.isCompatible(instrument))
		{
			throw new IllegalStateException("Instrument not compatible with WhistleCalculator");
		}
		Tuning tuning = loadTuning(tuningXml);
		tuner.setInstrument(instrument);
		tuner.setTuning(tuning);
		tuner.setCalculator(calculator);

		// InstrumentTuner.showTuning, l. 40-49.
		calculator.setInstrument(instrument);
		calculator.setPhysicalParameters(params);
		Tuning predicted = tuner.getPredictedTuning();

		Obj out = Json.obj();
		if (blowingLevel != null)
		{
			Obj internals = Json.obj();
			for (String name : new String[] { "BottomFraction", "TopFraction", "fLow",
					"fHigh", "slope", "intercept" })
			{
				Field f = LinearVInstrumentTuner.class.getDeclaredField(name);
				f.setAccessible(true);
				internals.put(name, f.getDouble(tuner));
			}
			out.put("blowingLevel", blowingLevel);
			out.put("internals", internals);
		}

		Arr rows = Json.arr();
		List<Fingering> targets = tuning.getFingering();
		for (int i = 0; i < targets.size(); i++)
		{
			Fingering target = targets.get(i);
			Note p = predicted.getFingering().get(i).getNote();
			Double pf = tuner.predictedFrequency(target);
			Double tf = target.getNote() == null ? null : target.getNote().getFrequency();
			fnomOut[i] = p.getFrequency();
			Obj row = Json.obj().with("index", i).with("name", noteName(target))
					.with("frequency", p.getFrequency())
					.with("frequencyMin", p.getFrequencyMin())
					.with("frequencyMax", p.getFrequencyMax())
					.with("predictedFrequency", pf)
					.with("cents", (tf == null || p.getFrequency() == null) ? null
							: (Object) Note.cents(tf, p.getFrequency()));
			if (blowingLevel != null && p.getFrequency() != null)
			{
				double windowLength = calculator.getInstrument().getMouthpiece()
						.getAirstreamLength();
				row.put("velocityAtPrediction", LinearVInstrumentTuner.velocity(
						p.getFrequency(), windowLength,
						calculator.calcZ(p.getFrequency(), target)));
				row.put("nominalVelocityAtTarget", tf == null ? null
						: (Object) ((LinearVInstrumentTuner) tuner).getNominalV(tf));
			}
			rows.add(row);
		}
		out.put("fingerings", rows);
		return out;
	}

	Obj evaluators(Air air, String instrumentXml, String tuningXml) throws Exception
	{
		Obj out = Json.obj();
		for (int level : BLOWING_LEVELS)
		{
			WhistleCalculator calc = readyCalculator(instrumentXml, air.create());
			out.put("centDeviation_linearV" + level, evaluate(new CentDeviationEvaluator(
					calc, newTuner(level, calc.getPhysicalParameters())), tuningXml));
		}
		WhistleCalculator calc = readyCalculator(instrumentXml, air.create());
		out.put("centDeviation_simple", evaluate(new CentDeviationEvaluator(calc), tuningXml));
		calc = readyCalculator(instrumentXml, air.create());
		out.put("fmax_linearV5", evaluate(new FmaxEvaluator(calc,
				newTuner(DEFAULT_BLOWING_LEVEL, calc.getPhysicalParameters())), tuningXml));
		calc = readyCalculator(instrumentXml, air.create());
		out.put("fmin_linearV5", evaluate(new FminEvaluator(calc,
				newTuner(DEFAULT_BLOWING_LEVEL, calc.getPhysicalParameters())), tuningXml));
		calc = readyCalculator(instrumentXml, air.create());
		out.put("fminmax_linearV5", evaluate(new FminmaxEvaluator(calc,
				newTuner(DEFAULT_BLOWING_LEVEL, calc.getPhysicalParameters())), tuningXml));
		return out;
	}

	static Arr evaluate(EvaluatorInterface evaluator, String tuningXml) throws Exception
	{
		Tuning tuning = loadTuning(tuningXml);
		return Json.doubles(evaluator.calculateErrorVector(tuning.getFingering()));
	}

	// ------------------------------------------------------------------
	// Bricks

	/** Exposes protected methods of SimpleFippleMouthpieceCalculator. */
	static final class FippleProbe extends SimpleFippleMouthpieceCalculator
	{
		TransferMatrix transferMatrix(Mouthpiece m, double k, PhysicalParameters p)
		{
			return calcTransferMatrix(m, k, p);
		}

		StateVector headspace(Mouthpiece m, double k, PhysicalParameters p)
		{
			return calcHeadspace_transmission(m.getHeadspace(), k, p);
		}
	}

	Obj bricksFixture(Case c, Obj inputs, String instrumentXml, String tuningXml)
			throws Exception
	{
		PhysicalParameters params = BLOWN.create();
		WhistleCalculator calculator = readyCalculator(instrumentXml, params);
		Instrument instrument = calculator.getInstrument();
		Tuning tuning = loadTuning(tuningXml);
		List<Fingering> fingerings = tuning.getFingering();

		// Impedance per fingering.
		Arr impedance = Json.arr();
		for (int i = 0; i < fingerings.size(); i++)
		{
			Fingering f = fingerings.get(i);
			List<Double> freqs = new ArrayList<Double>();
			if (f.getNote() != null && f.getNote().getFrequency() != null)
			{
				freqs.add(f.getNote().getFrequency());
			}
			for (double z : Z_FREQUENCIES)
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
			impedance.add(Json.obj().with("index", i).with("name", noteName(f))
					.with("points", points));
		}

		// Isolated components at fixed frequencies.
		UnflangedEndCalculator termCalc = new UnflangedEndCalculator();
		DefaultHoleCalculator holeCalc = new DefaultHoleCalculator();
		SimpleBoreSectionCalculator boreCalc = new SimpleBoreSectionCalculator();
		FippleProbe fipple = new FippleProbe();
		Mouthpiece mouthpiece = instrument.getMouthpiece();
		Arr components = Json.arr();
		for (double freq : BRICK_FREQUENCIES)
		{
			double k = params.calcWaveNumber(freq);
			Arr items = Json.arr();
			int hole = 0;
			int bore = 0;
			for (ComponentInterface comp : instrument.getComponents())
			{
				if (comp instanceof BoreSection)
				{
					items.add(Json.obj().with("type", "boreSection").with("boreIndex", bore++)
							.with("transferMatrix", tm(boreCalc.calcTransferMatrix((BoreSection) comp, k, params))));
				}
				else
				{
					Hole h = (Hole) comp;
					items.add(Json.obj().with("type", "hole").with("holeIndex", hole++)
							.with("name", h.getName())
							.with("open", tm(holeCalc.calcTransferMatrix(h, true, k, params)))
							.with("closed", tm(holeCalc.calcTransferMatrix(h, false, k, params))));
				}
			}
			Termination t = instrument.getTermination();
			Obj term = Json.obj()
					.with("open", sv(termCalc.calcStateVector(t, true, k, params)))
					.with("closed", sv(termCalc.calcStateVector(t, false, k, params)));
			Obj mp = Json.obj()
					.with("windowZ", Json.complex(fipple.calcZ(mouthpiece, freq, params)))
					.with("transferMatrix", tm(fipple.transferMatrix(mouthpiece, k, params)))
					.with("headspaceStateVector", mouthpiece.getHeadspace().isEmpty() ? null
							: (Object) sv(fipple.headspace(mouthpiece, k, params)));
			components.add(Json.obj().with("f", freq).with("waveNumber", k)
					.with("termination", term).with("components", items)
					.with("mouthpiece", mp));
		}

		// Full chains for two fingerings.
		int closedIndex = 0;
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
		Arr chains = Json.arr();
		for (int idx : new int[] { closedIndex, openIndex })
		{
			for (double freq : BRICK_FREQUENCIES)
			{
				chains.add(chain(calculator, instrument, fingerings.get(idx), idx, freq,
						params, termCalc, holeCalc, boreCalc, fipple));
			}
		}

		return Json.obj().with("header", header(BLOWN))
				.with("case", Json.obj().with("id", c.id).with("note", c.note))
				.with("inputs", inputs)
				.with("description", "Building blocks with the blown air set: geometry after conversion to metres, input impedance per fingering, isolated component matrices, and the step-by-step chain of DefaultInstrumentCalculator.calcInputStateVector (termination to mouthpiece).")
				.with("calculators", Json.obj()
						.with("mouthpiece", "SimpleFippleMouthpieceCalculator")
						.with("termination", "UnflangedEndCalculator")
						.with("hole", "DefaultHoleCalculator() holeSizeMult " + holeCalc.getHoleSizeMult()
								+ ", fingerAdjustment " + holeCalc.getFingerAdjustment())
						.with("boreSection", "SimpleBoreSectionCalculator"))
				.with("geometry", geometry(instrument))
				.with("impedance", impedance)
				.with("isolatedComponents", components)
				.with("chains", chains);
	}

	Obj chain(WhistleCalculator calculator, Instrument instrument, Fingering fingering,
			int index, double freq, PhysicalParameters params,
			UnflangedEndCalculator termCalc, DefaultHoleCalculator holeCalc,
			SimpleBoreSectionCalculator boreCalc, FippleProbe fipple)
	{
		// Re-implementation of DefaultInstrumentCalculator.calcInputStateVector,
		// l. 75-113, keeping each intermediate result.
		double k = params.calcWaveNumber(freq);
		int nextHoleIndex = fingering.getOpenHole().size() - 1;
		boolean isOpenEnd = true;
		if (fingering.getOpenEnd() != null && !fingering.getOpenEnd())
		{
			isOpenEnd = false;
		}
		StateVector state = termCalc.calcStateVector(instrument.getTermination(),
				isOpenEnd, k, params);
		Obj start = Json.obj().with("isOpenEnd", isOpenEnd).with("stateVector", sv(state));
		Arr steps = Json.arr();
		List<ComponentInterface> comps = instrument.getComponents();
		for (int n = comps.size() - 1; n >= 0; --n)
		{
			ComponentInterface comp = comps.get(n);
			TransferMatrix m;
			Obj step = Json.obj().with("componentIndex", n);
			if (comp instanceof BoreSection)
			{
				m = boreCalc.calcTransferMatrix((BoreSection) comp, k, params);
				step.put("type", "boreSection");
			}
			else
			{
				boolean open = fingering.getOpenHole().get(nextHoleIndex--);
				m = holeCalc.calcTransferMatrix((Hole) comp, open, k, params);
				step.put("type", "hole");
				step.put("name", ((Hole) comp).getName());
				step.put("open", open);
			}
			state = m.multiply(state);
			step.put("transferMatrix", tm(m));
			step.put("stateVectorAfter", sv(state));
			steps.add(step);
		}
		Mouthpiece mp = instrument.getMouthpiece();
		StateVector beforeMouthpiece = state;
		StateVector finalState = fipple.calcStateVector(state, mp, k, params);
		Complex z = finalState.getImpedance();
		Complex zCalc = calculator.calcZ(freq, fingering);
		boolean same = Double.doubleToLongBits(z.getReal()) == Double.doubleToLongBits(zCalc.getReal())
				&& Double.doubleToLongBits(z.getImaginary()) == Double.doubleToLongBits(zCalc.getImaginary());
		if (!same)
		{
			throw new IllegalStateException("Chain re-implementation differs from calcZ");
		}
		return Json.obj().with("fingeringIndex", index).with("name", noteName(fingering))
				.with("f", freq).with("waveNumber", k)
				.with("termination", start)
				.with("steps", steps)
				.with("boreStateAtMouthpiece", sv(beforeMouthpiece))
				.with("finalStateVector", sv(finalState))
				.with("Z", Json.complex(z))
				.with("identicalToCalculatorCalcZ", same);
	}

	static Obj geometry(Instrument instrument)
	{
		Mouthpiece m = instrument.getMouthpiece();
		Obj fipple = null;
		if (m.getFipple() != null)
		{
			Mouthpiece.Fipple f = m.getFipple();
			fipple = Json.obj().with("windowLength", f.getWindowLength())
					.with("windowWidth", f.getWindowWidth())
					.with("windowHeight", f.getWindowHeight())
					.with("windwayLength", f.getWindwayLength())
					.with("windwayHeight", f.getWindwayHeight())
					.with("fippleFactor", f.getFippleFactor());
		}
		Arr headspace = Json.arr();
		for (BoreSection s : m.getHeadspace())
		{
			headspace.add(section(s));
		}
		Obj mouth = Json.obj().with("position", m.getPosition())
				.with("boreDiameter", m.getBoreDiameter())
				.with("beta", m.getBeta())
				.with("gainFactor", m.getGainFactor())
				.with("airstreamLength", m.getAirstreamLength())
				.with("isPressureNode", m.isPressureNode())
				.with("fipple", fipple)
				.with("headspace", headspace);
		Arr comps = Json.arr();
		for (ComponentInterface c : instrument.getComponents())
		{
			if (c instanceof BoreSection)
			{
				comps.add(section((BoreSection) c));
			}
			else
			{
				Hole h = (Hole) c;
				comps.add(Json.obj().with("type", "hole").with("name", h.getName())
						.with("borePosition", h.getBorePosition())
						.with("diameter", h.getDiameter())
						.with("height", h.getHeight())
						.with("boreDiameter", h.getBoreDiameter())
						.with("ratio", h.getRatio()));
			}
		}
		Termination t = instrument.getTermination();
		return Json.obj().with("lengthType", instrument.getLengthType().toString())
				.with("lengthTypeNote", "lengthType of the XML file; all lengths below are in metres after Instrument.convertToMetres")
				.with("mouthpiece", mouth).with("components", comps)
				.with("termination", Json.obj().with("borePosition", t.getBorePosition())
						.with("boreDiameter", t.getBoreDiameter())
						.with("flangeDiameter", t.getFlangeDiameter()));
	}

	static Obj section(BoreSection s)
	{
		return Json.obj().with("type", "boreSection").with("length", s.getLength())
				.with("leftRadius", s.getLeftRadius())
				.with("rightRadius", s.getRightRadius())
				.with("rightBorePosition", s.getRightBorePosition());
	}

	static Arr tm(TransferMatrix m)
	{
		return Json.arr()
				.with(Json.arr().with(Json.complex(m.getPP())).with(Json.complex(m.getPU())))
				.with(Json.arr().with(Json.complex(m.getUP())).with(Json.complex(m.getUU())));
	}

	static Obj sv(StateVector s)
	{
		try
		{
			Field p = StateVector.class.getDeclaredField("mP");
			Field u = StateVector.class.getDeclaredField("mU");
			p.setAccessible(true);
			u.setAccessible(true);
			return Json.obj().with("p", Json.complex((Complex) p.get(s)))
					.with("u", Json.complex((Complex) u.get(s)))
					.with("Z", Json.complex(s.getImpedance()));
		}
		catch (ReflectiveOperationException e)
		{
			throw new IllegalStateException(e);
		}
	}
}
