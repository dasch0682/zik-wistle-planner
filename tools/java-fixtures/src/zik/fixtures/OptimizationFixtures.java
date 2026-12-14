/*
 * zik-wistle-planner: reference fixtures produced with WIDesigner.
 * Copyright (C) 2026 zik-wistle-planner contributors
 *
 * Parts of this file reproduce the wiring of WIDesigner classes:
 * - WhistleStudyModel.getObjectiveFunction: evaluators, objective functions
 *   and default bounds
 *   (WWIDesigner/src/main/com/wwidesigner/gui/WhistleStudyModel.java,
 *   l. 117-125, 286-473, 765-791, @author Burton Patkau);
 * - StudyModel.optimizeInstrument, getInstrument, getTuning, marshal
 *   (WWIDesigner/src/main/com/wwidesigner/gui/StudyModel.java,
 *   l. 915-962, 1002-1018, 1054-1097, 1111-1147, @author kort);
 * - the test cases of WhistleOptimizationTest and the perturbation and
 *   comparison logic of PerturbedInstrumentOptimization
 *   (WWIDesigner/src/test/com/wwidesigner/optimization/, @author Burton Patkau).
 * Those files are Copyright (C) 2014, Edward Kort, Antoine Lefebvre,
 * Burton Patkau, GPL v3 or later (the test files carry no header; same
 * repository licence); WWIDesigner commit 786ca5b. Adapted, 2026-12-13.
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
import java.util.Arrays;
import java.util.List;

import com.wwidesigner.geometry.BorePoint;
import com.wwidesigner.geometry.Hole;
import com.wwidesigner.geometry.Instrument;
import com.wwidesigner.geometry.Mouthpiece;
import com.wwidesigner.geometry.PositionInterface;
import com.wwidesigner.geometry.bind.GeometryBindFactory;
import com.wwidesigner.modelling.CentDeviationEvaluator;
import com.wwidesigner.modelling.EvaluatorInterface;
import com.wwidesigner.modelling.FmaxEvaluator;
import com.wwidesigner.modelling.FminEvaluator;
import com.wwidesigner.modelling.FminmaxEvaluator;
import com.wwidesigner.modelling.WhistleCalculator;
import com.wwidesigner.note.Fingering;
import com.wwidesigner.note.Tuning;
import com.wwidesigner.note.bind.NoteBindFactory;
import com.wwidesigner.optimization.BaseObjectiveFunction;
import com.wwidesigner.optimization.BetaObjectiveFunction;
import com.wwidesigner.optimization.BoreLengthAdjustmentInterface.BoreLengthAdjustmentType;
import com.wwidesigner.optimization.Constraints;
import com.wwidesigner.optimization.GlobalHolePositionObjectiveFunction;
import com.wwidesigner.optimization.HoleObjectiveFunction;
import com.wwidesigner.optimization.HolePositionObjectiveFunction;
import com.wwidesigner.optimization.HoleSizeObjectiveFunction;
import com.wwidesigner.optimization.ObjectiveFunctionOptimizer;
import com.wwidesigner.optimization.WhistleCalibrationObjectiveFunction;
import com.wwidesigner.optimization.WindowHeightObjectiveFunction;
import com.wwidesigner.optimization.bind.OptimizationBindFactory;
import com.wwidesigner.util.BindFactory;
import com.wwidesigner.util.PhysicalParameters;
import com.wwidesigner.util.SortedPositionList;

import zik.fixtures.Json.Arr;
import zik.fixtures.Json.Obj;

/**
 * Optimization and calibration fixtures. Called from MakeFixtures.
 */
final class OptimizationFixtures
{
	// WhistleStudyModel l. 119-125.
	static final double MIN_BORE_LENGTH = 0.200;
	static final double MAX_BORE_LENGTH = 0.600;
	static final double MIN_HOLE_DIAMETER = 0.0040;
	static final double MAX_HOLE_DIAMETER = 0.0091;

	/** Fractions of the bound interval used for fixed evaluation points. */
	static final double[] FRACTIONS = { 0.25, 0.5, 0.75 };
	/** Offset of the "initial + offset" point, as a fraction of the bound interval. */
	static final double OFFSET = 0.05;

	static final String POINT_RULE = "Points evaluated, in this order: 'initial' = objective.getInitialPoint() "
			+ "(instrument geometry clamped to the bounds); 'f25', 'f50', 'f75' = lower + t*(upper-lower) "
			+ "for t = 0.25, 0.5, 0.75 on every dimension; 'initialPlus5' = initial + 0.05*(upper-lower), "
			+ "clamped to upper. Each point is evaluated on a freshly built objective function "
			+ "(fresh instrument), because setGeometryPoint changes the instrument.";

	private final MakeFixtures main;
	private final File inputsDir;
	private final File outputDir;

	OptimizationFixtures(MakeFixtures main, File inputsDir, File outputDir)
	{
		this.main = main;
		this.inputsDir = inputsDir;
		this.outputDir = outputDir;
	}

	// ------------------------------------------------------------------
	// Objective function set-up

