const Category = require('../models/Category');
const Location = require('../models/Location');
const Complaint = require('../models/Complaint');
const User = require('../models/User');

const TYPES = {
  categories: { Model: Category, field: 'category' },
  locations: { Model: Location, field: 'location' },
};

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getOptions = async (req, res, next) => {
  try {
    const [categories, locations] = await Promise.all([Category.find().sort('name'), Location.find().sort('name')]);
    res.status(200).json({ categories: categories.map((c) => c.name), locations: locations.map((l) => l.name) });
  } catch (error) {
    next(error);
  }
};

const getSetup = async (req, res, next) => {
  try {
    const [categories, locations, technicians] = await Promise.all([
      Category.find().sort('name'),
      Location.find().sort('name'),
      User.find({ role: 'technician', isActive: true }).select('name email skills isAvailable').sort('name'),
    ]);

    res.status(200).json({ categories, locations, technicians });
  } catch (error) {
    next(error);
  }
};

const addItem = async (req, res, next) => {
  try {
    const type = TYPES[req.params.type];
    const name = String(req.body.name || '').trim();

    if (!type) return res.status(404).json({ message: 'Unknown type' });
    if (!name) return res.status(400).json({ message: 'Name is required' });

    const exists = await type.Model.findOne({ name: new RegExp(`^${escapeRegex(name)}$`, 'i') });
    if (exists) return res.status(409).json({ message: `${name} already exists` });

    const item = await type.Model.create({ name });
    res.status(201).json(item);
  } catch (error) {
    next(error);
  }
};

const deleteItem = async (req, res, next) => {
  try {
    const type = TYPES[req.params.type];
    if (!type) return res.status(404).json({ message: 'Unknown type' });

    const used = await Complaint.countDocuments({ [type.field]: req.params.id });
    if (used) {
      return res.status(400).json({ message: `Cannot delete: used by ${used} complaint(s)` });
    }

    const item = await type.Model.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ message: 'Not found' });

    res.status(200).json({ message: 'Deleted' });
  } catch (error) {
    next(error);
  }
};

const updateTechnician = async (req, res, next) => {
  try {
    const technician = await User.findOne({ _id: req.params.id, role: 'technician' });
    if (!technician) return res.status(404).json({ message: 'Technician not found' });

    const { skills, isAvailable } = req.body;

    if (skills !== undefined && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only an admin can change technician skills' });
    }

    if (skills !== undefined) {
      if (!Array.isArray(skills)) return res.status(400).json({ message: 'Skills must be a list' });

      const valid = (await Category.find({ name: { $in: skills } }).select('name')).map((c) => c.name);
      technician.skills = valid;
    }

    if (isAvailable !== undefined) technician.isAvailable = Boolean(isAvailable);

    await technician.save();
    res.status(200).json({ technician });
  } catch (error) {
    next(error);
  }
};

module.exports = { getOptions, getSetup, addItem, deleteItem, updateTechnician };