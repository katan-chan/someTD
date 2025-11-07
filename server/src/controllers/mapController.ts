// Map controller - File system operations

import { Request, Response } from 'express';
import fs from 'fs/promises';
import path from 'path';

const MAPS_DIR = path.resolve(__dirname, '../../../public/data/maps');

// Ensure maps directory exists
async function ensureMapsDir() {
  try {
    await fs.access(MAPS_DIR);
  } catch {
    await fs.mkdir(MAPS_DIR, { recursive: true });
  }
}

// List all maps
export async function listMaps(req: Request, res: Response) {
  try {
    await ensureMapsDir();
    const files = await fs.readdir(MAPS_DIR);
    const jsonFiles = files.filter(f => f.endsWith('.json'));
    
    const maps = await Promise.all(
      jsonFiles.map(async (filename) => {
        const content = await fs.readFile(path.join(MAPS_DIR, filename), 'utf-8');
        const data = JSON.parse(content);
        const stats = await fs.stat(path.join(MAPS_DIR, filename));
        
        return {
          filename,
          name: data.name || filename.replace('.json', ''),
          radius: data.grid?.radius || 12,
          spawns: data.spawnPoints?.length || 0,
          goals: data.goalPoints?.length || 0,
          structures: data.structures?.length || 0,
          updatedAt: stats.mtime,
        };
      })
    );
    
    res.json(maps);
  } catch (error) {
    console.error('List maps error:', error);
    res.status(500).json({ error: 'Failed to list maps' });
  }
}

// Get single map
export async function getMap(req: Request, res: Response) {
  try {
    const { filename } = req.params;
    
    if (!filename.endsWith('.json')) {
      return res.status(400).json({ error: 'Invalid filename' });
    }
    
    const filePath = path.join(MAPS_DIR, filename);
    const content = await fs.readFile(filePath, 'utf-8');
    const data = JSON.parse(content);
    
    res.json(data);
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      res.status(404).json({ error: 'Map not found' });
    } else {
      console.error('Get map error:', error);
      res.status(500).json({ error: 'Failed to get map' });
    }
  }
}

// Create new map
export async function createMap(req: Request, res: Response) {
  try {
    await ensureMapsDir();
    
    const mapData = req.body;
    const filename = req.body.filename || `map_${Date.now()}.json`;
    
    if (!filename.endsWith('.json')) {
      return res.status(400).json({ error: 'Filename must end with .json' });
    }
    
    const filePath = path.join(MAPS_DIR, filename);
    
    // Check if file exists
    try {
      await fs.access(filePath);
      return res.status(409).json({ error: 'Map already exists' });
    } catch {
      // File doesn't exist, continue
    }
    
    await fs.writeFile(filePath, JSON.stringify(mapData, null, 2), 'utf-8');
    
    res.status(201).json({ 
      message: 'Map created successfully',
      filename,
      path: `/data/maps/${filename}`,
    });
  } catch (error) {
    console.error('Create map error:', error);
    res.status(500).json({ error: 'Failed to create map' });
  }
}

// Update existing map
export async function updateMap(req: Request, res: Response) {
  try {
    const { filename } = req.params;
    
    if (!filename.endsWith('.json')) {
      return res.status(400).json({ error: 'Invalid filename' });
    }
    
    const filePath = path.join(MAPS_DIR, filename);
    const mapData = req.body;
    
    await fs.writeFile(filePath, JSON.stringify(mapData, null, 2), 'utf-8');
    
    res.json({ 
      message: 'Map updated successfully',
      filename,
    });
  } catch (error) {
    console.error('Update map error:', error);
    res.status(500).json({ error: 'Failed to update map' });
  }
}

// Delete map
export async function deleteMap(req: Request, res: Response) {
  try {
    const { filename } = req.params;
    
    if (!filename.endsWith('.json')) {
      return res.status(400).json({ error: 'Invalid filename' });
    }
    
    const filePath = path.join(MAPS_DIR, filename);
    await fs.unlink(filePath);
    
    res.json({ 
      message: 'Map deleted successfully',
      filename,
    });
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      res.status(404).json({ error: 'Map not found' });
    } else {
      console.error('Delete map error:', error);
      res.status(500).json({ error: 'Failed to delete map' });
    }
  }
}