	/** Instrument and tuning XML, plus study settings. */
	static final class Study
	{
		final String instrumentXml;
		final String tuningXml;
		final int blowingLevel;
		final PhysicalParameters params;

		Study(String instrumentXml, String tuningXml, int blowingLevel,
				PhysicalParameters params)
		{
			this.instrumentXml = instrumentXml;
			this.tuningXml = tuningXml;
			this.blowingLevel = blowingLevel;
			this.params = params;
		}
	}

	/**
	 * WhistleStudyModel.getObjectiveFunction(OPTIMIZATION_INTENT), with no
	 * constraints file selected (default bounds), l. 286-473 and 765-791.
	 */
	static BaseObjectiveFunction objective(String name, Study s) throws Exception
	{
		Instrument instrument = MakeFixtures.loadInstrument(s.instrumentXml);
		Tuning tuning = MakeFixtures.loadTuning(s.tuningXml);
		WhistleCalculator calculator = MakeFixtures.newCalculator(s.params);
		if (!calculator.isCompatible(instrument))
		{
			throw new IllegalStateException("Instrument not compatible");
		}
		calculator.setInstrument(instrument);
		int numberOfHoles = instrument.getHole().size();

		EvaluatorInterface evaluator;
		BaseObjectiveFunction objective;
		double[] lower;
		double[] upper;
		switch (name)
		{
			case "WindowHeightObjectiveFunction":
				evaluator = new FmaxEvaluator(calculator,
						MakeFixtures.newTuner(s.blowingLevel, s.params));
				objective = new WindowHeightObjectiveFunction(calculator, tuning, evaluator);
				lower = new double[] { 0.0001 };
				upper = new double[] { 0.020 };
				break;
			case "BetaObjectiveFunction":
				evaluator = new FminEvaluator(calculator,
						MakeFixtures.newTuner(s.blowingLevel, s.params));
				objective = new BetaObjectiveFunction(calculator, tuning, evaluator);
				lower = new double[] { 0.2 };
				upper = new double[] { 1.0 };
				break;
			case "WhistleCalibrationObjectiveFunction":
				evaluator = new FminmaxEvaluator(calculator,
						MakeFixtures.newTuner(s.blowingLevel, s.params));
				objective = new WhistleCalibrationObjectiveFunction(calculator, tuning, evaluator);
				lower = new double[] { 0.0001, 0.2 };
				upper = new double[] { 0.020, 1.0 };
				break;
			case "HoleSizeObjectiveFunction":
				evaluator = new CentDeviationEvaluator(calculator,
						MakeFixtures.newTuner(s.blowingLevel, s.params));
				objective = new HoleSizeObjectiveFunction(calculator, tuning, evaluator);
				lower = new double[numberOfHoles];
				upper = new double[numberOfHoles];
				Arrays.fill(lower, MIN_HOLE_DIAMETER);
				Arrays.fill(upper, MAX_HOLE_DIAMETER);
				break;
			case "HolePositionObjectiveFunction":
			case "GlobalHolePositionObjectiveFunction":
				evaluator = new CentDeviationEvaluator(calculator,
						MakeFixtures.newTuner(s.blowingLevel, s.params));
				if (name.equals("GlobalHolePositionObjectiveFunction"))
				{
					objective = new GlobalHolePositionObjectiveFunction(calculator,
							tuning, evaluator, BoreLengthAdjustmentType.MOVE_BOTTOM);
				}
				else
				{
					objective = new HolePositionObjectiveFunction(calculator, tuning,
							evaluator, BoreLengthAdjustmentType.PRESERVE_TAPER);
				}
				lower = new double[numberOfHoles + 1];
				upper = new double[numberOfHoles + 1];
				Arrays.fill(lower, 0.012);
				lower[0] = MIN_BORE_LENGTH;
				Arrays.fill(upper, 0.040);
				upper[0] = MAX_BORE_LENGTH;
				upper[numberOfHoles] = 0.200;
				if (numberOfHoles >= 5)
				{
					upper[numberOfHoles - 3] = 0.100;
				}
				break;
			case "HoleObjectiveFunction":
				evaluator = new CentDeviationEvaluator(calculator,
						MakeFixtures.newTuner(s.blowingLevel, s.params));
				objective = new HoleObjectiveFunction(calculator, tuning, evaluator);
				lower = new double[2 * numberOfHoles + 1];
				upper = new double[2 * numberOfHoles + 1];
				Arrays.fill(lower, MIN_HOLE_DIAMETER);
				Arrays.fill(upper, MAX_HOLE_DIAMETER);
				lower[0] = MIN_BORE_LENGTH;
				upper[0] = MAX_BORE_LENGTH;
				for (int gapNr = 1; gapNr < numberOfHoles; ++gapNr)
				{
					lower[gapNr] = 0.012;
					upper[gapNr] = 0.040;
				}
				lower[numberOfHoles] = 0.012;
				upper[numberOfHoles] = 0.200;
				if (numberOfHoles >= 5)
				{
					upper[numberOfHoles - 3] = 0.100;
				}
				break;
			default:
				throw new IllegalArgumentException(name);
		}
		objective.setLowerBounds(lower);
		objective.setUpperBounds(upper);
		return objective;
	}

