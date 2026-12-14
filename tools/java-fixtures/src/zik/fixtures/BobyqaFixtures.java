/*
 * zik-wistle-planner: reference fixtures produced with WIDesigner.
 * Copyright (C) 2026 zik-wistle-planner contributors
 *
 * Runs the BOBYQAOptimizer of Apache Commons Math 3.6.1
 * (org.apache.commons.math3.optim.nonlinear.scalar.noderiv), the class used
 * by WIDesigner's ObjectiveFunctionOptimizer, on deterministic test functions.
 * The trust region radii follow BaseObjectiveFunction.getInitialTrustRegionRadius
 * and getStoppingTrustRegionRadius
 * (WWIDesigner/src/main/com/wwidesigner/optimization/BaseObjectiveFunction.java,
 * l. 348-391, Copyright (C) 2014, Edward Kort, Antoine Lefebvre, Burton Patkau,
 * GPL v3 or later; WWIDesigner commit 786ca5b), re-implemented below.
 * The two-stage case reproduces the call sequence of
 * ObjectiveFunctionOptimizer.runBobyqa (same file set, l. 494-523).
 * Added 2026-12-14.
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
import java.util.List;

import org.apache.commons.math3.analysis.MultivariateFunction;
import org.apache.commons.math3.exception.MathIllegalStateException;
import org.apache.commons.math3.exception.TooManyEvaluationsException;
import org.apache.commons.math3.optim.InitialGuess;
import org.apache.commons.math3.optim.MaxEval;
import org.apache.commons.math3.optim.MaxIter;
import org.apache.commons.math3.optim.PointValuePair;
import org.apache.commons.math3.optim.SimpleBounds;
import org.apache.commons.math3.optim.nonlinear.scalar.GoalType;
import org.apache.commons.math3.optim.nonlinear.scalar.ObjectiveFunction;
import org.apache.commons.math3.optim.nonlinear.scalar.noderiv.BOBYQAOptimizer;

import zik.fixtures.Json.Arr;
import zik.fixtures.Json.Obj;

/**
 * fixtures/java/math/bobyqa.json. Called from MakeFixtures.
 * The test functions use only +, -, * (no library call), so that a
 * TypeScript port evaluates them to the same doubles.
 */
final class BobyqaFixtures
{
	/** Test function with a formula, written in the same operation order as value(). */
	abstract static class TestFunction implements MultivariateFunction
	{
		final String id;
		final String formula;

		TestFunction(String id, String formula)
		{
			this.id = id;
			this.formula = formula;
		}
	}

	static final TestFunction ROSENBROCK = new TestFunction("rosenbrock",
			"a = x[1] - x[0] * x[0]; b = 1 - x[0]; f = 100 * a * a + b * b")
	{
		public double value(double[] x)
		{
			double a = x[1] - x[0] * x[0];
			double b = 1 - x[0];
			return 100 * a * a + b * b;
		}
	};

	/** Coupled quadratic; targets c, weights w[i]: f = sum w[i] d[i]^2 + sum d[i] d[i+1], d = x - c. */
	static TestFunction coupledQuadratic(String id, final double[] c, final double[] w)
	{
		return new TestFunction(id,
				"d[i] = x[i] - c[i]; f = 0; for i: f += w[i] * d[i] * d[i]; for i < n-1: f += d[i] * d[i+1]; "
						+ "c = " + java.util.Arrays.toString(c) + ", w = " + java.util.Arrays.toString(w))
		{
			public double value(double[] x)
			{
				int n = x.length;
				double[] d = new double[n];
				for (int i = 0; i < n; i++)
				{
					d[i] = x[i] - c[i];
				}
				double f = 0;
				for (int i = 0; i < n; i++)
				{
					f += w[i] * d[i] * d[i];
				}
				for (int i = 0; i < n - 1; i++)
				{
					f += d[i] * d[i + 1];
				}
				return f;
			}
		};
	}

