// Express server - Simple file-based storage

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import mapRoutes from './routes/mapRoutes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));

// Serve static maps directory
const mapsDir = path.resolve(__dirname, '../../public/data/maps');
app.use('/data/maps', express.static(mapsDir));

// Health check
app.get('/health', (req: express.Request, res: express.Response) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    mapsDir,
  });
});

// Routes
app.use('/api/maps', mapRoutes);

// Error handling
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`📁 Maps directory: ${mapsDir}`);
});

export default app;