	static String evaluatorName(BaseObjectiveFunction o)
	{
		return o.getEvaluator().getClass().getSimpleName()
				+ " + LinearVInstrumentTuner";
	}

	// ------------------------------------------------------------------
	// (a) Pure evaluation

	Obj evaluations(String name, Study s) throws Exception
	{
		BaseObjectiveFunction o = objective(name, s);
		double[] lo = o.getLowerBounds().clone();
		double[] up = o.getUpperBounds().clone();
		double[] geometryPoint = o.getGeometryPoint();
		double[] initial = o.getInitialPoint();

		String[] ids = { "initial", "f25", "f50", "f75", "initialPlus5" };
		double[][] points = new double[ids.length][];
		points[0] = initial;
		for (int f = 0; f < FRACTIONS.length; f++)
		{
			points[f + 1] = new double[lo.length];
			for (int i = 0; i < lo.length; i++)
			{
				points[f + 1][i] = lo[i] + FRACTIONS[f] * (up[i] - lo[i]);
			}
		}
		points[4] = new double[lo.length];
		for (int i = 0; i < lo.length; i++)
		{
			points[4][i] = Math.min(up[i], initial[i] + OFFSET * (up[i] - lo[i]));
		}

		Arr evals = Json.arr();
		for (int p = 0; p < ids.length; p++)
		{
			BaseObjectiveFunction fresh = objective(name, s);
			Obj e = Json.obj().with("id", ids[p]).with("point", Json.doubles(points[p]));
			try
			{
				double[] errors = fresh.getErrorVector(points[p]);
				e.put("errorVector", Json.doubles(errors));
				e.put("value", fresh.calcNorm(errors));
				e.put("geometryPointAfterSet", Json.doubles(fresh.getGeometryPoint()));
				e.put("instrumentAfterSet", geometry(fresh.getInstrument(), "m"));
			}
			catch (RuntimeException ex)
			{
				e.put("exception", ex.getClass().getName());
			}
			evals.add(e);
		}

		return Json.obj()
				.with("objectiveFunction", o.getClass().getSimpleName())
				.with("evaluator", evaluatorName(o))
				.with("nrDimensions", o.getNrDimensions())
				.with("weights", weights(o, s))
				.with("lowerBounds", Json.doubles(lo))
				.with("upperBounds", Json.doubles(up))
				.with("constraintNames", constraintNames(o))
				.with("geometryPoint", Json.doubles(geometryPoint))
				.with("initialPoint", Json.doubles(initial))
				.with("pointRule", POINT_RULE)
				.with("points", evals);
	}

	static Arr weights(BaseObjectiveFunction o, Study s) throws Exception
	{
		Arr w = Json.arr();
		for (Fingering f : MakeFixtures.loadTuning(s.tuningXml).getFingering())
		{
			w.add(f.getOptimizationWeight());
		}
		return w;
	}

	static Arr constraintNames(BaseObjectiveFunction o)
	{
		Arr names = Json.arr();
		Constraints c = o.getConstraints();
		for (String category : c.getCategories())
		{
			for (int i = 0; i < c.getNumberOfConstraints(category); i++)
			{
				names.add(category + " / " + c.getConstraint(category, i).getDisplayName());
			}
		}
		return names;
	}

	// ------------------------------------------------------------------
	// (b) Full optimization

	static final class Result
	{
		Obj json;
		Instrument instrumentInLengthType;
		String instrumentXml;
		double initialNorm;
		double finalNorm;
	}

	/** StudyModel.optimizeInstrument, l. 915-962 (no preferred optimizer). */
	Result optimize(String name, Study s) throws Exception
	{
		BaseObjectiveFunction o = objective(name, s);
		if (o.getNrDimensions() < 1)
		{
			throw new IllegalStateException("No dimension");
		}
		BaseObjectiveFunction.OptimizerType type = o.getOptimizerType();
		if (!o.isOptimizerMatch(type))
		{
			throw new IllegalStateException("Optimizer mismatch");
		}
		double[] start = o.getInitialPoint();
		Obj settings = optimizerSettings(o, type, start);

		boolean ok = ObjectiveFunctionOptimizer.optimizeObjectiveFunction(o, type);
		Result r = new Result();
		r.initialNorm = ObjectiveFunctionOptimizer.getInitialNorm();
		r.finalNorm = ObjectiveFunctionOptimizer.getFinalNorm();
		int evaluations = o.getNumberOfEvaluations();
		int tunings = o.getNumberOfTunings();
		double[] finalPoint = o.getInitialPoint();
		double[] finalErrors = o.getErrorVector(finalPoint);
		Obj finalMetres = geometry(o.getInstrument(), "m");
		Instrument instrument = o.getInstrument();
		instrument.convertToLengthType();
		r.instrumentInLengthType = instrument;
		StringWriter w = new StringWriter();
		GeometryBindFactory.getInstance().marshalToXml(instrument, w);
		r.instrumentXml = w.toString();

		r.json = Json.obj()
				.with("objectiveFunction", o.getClass().getSimpleName())
				.with("evaluator", evaluatorName(o))
				.with("blowingLevel", s.blowingLevel)
				.with("optimizer", settings)
				.with("succeeded", ok)
				.with("evaluations", evaluations)
				.with("tuningCalculations", tunings)
				.with("startPoint", Json.doubles(start))
				.with("initialNorm", r.initialNorm)
				.with("finalPoint", Json.doubles(finalPoint))
				.with("finalNorm", r.finalNorm)
				.with("residualErrorRatio", r.finalNorm / r.initialNorm)
				.with("finalErrorVector", Json.doubles(finalErrors))
				.with("finalInstrumentMetres", finalMetres)
				.with("finalInstrument", geometry(instrument, instrument.getLengthType().toString()));
		return r;
	}

