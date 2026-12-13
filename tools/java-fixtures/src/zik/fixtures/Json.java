/*
 * zik-wistle-planner: reference fixtures produced with WIDesigner.
 * Copyright (C) 2026 zik-wistle-planner contributors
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
import java.io.IOException;
import java.io.OutputStreamWriter;
import java.io.Writer;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.apache.commons.math3.complex.Complex;

/**
 * Minimal deterministic JSON writer. Objects keep insertion order.
 * Doubles are written with Double.toString when it round-trips exactly,
 * otherwise with 17 significant digits. NaN and infinities become null.
 */
public final class Json
{
	private Json()
	{
	}

	/** Ordered JSON object. */
	public static final class Obj extends LinkedHashMap<String, Object>
	{
		private static final long serialVersionUID = 1L;

		public Obj with(String key, Object value)
		{
			put(key, value);
			return this;
		}
	}

	/** JSON array. */
	public static final class Arr extends ArrayList<Object>
	{
		private static final long serialVersionUID = 1L;

		public Arr with(Object value)
		{
			add(value);
			return this;
		}
	}

	public static Obj obj()
	{
		return new Obj();
	}

	public static Arr arr()
	{
		return new Arr();
	}

	public static Obj complex(Complex c)
	{
		if (c == null)
		{
			return null;
		}
		return obj().with("re", c.getReal()).with("im", c.getImaginary());
	}

	public static Arr doubles(double[] values)
	{
		Arr a = arr();
		for (double v : values)
		{
			a.add(v);
		}
		return a;
	}

	public static String number(double d)
	{
		if (Double.isNaN(d) || Double.isInfinite(d))
		{
			return "null";
		}
		String s = Double.toString(d);
		if (Double.parseDouble(s) != d
				|| Double.doubleToRawLongBits(Double.parseDouble(s)) != Double
						.doubleToRawLongBits(d))
		{
			s = String.format(Locale.ROOT, "%.17g", d);
		}
		return s;
	}

	public static void write(File file, Object value) throws IOException
	{
		File parent = file.getParentFile();
		if (parent != null && !parent.isDirectory() && !parent.mkdirs())
		{
			throw new IOException("Cannot create " + parent);
		}
		StringBuilder sb = new StringBuilder();
		append(sb, value, 0);
		sb.append('\n');
		try (Writer w = new OutputStreamWriter(new FileOutputStream(file),
				StandardCharsets.UTF_8))
		{
			w.write(sb.toString());
		}
	}

	private static void indent(StringBuilder sb, int level)
	{
		for (int i = 0; i < level; i++)
		{
			sb.append("  ");
		}
	}

	@SuppressWarnings("unchecked")
	private static void append(StringBuilder sb, Object value, int level)
	{
		if (value == null)
		{
			sb.append("null");
		}
		else if (value instanceof String)
		{
			appendString(sb, (String) value);
		}
		else if (value instanceof Double || value instanceof Float)
		{
			sb.append(number(((Number) value).doubleValue()));
		}
		else if (value instanceof Integer || value instanceof Long)
		{
			sb.append(value.toString());
		}
		else if (value instanceof Boolean)
		{
			sb.append(value.toString());
		}
		else if (value instanceof Complex)
		{
			append(sb, complex((Complex) value), level);
		}
		else if (value instanceof Map)
		{
			Map<String, Object> m = (Map<String, Object>) value;
			if (m.isEmpty())
			{
				sb.append("{}");
				return;
			}
			sb.append("{\n");
			int i = 0;
			for (Map.Entry<String, Object> e : m.entrySet())
			{
				indent(sb, level + 1);
				appendString(sb, e.getKey());
				sb.append(": ");
				append(sb, e.getValue(), level + 1);
				if (++i < m.size())
				{
					sb.append(',');
				}
				sb.append('\n');
			}
			indent(sb, level);
			sb.append('}');
		}
		else if (value instanceof List)
		{
			List<Object> l = (List<Object>) value;
			if (l.isEmpty())
			{
				sb.append("[]");
				return;
			}
			sb.append("[\n");
			for (int i = 0; i < l.size(); i++)
			{
				indent(sb, level + 1);
				append(sb, l.get(i), level + 1);
				if (i + 1 < l.size())
				{
					sb.append(',');
				}
				sb.append('\n');
			}
			indent(sb, level);
			sb.append(']');
		}
		else
		{
			throw new IllegalArgumentException("Unsupported JSON value: "
					+ value.getClass());
		}
	}

	private static void appendString(StringBuilder sb, String s)
	{
		sb.append('"');
		for (int i = 0; i < s.length(); i++)
		{
			char c = s.charAt(i);
			switch (c)
			{
				case '"':
					sb.append("\\\"");
					break;
				case '\\':
					sb.append("\\\\");
					break;
				case '\n':
					sb.append("\\n");
					break;
				case '\r':
					sb.append("\\r");
					break;
				case '\t':
					sb.append("\\t");
					break;
				default:
					if (c < 0x20 || c > 0x7e)
					{
						sb.append(String.format(Locale.ROOT, "\\u%04x", (int) c));
					}
					else
					{
						sb.append(c);
					}
			}
		}
		sb.append('"');
	}
}
