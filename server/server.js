import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const { default: connectDB } = await import('./config/db.js');
const { default: authRoutes } = await import('./routes/authRoutes.js');
const { default: bookingRoutes } = await import('./routes/bookingRoutes.js');
const { default: roomRoutes } = await import('./routes/roomRoutes.js');
const { default: userRoutes } = await import('./routes/userRoutes.js');

const app = express();
const port = process.env.PORT || 5001;

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ message: 'RoomBooker API is running' });
});

app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/users', userRoutes);

app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((error, _req, res, _next) => {
  console.error(error);

  if (error.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid id format' });
  }

  if (error.code === 11000) {
    return res.status(409).json({ message: 'Duplicate value is not allowed' });
  }

  return res.status(500).json({ message: 'Server error' });
});

connectDB()
  .then(() => {
    app.listen(port, () => {
      console.log(`RoomBooker API listening on port ${port}`);
    });
  })
  .catch((error) => {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  });