	static Obj optimizerSettings(BaseObjectiveFunction o,
			BaseObjectiveFunction.OptimizerType type, double[] start)
	{
		Obj s = Json.obj().with("type", type.toString())
				.with("multiStart", o.isMultiStart())
				.with("maxEvaluations", o.getMaxEvaluations());
		switch (type)
		{
			case BrentOptimizer:
				s.put("source", "ObjectiveFunctionOptimizer.runBrent: new BrentOptimizer(1.e-6, 1.e-14), MaxEval(maxEvaluations), SearchInterval(lower[0], upper[0], start[0])");
				s.put("relativeTolerance", 1.e-6);
				s.put("absoluteTolerance", 1.e-14);
				break;
			case BOBYQAOptimizer:
				s.put("source", "ObjectiveFunctionOptimizer.runBobyqa: new BOBYQAOptimizer(getNrInterpolations(), getInitialTrustRegionRadius(start), getStoppingTrustRegionRadius()), MaxEval(maxEvaluations), SimpleBounds(lower, upper)");
				s.put("numberOfInterpolationPoints", o.getNrInterpolations());
				s.put("initialTrustRegionRadius", o.getInitialTrustRegionRadius(start));
				s.put("stoppingTrustRegionRadius", o.getStoppingTrustRegionRadius());
				break;
			case DIRECTOptimizer:
				s.put("source", "ObjectiveFunctionOptimizer l. 166-190: new DIRECTCOptimizer(7.0e-8), MaxEval(2*maxEvaluations), TargetFunctionValue(0.001), then BOBYQA refinement kept only if better");
				s.put("directConvergenceThreshold", 7.0e-8);
				s.put("directMaxEval", 2 * o.getMaxEvaluations());
				s.put("directTargetFunctionValue", 0.001);
				s.put("bobyqaNumberOfInterpolationPoints", o.getNrInterpolations());
				s.put("bobyqaInitialTrustRegionRadius note", "computed by runBobyqa from the DIRECT optimum; depends on bounds only (BaseObjectiveFunction.getInitialTrustRegionRadius)");
				s.put("bobyqaInitialTrustRegionRadius", o.getInitialTrustRegionRadius(start));
				s.put("bobyqaStoppingTrustRegionRadius", o.getStoppingTrustRegionRadius());
				break;
			default:
				s.put("source", "not expected for the whistle cases of this file");
		}
		s.put("cmaesOrDirectUsed", type == BaseObjectiveFunction.OptimizerType.CMAESOptimizer
				|| type == BaseObjectiveFunction.OptimizerType.DIRECTOptimizer);
		return s;
	}

	static Obj geometry(Instrument instrument, String unit)
	{
		Arr bore = Json.arr();
		for (BorePoint p : instrument.getBorePoint())
		{
			bore.add(Json.obj().with("name", p.getName())
					.with("borePosition", p.getBorePosition())
					.with("boreDiameter", p.getBoreDiameter()));
		}
		Arr holes = Json.arr();
		for (Hole h : instrument.getHole())
		{
			holes.add(Json.obj().with("name", h.getName())
					.with("borePosition", h.getBorePosition())
					.with("diameter", h.getDiameter())
					.with("height", h.getHeight()));
		}
		Mouthpiece m = instrument.getMouthpiece();
		return Json.obj().with("unit", unit)
				.with("windowHeight", m.getFipple() == null ? null : m.getFipple().getWindowHeight())
				.with("beta", m.getBeta())
				.with("borePoint", bore).with("hole", holes);
	}

	// ------------------------------------------------------------------
	// Driver

	void run(List<String> written, Arr indexEntries) throws Exception
	{
		PhysicalParameters blown = MakeFixtures.BLOWN.create();
		String[][] cases = {
				{ "optimized-d", "Optimized-D-Whistle.xml", "Optimized-D-tuning.xml" },
				{ "samplepvc", "SamplePVC-Whistle.xml", "SamplePVC-tuning.xml" } };
		String[] holeFunctions = { "HolePositionObjectiveFunction",
				"HoleSizeObjectiveFunction", "HoleObjectiveFunction" };
		String[] calibFunctions = { "WhistleCalibrationObjectiveFunction",
				"WindowHeightObjectiveFunction", "BetaObjectiveFunction" };

		for (String[] c : cases)
		{
			String instrumentXml = read(c[1]);
			String tuningXml = read(c[2]);
			for (String fn : holeFunctions)
			{
				writeFunction("optimization", fn, c, instrumentXml, tuningXml, blown,
						written, indexEntries);
			}
			for (String fn : calibFunctions)
			{
				writeFunction("calibration", fn, c, instrumentXml, tuningXml, blown,
						written, indexEntries);
			}
		}

		writeConstraints(written);
		writeIndexShift(written, indexEntries);
		writeWhistleOptimizationTest(written, indexEntries);
	}