	static final TestFunction POWELL_SINGULAR = new TestFunction("powell-singular",
			"a = x[0] + 10 * x[1]; b = x[2] - x[3]; c = x[1] - 2 * x[2]; d = x[0] - x[3]; "
					+ "f = a * a + 5 * (b * b) + (c * c) * (c * c) + 10 * ((d * d) * (d * d))")
	{
		public double value(double[] x)
		{
			double a = x[0] + 10 * x[1];
			double b = x[2] - x[3];
			double c = x[1] - 2 * x[2];
			double d = x[0] - x[3];
			return a * a + 5 * (b * b) + (c * c) * (c * c) + 10 * ((d * d) * (d * d));
		}
	};

	/**
	 * Quadratic g.x + 0.5 x'Hx with coefficients k/8 (exact in binary), plus sum x[i]^4
	 * (kind 1) or sum |x[i] - 0.25| (kind 2). Chosen among random draws because they reach
	 * branches of BOBYQA that the other cases do not (bounds in altmov and trsbox, model
	 * replacement, the "trust region step has failed" exception).
	 */
	static TestFunction polynomial(String id, final int kind, final double[][] h, final double[] g)
	{
		return new TestFunction(id,
				"f = 0; for i: { f += g[i] * x[i]; for j: f += 0.5 * H[i][j] * x[i] * x[j]; } "
						+ (kind == 1 ? "then for i: f += x[i] * x[i] * x[i] * x[i]; "
								: kind == 2 ? "then for i: f += |x[i] - 0.25|; " : "")
						+ "H = " + java.util.Arrays.deepToString(h) + ", g = " + java.util.Arrays.toString(g))
		{
			public double value(double[] x)
			{
				int n = x.length;
				double f = 0;
				for (int i = 0; i < n; i++)
				{
					f += g[i] * x[i];
					for (int j = 0; j < n; j++)
					{
						f += 0.5 * h[i][j] * x[i] * x[j];
					}
				}
				if (kind == 1)
				{
					for (int i = 0; i < n; i++)
					{
						f += x[i] * x[i] * x[i] * x[i];
					}
				}
				if (kind == 2)
				{
					for (int i = 0; i < n; i++)
					{
						f += Math.abs(x[i] - 0.25);
					}
				}
				return f;
			}
		};
	}

	/** Records every evaluation. */
	static final class Recorder implements MultivariateFunction
	{
		final MultivariateFunction f;
		final Arr points = Json.arr();
		final Arr values = Json.arr();

		Recorder(MultivariateFunction f)
		{
			this.f = f;
		}

		public double value(double[] x)
		{
			double v = f.value(x);
			points.add(Json.doubles(x.clone()));
			values.add(v);
			return v;
		}
	}

	/** BaseObjectiveFunction.getInitialTrustRegionRadius (l. 360-391). */
	static double initialTrustRegionRadius(double[] lower, double[] upper)
	{
		double maxExpectedChange = 0.0;
		double minRadius = 1.0e-6;
		for (int i = 0; i < lower.length; ++i)
		{
			double boundDifference = upper[i] - lower[i];
			if (boundDifference > 1.0e-7 && 0.5 * boundDifference < minRadius)
			{
				minRadius = 0.5 * boundDifference;
			}
			if (boundDifference > maxExpectedChange)
			{
				maxExpectedChange = boundDifference;
			}
		}
		if (minRadius > 0.1 * maxExpectedChange)
		{
			return minRadius;
		}
		return 0.1 * maxExpectedChange;
	}

	/** One call of optimize. */
	static final class Stage
	{
		final TestFunction function;
		final double[] lower;
		final double[] upper;
		/** Start point; null = point found by the previous stage. */
		final double[] start;
		/** Max evaluations; -1 = previous max minus optimizer.getEvaluations() (runBobyqa l. 517). */
		final int maxEval;

		Stage(TestFunction function, double[] lower, double[] upper, double[] start, int maxEval)
		{
			this.function = function;
			this.lower = lower;
			this.upper = upper;
			this.start = start;
			this.maxEval = maxEval;
		}
	}

	static final class Case
	{
		final String id;
		final String note;
		final int nInterpolationPoints;
		final Stage[] stages;

		Case(String id, String note, int nInterpolationPoints, Stage... stages)
		{
			this.id = id;
			this.note = note;
			this.nInterpolationPoints = nInterpolationPoints;
			this.stages = stages;
		}
	}

