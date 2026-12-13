/*
 * Compile-time stub for zik-wistle-planner.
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
package org.custommonkey.xmlunit;

/**
 * Minimal stand-in for the single XMLUnit constant used by
 * com.wwidesigner.util.BindFactory (line 179). XMLUnit is not shipped in
 * WWIDesigner/releases/2/lib-2.6. The constant is inlined by javac, so this
 * class is only needed at compile time and is never put on the run-time
 * class path. Its value is the standard W3C XML Schema namespace, identical
 * to the string found in the released WIDesigner-2.6.0.jar BindFactory.class.
 */
public final class XMLConstants
{
	public static final String W3C_XML_SCHEMA_NS_URI = javax.xml.XMLConstants.W3C_XML_SCHEMA_NS_URI;

	private XMLConstants()
	{
	}
}