	String read(String file) throws Exception
	{
		return BindFactory.readFile(new File(inputsDir, file));
	}

	void writeFunction(String dir, String fn, String[] c, String instrumentXml,
			String tuningXml, PhysicalParameters params, List<String> written,
			Arr indexEntries) throws Exception
	{
		Study s = new Study(instrumentXml, tuningXml, MakeFixtures.DEFAULT_BLOWING_LEVEL, params);
		String fileName = dir + "/" + c[0] + "-" + fn + ".json";
		Obj out = Json.obj().with("header", main.header(MakeFixtures.BLOWN))
				.with("case", Json.obj().with("id", c[0])
						.with("instrument", "fixtures/inputs/" + c[1])
						.with("tuning", "fixtures/inputs/" + c[2]))
				.with("wiring", "WhistleStudyModel.getObjectiveFunction, default bounds (no constraints file), LinearVInstrumentTuner(5), blown air.")
				.with("evaluation", evaluations(fn, s))
				.with("optimization", optimize(fn, s).json);
		Json.write(new File(outputDir, fileName), out);
		written.add(fileName);
		indexEntries.add(Json.obj().with("kind", dir).with("case", c[0])
				.with("objectiveFunction", fn).with("file", "fixtures/java/" + fileName));
	}

	// ------------------------------------------------------------------
	// Constraints files shipped with WIDesigner

	void writeConstraints(List<String> written) throws Exception
	{
		Study s = new Study(read("SamplePVC-Whistle.xml"), read("SamplePVC-tuning.xml"),
				MakeFixtures.DEFAULT_BLOWING_LEVEL, MakeFixtures.BLOWN.create());
		String[][] files = {
				{ "HoleObjectiveFunction", "DefaultHoleConstraints.xml" },
				{ "WindowHeightObjectiveFunction", "WindowHeightDefaultConstraints.xml" },
				{ "BetaObjectiveFunction", "BetaDefaultConstraints.xml" } };
		Arr list = Json.arr();
		for (String[] f : files)
		{
			Constraints c = (Constraints) OptimizationBindFactory.getInstance()
					.unmarshalXml(read(f[1]), true);
			c.setConstraintParent();
			BaseObjectiveFunction o = objective(f[0], s);
			double[] lo = c.getLowerBounds();
			double[] up = c.getUpperBounds();
			list.add(Json.obj().with("file", "fixtures/inputs/" + f[1])
					.with("objectiveFunction", f[0])
					.with("fileLowerBounds", Json.doubles(lo))
					.with("fileUpperBounds", Json.doubles(up))
					.with("codeDefaultLowerBounds", Json.doubles(o.getLowerBounds()))
					.with("codeDefaultUpperBounds", Json.doubles(o.getUpperBounds()))
					.with("sameAsCodeDefaults", Arrays.equals(lo, o.getLowerBounds())
							&& Arrays.equals(up, o.getUpperBounds())));
		}
		String fileName = "optimization/constraints-files.json";
		Json.write(new File(outputDir, fileName), Json.obj()
				.with("header", main.header(MakeFixtures.BLOWN))
				.with("description", "Constraints files of releases/2/constraints/WhistleStudyModel compared with the default bounds coded in WhistleStudyModel.getObjectiveFunction (6-hole instrument). Bounds in metres or dimensionless. Not used by the other fixtures, which use the coded defaults.")
				.with("constraints", list));
		written.add(fileName);
	}

	// ------------------------------------------------------------------
	// (c) Index shift (anomaly A1)