	static double[] v(double... x)
	{
		return x;
	}

	static Case[] cases()
	{
		double[] q6lo = v(0.2, 0.01, 0.01, 0.005, 0.01, 0.004);
		double[] q6hi = v(0.6, 0.05, 0.05, 0.05, 0.035, 0.0091);
		TestFunction q6 = coupledQuadratic("quadratic-6d",
				v(0.25, 0.030, 0.025, -0.001, 0.040, 0.0070), v(2, 3, 4, 5, 6, 7));
		TestFunction q6first = coupledQuadratic("quadratic-6d-first-stage",
				v(0.45, 0.020, 0.035, 0.010, 0.020, 0.0050), v(2, 2, 2, 2, 2, 2));
		TestFunction q4 = coupledQuadratic("quadratic-4d",
				v(0.3, 0.8, 1.5, -0.2), v(1, 2, 3, 4));
		double[] q4lo = v(0, 0, 0, 0);
		double[] q4hi = v(1, 1, 1, 1);
		return new Case[] {
				new Case("rosenbrock-2d",
						"Rosenbrock from (-1.2, 1), bounds [-2, 2]^2, 2n+1 points.", 5,
						new Stage(ROSENBROCK, v(-2, -2), v(2, 2), v(-1.2, 1), 10000)),
				new Case("rosenbrock-2d-6-points",
						"Same, with the maximum (n+1)(n+2)/2 = 6 interpolation points (second branch of prelim; not used by WIDesigner).",
						6, new Stage(ROSENBROCK, v(-2, -2), v(2, 2), v(-1.2, 1), 10000)),
				new Case("quadratic-6d-active-bounds",
						"Coupled quadratic in metre-like scales; minimum outside the box on dimensions 3 (below) and 4 (above); "
								+ "range of dimension 5 (0.0051) below 2 * radius, so setup() reduces the initial radius to range / 3.",
						13, new Stage(q6, q6lo, q6hi, v(0.3, 0.02, 0.04, 0.03, 0.02, 0.005), 10000)),
				new Case("quadratic-4d-start-near-bounds",
						"Start on the lower bound (dim 0), on the upper bound (dim 1), within radius of the lower bound (dim 2) "
								+ "and of the upper bound (dim 3): exercises the start adjustment of bobyqa(). Minimum outside the box on dims 2 and 3.",
						9, new Stage(q4, q4lo, q4hi, v(0, 1, 0.05, 0.95), 10000)),
				new Case("powell-singular-4d",
						"Powell singular function from (3, -1, 0, 1), bounds [-4, 4]^4 (singular Hessian at the minimum).",
						9, new Stage(POWELL_SINGULAR, v(-4, -4, -4, -4), v(4, 4, 4, 4), v(3, -1, 0, 1), 10000)),
				new Case("rosenbrock-2d-too-many-evaluations",
						"Rosenbrock with MaxEval(30): TooManyEvaluationsException.", 5,
						new Stage(ROSENBROCK, v(-2, -2), v(2, 2), v(-1.2, 1), 30)),
				new Case("two-stage-6d",
						"Same optimizer used twice, as in ObjectiveFunctionOptimizer.runBobyqa with a two-stage objective: "
								+ "stage 1 on a first-stage function, stage 2 from the stage-1 point with MaxEval(10000 - getEvaluations()). "
								+ "The radius reduced by setup() in stage 1 is kept by the optimizer for stage 2.",
						13,
						new Stage(q6first, q6lo, q6hi, v(0.3, 0.02, 0.04, 0.03, 0.02, 0.005), 10000),
						new Stage(q6, q6lo, q6hi, null, -1)),
				new Case("poly-a-5d",
						"Indefinite quadratic + sum |x - 0.25|: model replacement (itest >= 3), knew kept (scaden <= biglsq / 2), "
								+ "and the trsbox defect (a variable reaching its upper bound in the angle loop).",
						11, new Stage(polynomial("poly-a", 2,
								new double[][] { { -1.875, 0, 0.5, -0.875, 0.5 }, { 0, -1, -1.75, 1.875, 0.875 },
										{ 0.5, -1.75, 0.25, -1.5, 1.75 }, { -0.875, 1.875, -1.5, 0.25, 1.625 },
										{ 0.5, 0.875, 1.75, 1.625, -0.75 } },
								v(-0.125, -0.5, 0.5, 0.375, 1.875)),
								v(-0.125, -0.625, -0.875, -0.625, -0.375), v(0, 1, -0.375, 1.375, 1.625),
								v(-0.046875, -0.625, -0.4375, 1.375, -0.375), 3000)),
				new Case("poly-b-6d",
						"Indefinite quadratic + sum x^4: altmov line search limited by a lower bound (tmp < 0 branch).",
						13, new Stage(polynomial("poly-b", 1,
								new double[][] { { 1.625, -0.375, -1.75, -0.25, -0.75, 0.25 },
										{ -0.375, 1.5, 1.125, -0.75, 0.375, -2 }, { -1.75, 1.125, -0.25, 1.25, -1.25, -0.75 },
										{ -0.25, -0.75, 1.25, 1.75, 0.5, -0.75 }, { -0.75, 0.375, -1.25, 0.5, 0, 1.375 },
										{ 0.25, -2, -0.75, -0.75, 1.375, -1.125 } },
								v(-1.375, 0.25, 1.25, 1.375, 0.5, 1.375)),
								v(-0.875, -0.125, -1, -0.375, -0.125, -0.875), v(0.375, 0.75, 0.875, 0.875, 0.375, 0.875),
								v(-0.5625, 0.75, 0.171875, 0.71875, 0.25, -0.875), 3000)),
				new Case("poly-c-5d",
						"Indefinite quadratic + sum |x - 0.25|: altmov puts XNEW on a lower bound (ibdsav < 0).",
						11, new Stage(polynomial("poly-c", 2,
								new double[][] { { 1.375, -0.875, 0.5, -0.5, 0.125 }, { -0.875, -1.5, -2, -1.75, -0.875 },
										{ 0.5, -2, 1.875, 0.5, 1.625 }, { -0.5, -1.75, 0.5, -1.375, -1.5 },
										{ 0.125, -0.875, 1.625, -1.5, -0.75 } },
								v(-0.625, 0.625, -1.875, 1.5, 1)),
								v(-0.375, -0.375, -0.875, -0.25, -0.25), v(1.25, 0.875, 0.375, 0, 1.375),
								v(0.4375, -0.375, -0.25, -0.15625, 1.171875), 3000)),
				new Case("poly-d-5d",
						"Indefinite quadratic + sum |x - 0.25|: altmov puts XNEW on an upper bound (ibdsav > 0).",
						11, new Stage(polynomial("poly-d", 2,
								new double[][] { { 2, 0.125, -1.25, 1.25, -1.25 }, { 0.125, -1, -1.625, -1.875, 0.125 },
										{ -1.25, -1.625, 0.5, -2, 0 }, { 1.25, -1.875, -2, 0, -0.875 },
										{ -1.25, 0.125, 0, -0.875, 0 } },
								v(-0.625, -0.625, -0.25, 0, 0.625)),
								v(0, -0.75, -0.625, -0.25, -0.875), v(1.375, 1, -0.375, 0.875, 0.375),
								v(0.515625, -0.53125, -0.59375, 0.03125, -0.25), 3000)),
				new Case("poly-e-6d-trust-region-failure",
						"Indefinite quadratic + sum x^4: commons-math3 throws MathIllegalStateException "
								+ "(trust region step has failed to reduce Q, vquad >= 0).",
						13, new Stage(polynomial("poly-e", 1,
								new double[][] { { -1.875, 1.125, 1.625, 1, 1.25, 1.875 },
										{ 1.125, -0.625, -1.375, 1.25, 1, -0.75 }, { 1.625, -1.375, -1.875, 1.75, 0.125, -1.25 },
										{ 1, 1.25, 1.75, -2, 1.625, 1.875 }, { 1.25, 1, 0.125, 1.625, -0.25, -1.5 },
										{ 1.875, -0.75, -1.25, 1.875, -1.5, 0.625 } },
								v(-1.125, 0.125, -1.25, 1.75, 0.125, -0.25)),
								v(-0.5, -0.375, -0.125, -0.75, -0.375, -0.125), v(0.25, 0.5, 1.75, 0, 0.125, 1),
								v(-0.3125, 0.0625, 0.578125, -0.75, -0.1875, -0.125), 3000)), };
	}

