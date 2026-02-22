import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import os from "os";
import archiver from "archiver";
import { parseStructure } from "@/lib/parseStructure";

export async function POST(req: NextRequest) {
  let tmpDir: string | null = null;

  try {
    const body = await req.json();
    const structure: string = body.structure ?? "";

    if (!structure.trim()) {
      return NextResponse.json(
        { error: "No structure provided." },
        { status: 400 }
      );
    }

    const entries = parseStructure(structure);

    if (entries.length === 0) {
      return NextResponse.json(
        { error: "Could not parse any entries from the input." },
        { status: 400 }
      );
    }

    // Create a unique temp directory
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "stackstruct-"));

    // Create folders and files
    for (const entry of entries) {
      const fullPath = path.join(tmpDir, entry.path);
      if (entry.isDir) {
        fs.mkdirSync(fullPath, { recursive: true });
      } else {
        // Ensure parent directory exists
        fs.mkdirSync(path.dirname(fullPath), { recursive: true });
        fs.writeFileSync(fullPath, "");
      }
    }

    // Create ZIP in memory
    const zipBuffer = await new Promise<Buffer>((resolve, reject) => {
      const chunks: Buffer[] = [];
      const archive = archiver("zip", { zlib: { level: 6 } });

      archive.on("data", (chunk: Buffer) => chunks.push(chunk));
      archive.on("end", () => resolve(Buffer.concat(chunks)));
      archive.on("error", reject);

      archive.directory(tmpDir!, false);
      archive.finalize();
    });

    // Cleanup temp directory
    fs.rmSync(tmpDir, { recursive: true, force: true });
    tmpDir = null;

    return new NextResponse(zipBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="stackstruct.zip"',
        "Content-Length": String(zipBuffer.byteLength),
      },
    });
  } catch (err) {
    // Cleanup on error
    if (tmpDir) {
      try {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      } catch (_) {}
    }
    console.error("[StackStruct] Error:", err);
    return NextResponse.json(
      { error: "Internal server error." },
      { status: 500 }
    );
  }
}