	void writeIndexShift(List<String> written, Arr indexEntries) throws Exception
	{
		String instrumentXml = read("SamplePVC-Whistle.xml");
		Tuning tuning = MakeFixtures.loadTuning(read("SamplePVC-tuning.xml"));
		int removed = 2;
		List<Fingering> fingerings = tuning.getFingering();
		fingerings.get(removed).getNote().setFrequency(null);
		for (int i = 0; i < fingerings.size(); i++)
		{
			fingerings.get(i).setOptimizationWeight(i + 1);
		}
		tuning.setName("Index shift case derived from SamplePVC-tuning");
		tuning.setComment("Derived by tools/java-fixtures: frequency of fingering " + removed
				+ " removed, optimizationWeight = index + 1.");
		StringWriter w = new StringWriter();
		NoteBindFactory.getInstance().marshalToXml(tuning, w);
		String tuningXml = w.toString();
		String header = "<!-- Generated by tools/java-fixtures (zik.fixtures.OptimizationFixtures) from fixtures/inputs/SamplePVC-tuning.xml"
				+ " (WWIDesigner commit 786ca5b, GPL v3 or later): frequency of fingering index " + removed
				+ " removed, optimizationWeight set to index + 1. -->";
		int eol = tuningXml.indexOf('\n');
		String xmlOut = tuningXml.substring(0, eol + 1) + header + "\n" + tuningXml.substring(eol + 1);
		String xmlName = "optimization/index-shift-tuning.xml";
		File xmlFile = new File(outputDir, xmlName);
		xmlFile.getParentFile().mkdirs();
		try (Writer out = new OutputStreamWriter(new FileOutputStream(xmlFile), StandardCharsets.UTF_8))
		{
			out.write(xmlOut);
		}
		written.add(xmlName);

		Study s = new Study(instrumentXml, tuningXml, MakeFixtures.DEFAULT_BLOWING_LEVEL,
				MakeFixtures.BLOWN.create());
		BaseObjectiveFunction o = objective("HoleObjectiveFunction", s);
		double[] point = o.getInitialPoint();
		double[] errors = o.getErrorVector(point);
		double javaNorm = o.calcNorm(errors);

		// Our own re-computation (not Java): each error keeps its fingering's weight.
		Arr mapping = Json.arr();
		double aligned = 0.0;
		int e = 0;
		List<Fingering> targets = MakeFixtures.loadTuning(tuningXml).getFingering();
		for (int i = 0; i < targets.size(); i++)
		{
			Fingering f = targets.get(i);
			Obj m = Json.obj().with("fingeringIndex", i).with("name", f.getNote().getName())
					.with("weight", f.getOptimizationWeight())
					.with("javaMultipliesThisWeightWith", "javaErrorVector[" + i + "] = " + Json.number(errors[i]));
			if (f.getNote().getFrequency() != null)
			{
				m.put("errorVectorIndexHoldingItsError", e);
				m.put("error", errors[e]);
				aligned += errors[e] * errors[e] * f.getOptimizationWeight();
				e++;
			}
			else
			{
				m.put("errorVectorIndexHoldingItsError", null);
			}
			mapping.add(m);
		}

		String fileName = "optimization/index-shift.json";
		Json.write(new File(outputDir, fileName), Json.obj()
				.with("header", main.header(MakeFixtures.BLOWN))
				.with("FAULTY_JAVA_BEHAVIOUR", "Anomaly A1 (not decided). CentDeviationEvaluator.calculateErrorVector "
						+ "(l. 70-87) only advances its index for fingerings with a target frequency, while "
						+ "BaseObjectiveFunction.calcNorm (l. 215-223) applies the weight of fingering i to error i. "
						+ "javaNorm below is what the Java computes; it is wrong.")
				.with("instrument", "fixtures/inputs/SamplePVC-Whistle.xml")
				.with("tuning", "fixtures/java/" + xmlName)
				.with("objectiveFunction", "HoleObjectiveFunction")
				.with("evaluator", evaluatorName(o))
				.with("point", Json.doubles(point))
				.with("javaErrorVector", Json.doubles(errors))
				.with("javaNorm", javaNorm)
				.with("alignedNorm_notJava", aligned)
				.with("alignedNormNote", "Computed by zik.fixtures, not by WIDesigner: sum of error^2 * weight of the fingering the error belongs to.")
				.with("fingerings", mapping));
		written.add(fileName);
		indexEntries.add(Json.obj().with("kind", "optimization").with("case", "index-shift")
				.with("objectiveFunction", "HoleObjectiveFunction").with("file", "fixtures/java/" + fileName));
	}

	// ------------------------------------------------------------------
	// WhistleOptimizationTest replicas

	static final double[] NO_PERTURBATION = { 1.0, 1.0, 1.0 };

	/** PerturbedInstrumentOptimization.perturbInstrument, via XML as in the test. */
	static String perturb(Instrument original, double boreLengthFactor,
			double spacingFactor, double diameterFactor) throws Exception
	{
		Instrument p = fromXml(marshal(original));
		PositionInterface[] sorted = Instrument.sortList(p.getBorePoint());
		double oldBoreLength = sorted[sorted.length - 1].getBorePosition();
		sorted[sorted.length - 1].setBorePosition(oldBoreLength * boreLengthFactor);
		for (Hole h : p.getHole())
		{
			h.setBorePosition(h.getBorePosition() * spacingFactor);
			h.setDiameter(h.getDiameter() * diameterFactor);
		}
		return marshal(p);
	}

	/** StudyModel.getInstrument(String), l. 1077-1087. */
	static Instrument fromXml(String xml) throws Exception
	{
		Instrument i = (Instrument) GeometryBindFactory.getInstance().unmarshalXml(xml, true);
		i.updateComponents();
		return i;
	}

	static String marshal(Instrument i) throws Exception
	{
		StringWriter w = new StringWriter();
		GeometryBindFactory.getInstance().marshalToXml(i, w);
		return w.toString();
	}

	static String marshal(Tuning t) throws Exception
	{
		StringWriter w = new StringWriter();
		NoteBindFactory.getInstance().marshalToXml(t, w);
		return w.toString();
	}