	private final MakeFixtures main;
	private final File outputDir;

	BobyqaFixtures(MakeFixtures main, File outputDir)
	{
		this.main = main;
		this.outputDir = outputDir;
	}

	void run(List<String> written) throws Exception
	{
		Arr out = Json.arr();
		for (Case c : cases())
		{
			out.add(runCase(c));
		}
		Obj header = main.header()
				.with("bobyqa", "org.apache.commons.math3.optim.nonlinear.scalar.noderiv.BOBYQAOptimizer, "
						+ "called as in ObjectiveFunctionOptimizer.runBobyqa: optimize(GoalType.MINIMIZE, ObjectiveFunction, "
						+ "MaxEval, MaxIter.unlimited(), InitialGuess, SimpleBounds)")
				.with("radiusRule", "initialTrustRegionRadius from BaseObjectiveFunction.getInitialTrustRegionRadius (bounds of the first stage); "
						+ "stoppingTrustRegionRadius = 1e-8 * initialTrustRegionRadius")
				.with("units", Json.obj().with("all", "dimensionless test functions"));
		header.remove("air");
		header.remove("brentSolverDefaults");
		String name = "math/bobyqa.json";
		Json.write(new File(outputDir, name), Json.obj().with("header", header).with("cases", out));
		written.add(name);
	}

