// Map routes - File-based CRUD

import { Router } from 'express';
import { listMaps, getMap, createMap, updateMap, deleteMap } from '../controllers/mapController';

const router = Router();

router.get('/', listMaps);           // GET /api/maps - List all maps
router.get('/:filename', getMap);    // GET /api/maps/:filename - Get map by filename
router.post('/', createMap);         // POST /api/maps - Save new map
router.put('/:filename', updateMap); // PUT /api/maps/:filename - Update map
router.delete('/:filename', deleteMap); // DELETE /api/maps/:filename - Delete map

export default router;