	/** PerturbedInstrumentOptimization.testOptimization comparisons. */
	static Obj compare(Instrument original, Instrument optimized, double tolerance)
	{
		Arr checks = Json.arr();
		boolean all = true;
		PositionInterface[] o = Instrument.sortList(original.getBorePoint());
		PositionInterface[] n = Instrument.sortList(optimized.getBorePoint());
		all &= check(checks, "Stopper position", o[0].getBorePosition(), n[0].getBorePosition(), tolerance);
		// The test compares the new bore length with itself (it re-uses the
		// sorted new list); we record both its literal check and the intended one.
		double newLength = n[n.length - 1].getBorePosition();
		all &= check(checks, "Bore length (literal test check: new vs new)", newLength, newLength, tolerance);
		check(checks, "Bore length (intended: original vs new, not asserted by the test)",
				o[o.length - 1].getBorePosition(), newLength, tolerance);
		SortedPositionList<Hole> oh = new SortedPositionList<Hole>(original.getHole());
		SortedPositionList<Hole> nh = new SortedPositionList<Hole>(optimized.getHole());
		for (int i = 0; i < oh.size(); i++)
		{
			all &= check(checks, "Hole " + (i + 1) + " size", oh.get(i).getDiameter(), nh.get(i).getDiameter(), tolerance);
			all &= check(checks, "Hole " + (i + 1) + " position", oh.get(i).getBorePosition(), nh.get(i).getBorePosition(), tolerance);
		}
		Mouthpiece om = original.getMouthpiece();
		Mouthpiece nm = optimized.getMouthpiece();
		if (om.getBeta() != null)
		{
			all &= check(checks, "Beta", om.getBeta(), nm.getBeta(), 0.002);
		}
		if (om.getFipple() != null && om.getFipple().getWindowHeight() != null)
		{
			all &= check(checks, "Window height", om.getFipple().getWindowHeight(),
					nm.getFipple().getWindowHeight(), tolerance);
		}
		if (om.getFipple() != null && om.getFipple().getFippleFactor() != null)
		{
			all &= check(checks, "Fipple factor", om.getFipple().getFippleFactor(),
					nm.getFipple().getFippleFactor(), tolerance);
		}
		return Json.obj().with("tolerance", tolerance).with("allTestAssertionsPass", all)
				.with("checks", checks);
	}

	static boolean check(Arr checks, String name, double expected, double actual, double delta)
	{
		// org.junit.Assert.assertEquals(double, double, double) semantics.
		boolean pass = Double.compare(expected, actual) == 0 || Math.abs(expected - actual) <= delta;
		checks.add(Json.obj().with("name", name).with("expected", expected)
				.with("actual", actual).with("delta", delta).with("pass", pass));
		return pass;
	}

	Obj step(String description, String fn, String instrumentXml, String tuningXml,
			Result[] out) throws Exception
	{
		Study s = new Study(instrumentXml, tuningXml, 4, MakeFixtures.BLOWN.create());
		Result r = optimize(fn, s);
		out[0] = r;
		return Json.obj().with("description", description).with("result", r.json);
	}

