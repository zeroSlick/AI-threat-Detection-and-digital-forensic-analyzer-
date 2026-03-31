import express from "express";
import { createServer as createViteServer } from "vite";
import { spawn } from "child_process";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  // API Route: Call Python ML Model
  app.post("/api/analyze-artifact", (req, res) => {
    const artifactData = req.body;
    console.log(`[Server] Calling Python ML Model for artifact: ${artifactData.fileName}`);

    // Spawn Python process
    const pythonProcess = spawn("python3", ["ml_analysis.py"]);

    let resultData = "";
    let errorData = "";

    // Send data to Python via stdin
    pythonProcess.stdin.write(JSON.stringify(artifactData));
    pythonProcess.stdin.end();

    // Collect stdout from Python
    pythonProcess.stdout.on("data", (data) => {
      resultData += data.toString();
    });

    // Collect stderr from Python
    pythonProcess.stderr.on("data", (data) => {
      errorData += data.toString();
    });

    // Handle process completion
    pythonProcess.on("close", (code) => {
      if (code !== 0) {
        console.error(`[Server] Python process exited with code ${code}. Error: ${errorData}`);
        return res.status(500).json({ error: "Python analysis failed", details: errorData });
      }

      try {
        const analysisResult = JSON.parse(resultData);
        console.log(`[Server] Python analysis complete for: ${artifactData.fileName}`);
        res.json(analysisResult);
      } catch (e) {
        console.error(`[Server] Failed to parse Python output: ${resultData}`);
        res.status(500).json({ error: "Failed to parse analysis result" });
      }
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] CyberShield AI Backend running on http://localhost:${PORT}`);
    console.log(`[Server] Python ML Integration: Active`);
  });
}

startServer();
