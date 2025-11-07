# Backend for Hex Tower Defense

Simple Express server with file-based map storage.

## Setup

```bash
# Install dependencies
npm install

# Copy environment file
copy .env.example .env

# Start development server
npm run dev
```

## API Endpoints

### Maps
- `GET /api/maps` - List all maps
- `GET /api/maps/:filename` - Get specific map
- `POST /api/maps` - Create new map
- `PUT /api/maps/:filename` - Update map
- `DELETE /api/maps/:filename` - Delete map

### Health
- `GET /health` - Server health check

## Storage

Maps are stored as JSON files in `../public/data/maps/`