	void writeWhistleOptimizationTest(List<String> written, Arr indexEntries) throws Exception
	{
		String instrumentFileXml = read("Optimized-D-Whistle.xml");
		String tuningFileXml = read("Optimized-D-tuning.xml");
		String remoteTuningXml = read("A4-Just-Tuning.xml");
		String common = "Replica of T/optimization/WhistleOptimizationTest.java with PerturbedInstrumentOptimization: "
				+ "air 27 C / 98.4 kPa / 100 % / 0.040, blowing level 4 (not 5), default bounds, no preferred optimizer. "
				+ "The test file names Optimized-D-Tuning.xml; the file is Optimized-D-tuning.xml (case, see analyse-java.md section 8 point 3).";

		// Tuning goes through marshal as in PerturbedInstrumentOptimization.setTuning.
		Tuning tuning = MakeFixtures.loadTuning(tuningFileXml);
		String tuningXml = marshal(tuning);
		Tuning remote = MakeFixtures.loadTuning(remoteTuningXml);
		String remoteXml = marshal(remote);

		// optimizationTest -------------------------------------------------
		Instrument original = fromXml(instrumentFileXml);
		original.checkValidity();
		Arr steps = Json.arr();
		Result[] r = new Result[1];
		Obj st;

		st = step("Re-optimize the un-perturbed instrument (HoleObjectiveFunction)",
				"HoleObjectiveFunction", perturb(original, 1.0, 1.0, 1.0), tuningXml, r);
		double finalNorm0 = r[0].finalNorm;
		st.put("comparison", compare(original, r[0].instrumentInLengthType, 0.5));
		st.put("normAssertion", normCheck("Residual error ratio", 1.0, r[0].finalNorm / r[0].initialNorm, 0.05));
		steps.add(st);

		double[][] perturbations = { { 1.05, 1.05, 0.95 }, { 0.95, 0.95, 1.05 }, { 1.0, 1.0, 1.10 } };
		String[] fns = { "HoleObjectiveFunction", "HoleObjectiveFunction", "HoleSizeObjectiveFunction" };
		String[] descs = { "Optimize instrument after 5% stretch (HoleObjectiveFunction)",
				"Optimize instrument after 5% shrink (HoleObjectiveFunction)",
				"Optimize instrument from 10% larger holes (HoleSizeObjectiveFunction)" };
		for (int i = 0; i < perturbations.length; i++)
		{
			double[] p = perturbations[i];
			st = step(descs[i], fns[i], perturb(original, p[0], p[1], p[2]), tuningXml, r);
			st.put("perturbation", Json.doubles(p));
			st.put("comparison", compare(original, r[0].instrumentInLengthType, 0.5));
			st.put("normAssertion", normCheck("finalNorm / finalNorm of step 1", 1.0,
					r[0].finalNorm / finalNorm0, 0.01));
			steps.add(st);
		}
		Obj optimizationTest = Json.obj().with("test", "optimizationTest").with("steps", steps);

		// roughCutTest -----------------------------------------------------
		Arr rough = Json.arr();
		Instrument original2 = fromXml(instrumentFileXml);
		original2.checkValidity();
		st = step("Optimize for A4 tuning instead of D5 (GlobalHolePositionObjectiveFunction, DIRECT then BOBYQA)",
				"GlobalHolePositionObjectiveFunction", perturb(original2, 1.0, 1.0, 1.0), remoteXml, r);
		rough.add(st);
		st = step("Then HoleObjectiveFunction on the result",
				"HoleObjectiveFunction", r[0].instrumentXml, remoteXml, r);
		PositionInterface[] sorted = Instrument.sortList(r[0].instrumentInLengthType.getBorePoint());
		Arr asserts = Json.arr();
		boolean pass = check(asserts, "Final error norm", 866.7, r[0].finalNorm, 1.0);
		pass &= check(asserts, "Bore length (mm)", 362.1, sorted[sorted.length - 1].getBorePosition(), 3.0);
		st.put("assertions", Json.obj().with("allPass", pass).with("checks", asserts));
		rough.add(st);
		Obj roughCut = Json.obj().with("test", "roughCutTest")
				.with("tuning", "fixtures/inputs/A4-Just-Tuning.xml").with("steps", rough);

		String fileName = "optimization/whistle-optimization-test.json";
		Json.write(new File(outputDir, fileName), Json.obj()
				.with("header", main.header(MakeFixtures.BLOWN))
				.with("description", common)
				.with("lengthUnit", "mm for comparisons and finalInstrument")
				.with("notCovered", "boreOptimizationTest (bore objective functions, outside the v1 scope)")
				.with("tests", Json.arr().with(optimizationTest).with(roughCut)));
		written.add(fileName);
		indexEntries.add(Json.obj().with("kind", "optimization").with("case", "WhistleOptimizationTest")
				.with("objectiveFunction", "HoleObjectiveFunction, HoleSizeObjectiveFunction, GlobalHolePositionObjectiveFunction")
				.with("file", "fixtures/java/" + fileName));

		// calibrationTest ----------------------------------------------------
		Instrument original3 = fromXml(instrumentFileXml);
		original3.checkValidity();
		String startXml = perturb(original3, 1.0, 1.0, 1.0);
		// As in the test: the expected values are set on the original only,
		// after the study instrument was loaded.
		original3.getMouthpiece().getFipple().setWindowHeight(2.75);
		original3.getMouthpiece().setBeta(0.385);
		st = step("Re-calibrate the instrument (WhistleCalibrationObjectiveFunction)",
				"WhistleCalibrationObjectiveFunction", startXml, tuningXml, r);
		st.put("expectedFromTest", Json.obj().with("windowHeight", 2.75).with("beta", 0.385));
		st.put("comparison", compare(original3, r[0].instrumentInLengthType, 0.01));
		Arr calAsserts = Json.arr();
		boolean calPass = check(calAsserts, "Final error norm", 3948.3, r[0].finalNorm, 1.0);
		st.put("normAssertion", Json.obj().with("allPass", calPass).with("checks", calAsserts));

		String calName = "calibration/whistle-optimization-test-calibration.json";
		Json.write(new File(outputDir, calName), Json.obj()
				.with("header", main.header(MakeFixtures.BLOWN))
				.with("description", common)
				.with("lengthUnit", "mm for comparisons and finalInstrument")
				.with("tests", Json.arr().with(Json.obj().with("test", "calibrationTest")
						.with("steps", Json.arr().with(st)))));
		written.add(calName);
		indexEntries.add(Json.obj().with("kind", "calibration").with("case", "WhistleOptimizationTest")
				.with("objectiveFunction", "WhistleCalibrationObjectiveFunction")
				.with("file", "fixtures/java/" + calName));
	}

	static Obj normCheck(String name, double expected, double actual, double delta)
	{
		Arr a = Json.arr();
		boolean pass = check(a, name, expected, actual, delta);
		return Json.obj().with("allPass", pass).with("checks", a);
	}
}