	Obj runCase(Case c)
	{
		Stage first = c.stages[0];
		double rhobeg = initialTrustRegionRadius(first.lower, first.upper);
		double rhoend = 1.e-8 * rhobeg;
		BOBYQAOptimizer optimizer = new BOBYQAOptimizer(c.nInterpolationPoints, rhobeg, rhoend);

		Arr stages = Json.arr();
		double[] previousPoint = null;
		int previousMax = 0;
		for (Stage s : c.stages)
		{
			double[] start = s.start != null ? s.start : previousPoint;
			int maxEval = s.maxEval >= 0 ? s.maxEval : previousMax - optimizer.getEvaluations();
			Recorder rec = new Recorder(s.function);
			Obj st = Json.obj().with("function", s.function.id).with("formula", s.function.formula)
					.with("goal", "MINIMIZE").with("maxEval", maxEval)
					.with("initialGuess", Json.doubles(start)).with("lower", Json.doubles(s.lower))
					.with("upper", Json.doubles(s.upper));
			try
			{
				PointValuePair r = optimizer.optimize(GoalType.MINIMIZE, new ObjectiveFunction(rec),
						new MaxEval(maxEval), MaxIter.unlimited(), new InitialGuess(start),
						new SimpleBounds(s.lower, s.upper));
				st.with("exception", null).with("evaluations", optimizer.getEvaluations())
						.with("point", Json.doubles(r.getPoint())).with("value", r.getValue());
				previousPoint = r.getPoint();
			}
			catch (TooManyEvaluationsException e)
			{
				st.with("exception", "TooManyEvaluationsException").with("exceptionMax", e.getMax().intValue())
						.with("evaluations", optimizer.getEvaluations()).with("point", null).with("value", null);
				previousPoint = null;
			}
			catch (MathIllegalStateException e)
			{
				st.with("exception", "MathIllegalStateException").with("exceptionMessage", e.getMessage())
						.with("evaluations", optimizer.getEvaluations()).with("point", null).with("value", null);
				previousPoint = null;
			}
			previousMax = maxEval;
			st.with("evaluatedValues", rec.values).with("evaluatedPoints", rec.points);
			stages.add(st);
		}
		return Json.obj().with("id", c.id).with("note", c.note)
				.with("nInterpolationPoints", c.nInterpolationPoints)
				.with("initialTrustRegionRadius", rhobeg).with("stoppingTrustRegionRadius", rhoend)
				.with("stages", stages);
	}
}
