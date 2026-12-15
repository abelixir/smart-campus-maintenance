require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Category = require('./models/Category');
const Location = require('./models/Location');
const connectDB = require('./config/db');

const CATEGORIES = ['Electrical', 'Plumbing', 'HVAC', 'Cleaning', 'Furniture', 'Security'];
const LOCATIONS = ['Library', 'Dormitory Block A', 'Lecture Hall 1', 'Computer Lab', 'Cafeteria'];

const DEMO_USERS = [
  { name: 'Demo Supervisor', email: 'supervisor@campuscare.com', role: 'supervisor' },
  { name: 'Demo Reporter', email: 'reporter@campuscare.com', role: 'reporter' },
  { name: 'Electrician Dawit', email: 'dawit@campuscare.com', role: 'technician', skills: ['Electrical', 'Security'] },
  { name: 'Plumber Hana', email: 'hana@campuscare.com', role: 'technician', skills: ['Plumbing', 'Cleaning'] },
  { name: 'Handyman Samuel', email: 'samuel@campuscare.com', role: 'technician', skills: ['Furniture', 'HVAC', 'Electrical'] },
];

const createIfMissing = async (data) => {
  if (await User.findOne({ email: data.email })) return false;
  await User.create(data);
  return true;
};

const seed = async () => {
  try {
    await connectDB();

    const adminEmail = process.env.ADMIN_EMAIL || 'admin@campuscare.com';
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminPassword || adminPassword.length < 8) {
      throw new Error('Set ADMIN_PASSWORD (at least 8 characters) in backend/.env before seeding');
    }

    const created = await createIfMissing({ name: 'System Admin', email: adminEmail, password: adminPassword, role: 'admin' });
    console.log(created ? `Admin created: ${adminEmail}` : 'Admin already exists');

    if (process.env.SEED_DEMO === 'true') {
      for (const name of CATEGORIES) await Category.updateOne({ name }, { name }, { upsert: true });
      for (const name of LOCATIONS) await Location.updateOne({ name }, { name }, { upsert: true });

      for (const user of DEMO_USERS) {
        await createIfMissing({ ...user, password: adminPassword });
      }

      console.log(`Demo data ready. Demo accounts use the same password as the admin. Categories: ${CATEGORIES.length}, locations: ${LOCATIONS.length}`);
    }

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exit(1);
  }
};

seed();